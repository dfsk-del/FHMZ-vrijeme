import * as cheerio from 'cheerio';
import type {
  CityWeather,
  ForecastDay,
  ForecastHalfDay,
  HourlyObservation,
  SynopticDay,
  WarningCategory,
  WarningSeverity,
  WeatherConditionKind,
  WeatherPayload,
  WeatherWarning,
} from '../shared/weather.ts';

const FHMZ_HOME_URL = 'https://www.fhmzbih.gov.ba/latinica/';
const FHMZ_LIVE_URL = 'https://www.fhmzbih.gov.ba/latinica/AKTUELNO/BosniaHerzegovina.php';
const CACHE_TTL_MS = 5 * 60 * 1000;

let cachedPayload: WeatherPayload | null = null;
let cachedAtMs = 0;

const CITY_CANONICAL_NAMES: Record<string, string> = {
  'sarajevo-bjelave': 'Sarajevo',
  'sarajevo bjelave': 'Sarajevo',
  'bosanski novi': 'Bosanski Novi',
  'sanski most': 'Sanski Most',
  'banja luka': 'Banja Luka',
  'mrkonjić grad': 'Mrkonjić Grad',
  'han pijesak': 'Han Pijesak',
  'ivan sedlo': 'Ivan Sedlo',
};

const CITY_TO_REGION: Record<string, string> = {
  'Banja Luka': 'Banja Luka',
  'Bihać': 'Bihać',
  'Bijeljina': 'Tuzla',
  'Bileća': 'Trebinje',
  'Bjelašnica': 'Sarajevo',
  'Bosanski Novi': 'Prijedor',
  'Brčko': 'Tuzla',
  'Bugojno': 'Sarajevo',
  'Čemerno': 'Trebinje',
  'Doboj': 'Banja Luka',
  'Drvar': 'Livno',
  'Foča': 'Foča',
  'Gacko': 'Trebinje',
  'Glamoč': 'Livno',
  'Goražde': 'Sarajevo',
  'Gradačac': 'Tuzla',
  'Han Pijesak': 'Foča',
  'Ivan Sedlo': 'Sarajevo',
  'Jajce': 'Sarajevo',
  'Kladanj': 'Tuzla',
  'Konjic': 'Mostar',
  'Kupres': 'Livno',
  'Livno': 'Livno',
  'Maglaj': 'Tuzla',
  'Mostar': 'Mostar',
  'Mrkonjić Grad': 'Banja Luka',
  'Neum': 'Mostar',
  'Odžak': 'Tuzla',
  'Posušje': 'Mostar',
  'Prijedor': 'Prijedor',
  'Ravno': 'Mostar',
  'Rudo': 'Višegrad',
  'Sanski Most': 'Bihać',
  'Sarajevo': 'Sarajevo',
  'Sokolac': 'Foča',
  'Srebrenica': 'Tuzla',
  'Stolac': 'Mostar',
  'Trebinje': 'Trebinje',
  'Tuzla': 'Tuzla',
  'Višegrad': 'Višegrad',
  'Zenica': 'Sarajevo',
  'Zvornik': 'Tuzla',
};

const BOSNIAN_DAYS = [
  'Nedjelja',
  'Ponedjeljak',
  'Utorak',
  'Srijeda',
  'Četvrtak',
  'Petak',
  'Subota',
];

const BOSNIAN_DAYS_SHORT = ['Ned', 'Pon', 'Uto', 'Sri', 'Čet', 'Pet', 'Sub'];

function cleanText(raw: string): string {
  return raw.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function normalizeCityName(raw: string): string {
  const cleaned = cleanText(raw);
  const lower = cleaned.toLowerCase();
  if (CITY_CANONICAL_NAMES[lower]) {
    return CITY_CANONICAL_NAMES[lower];
  }
  return cleaned;
}

function slugifyCity(name: string): string {
  return name
    .toLowerCase()
    .replace(/č/g, 'c')
    .replace(/ć/g, 'c')
    .replace(/ž/g, 'z')
    .replace(/š/g, 's')
    .replace(/đ/g, 'dj')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function parseNumber(raw: string): number | null {
  const cleaned = raw.replace(',', '.').match(/-?\d+(?:\.\d+)?/);
  if (!cleaned) return null;
  const num = Number(cleaned[0]);
  return Number.isFinite(num) ? num : null;
}

function parseDateParts(dateStr: string): { day: number; month: number; year: number } | null {
  const match = dateStr.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (!match) return null;
  return {
    day: Number(match[1]),
    month: Number(match[2]),
    year: Number(match[3]),
  };
}

function getDayLabels(dateStr: string, index: number): { dayLabel: string; shortDay: string } {
  if (index === 0) {
    return { dayLabel: 'Danas', shortDay: 'Danas' };
  }
  const parts = parseDateParts(dateStr);
  if (parts) {
    const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
    const dow = dt.getUTCDay();
    if (index === 1) {
      return { dayLabel: `Sutra · ${BOSNIAN_DAYS[dow]}`, shortDay: BOSNIAN_DAYS_SHORT[dow] };
    }
    return { dayLabel: BOSNIAN_DAYS[dow], shortDay: BOSNIAN_DAYS_SHORT[dow] };
  }
  return { dayLabel: index === 1 ? 'Sutra' : `Dan ${index + 1}`, shortDay: `D+${index}` };
}

export function classifyCondition(text: string, iconCode = ''): WeatherConditionKind {
  const t = text.toLowerCase();
  if (t.includes('grmljavin') || t.includes('oluja')) return 'thunder';
  if (t.includes('susnježic') || t.includes('susnjezic')) return 'sleet';
  if (t.includes('snijeg') || t.includes('snjež') || t.includes('mecav')) return 'snow';
  if (t.includes('pljusak') || t.includes('jaka kiša') || t.includes('obilna')) return 'heavy_rain';
  if (t.includes('kiš') || t.includes('kis')) return 'rain';
  if (t.includes('magl') || t.includes('sumaglic')) return 'fog';
  if (t.includes('pretežno vedro') || t.includes('malo oblačno')) return 'partly_cloudy';
  if (t.includes('vedro') || t.includes('sunčano') || t.includes('suncano')) return 'sun';
  if (t.includes('umjereno oblačno') || t.includes('promjenjivo') || t.includes('djelimično')) {
    return 'partly_cloudy';
  }
  if (t.includes('pretežno oblačno')) return 'overcast';
  if (t.includes('oblačno') || t.includes('oblacno')) return 'cloudy';

  const codeNum = parseNumber(iconCode);
  if (codeNum !== null) {
    if (codeNum <= 2) return 'sun';
    if (codeNum <= 4) return 'partly_cloudy';
    if (codeNum <= 6) return 'cloudy';
    if (codeNum >= 28) return 'thunder';
    if (codeNum >= 18) return 'rain';
  }
  return 'cloudy';
}

function detectWarningCategories(text: string): WarningCategory[] {
  const t = text.toLowerCase();
  const categories: WarningCategory[] = [];
  if (t.includes('vjetr') || t.includes('udari') || t.includes('bura') || t.includes('km/h')) {
    categories.push('vjetar');
  }
  if (t.includes('kiš') || t.includes('l/m2') || t.includes('plavlj') || t.includes('padavin') || t.includes('vod')) {
    categories.push('kisa');
  }
  if (t.includes('snijeg') || t.includes('poledic') || t.includes('susnjež') || t.includes('snjež')) {
    categories.push('snijeg');
  }
  if (t.includes('grmljav') || t.includes('oluj') || t.includes('munj')) {
    categories.push('grmljavina');
  }
  if (t.includes('magl') || t.includes('sumaglic')) {
    categories.push('magla');
  }
  if (t.includes('temperatur') || t.includes('toplotn') || t.includes('vruć') || t.includes('mraz') || t.includes('hladn')) {
    categories.push('temperatura');
  }
  if (categories.length === 0) {
    categories.push('ostalo');
  }
  return categories;
}

function detectWarningSeverity(text: string): { severity: WarningSeverity; severityLabel: string } {
  const upper = text.toUpperCase();
  if (
    upper.includes('CRVENO') ||
    upper.includes('IZUZETNO OPASNO') ||
    upper.includes('VRLO OPASNO') ||
    upper.includes('VELIKA ŠTETA') ||
    upper.includes('BUDITE VEOMA OPREZNI') ||
    (upper.includes('PODUZMITE MJERE') && !upper.includes('BUDITE SPREMNI'))
  ) {
    return { severity: 'red', severityLabel: 'Crveno upozorenje' };
  }
  if (
    upper.includes('BUDITE SPREMNI') ||
    upper.includes('NARANDŽAST') ||
    upper.includes('NARANDZAST') ||
    upper.includes('OPASNO VRIJEME')
  ) {
    return { severity: 'orange', severityLabel: 'Narandžasto upozorenje' };
  }
  return { severity: 'yellow', severityLabel: 'Žuto upozorenje' };
}

function parseDetailUrl(rawHref: string | undefined): string | null {
  if (!rawHref) return null;
  const trimmed = rawHref.trim();
  if (!trimmed || !/^\/latinica\/METEO\/prognoza[A-Z]{2}\.php$/i.test(trimmed)) {
    return null;
  }
  return `https://www.fhmzbih.gov.ba${trimmed}`;
}

async function fetchHtml(url: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; BiHVrijemeApp/1.0)',
        'Accept-Language': 'bs,hr,sr;q=0.9,en;q=0.7',
      },
    });
    if (!res.ok) {
      throw new Error(`FHMZ HTTP ${res.status} for ${url}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timeout);
  }
}

function parseHomepage(html: string): {
  forecastByCity: Map<string, { detailUrl: string | null; halfDays: ForecastHalfDay[] }>;
  warnings: WeatherWarning[];
  todaySynopsis: string | null;
  sarajevoPressureText: string | null;
  synopticDays: SynopticDay[];
} {
  const $ = cheerio.load(html);
  const forecastByCity = new Map<string, { detailUrl: string | null; halfDays: ForecastHalfDay[] }>();
  const dateOrder: string[] = [];

  for (let i = 1; i <= 8; i++) {
    const tableDivs = $(`div.prognoza#prognoza${i}`);
    tableDivs.each((_idx, divEl) => {
      const table = $(divEl).find('table').first();
      if (table.length === 0) return;

      const rows = table.find('tr');
      if (rows.length < 2) return;

      const headerText = cleanText(rows.first().find('td').first().text());
      const headerMatch = headerText.match(/(AM|PM)\s*:\s*(\d{1,2}\.\d{1,2}\.\d{4}\.?)/i);
      const period: 'AM' | 'PM' = headerMatch?.[1]?.toUpperCase() === 'PM' ? 'PM' : 'AM';
      const rawDate = headerMatch?.[2] || '';
      const date = rawDate.endsWith('.') ? rawDate : rawDate ? `${rawDate}.` : '';

      if (date && !dateOrder.includes(date)) {
        dateOrder.push(date);
      }
      const dayIdx = date ? dateOrder.indexOf(date) : Math.floor((i - 1) / 2);
      const { dayLabel, shortDay } = getDayLabels(date, dayIdx);

      rows.slice(1).each((_rIdx, rowEl) => {
        const cols = $(rowEl).find('td');
        if (cols.length < 4) return;
        const cityLink = $(cols[0]).find('a').first();
        const cityName = normalizeCityName(cityLink.length ? cityLink.text() : $(cols[0]).text());
        if (!cityName) return;

        const detailUrl = parseDetailUrl(cityLink.attr('href'));
        const iconSrc = $(cols[1]).find('img').attr('src') || '';
        const iconCodeMatch = iconSrc.match(/(F\d+)\.png/i);
        const iconCode = iconCodeMatch ? iconCodeMatch[1].toUpperCase() : '';
        const condition = cleanText($(cols[2]).text());
        const tempC = parseNumber($(cols[3]).text());

        const existing = forecastByCity.get(cityName) || { detailUrl: null, halfDays: [] };
        if (detailUrl && !existing.detailUrl) {
          existing.detailUrl = detailUrl;
        }
        existing.halfDays.push({
          date,
          dayLabel,
          shortDay,
          period,
          iconCode,
          kind: classifyCondition(condition, iconCode),
          condition,
          tempC,
        });
        forecastByCity.set(cityName, existing);
      });
    });
  }

  // Parse synoptic outlook (#gradovi1 + #gradovi2)
  const combinedSynopsis = cleanText(
    [$('#gradovi1').text(), $('#gradovi2').text()].filter(Boolean).join(' ')
  );
  let todaySynopsis: string | null = null;
  let sarajevoPressureText: string | null = null;
  const synopticDays: SynopticDay[] = [];

  if (combinedSynopsis) {
    const pressureMatch = combinedSynopsis.match(/Atmosferski tlak[^.]+\./i);
    if (pressureMatch) {
      sarajevoPressureText = cleanText(pressureMatch[0]);
    }

    const daySplitRegex = /PROGNOZA VREMENA ZA\s+(\d{1,2}\.\d{1,2}\.\d{4})\s*\(([^)]+)\)\.,?\s*/gi;
    const matches = [...combinedSynopsis.matchAll(daySplitRegex)];
    if (matches.length > 0) {
      const intro = combinedSynopsis.slice(0, matches[0].index).trim();
      const cleanedIntro = intro.replace(/\d{1,2}\.\d{1,2}\.\d{4}\.\s*-\s*\d{2}:\d{2}:\d{2}\.?/g, '').trim();
      if (cleanedIntro) {
        todaySynopsis = cleanedIntro;
      }
      for (let m = 0; m < matches.length; m++) {
        const start = (matches[m].index ?? 0) + matches[m][0].length;
        const end = m + 1 < matches.length ? (matches[m + 1].index ?? combinedSynopsis.length) : combinedSynopsis.length;
        const body = cleanText(combinedSynopsis.slice(start, end));
        synopticDays.push({
          date: `${matches[m][1]}.`,
          label: cleanText(matches[m][2]),
          text: body,
        });
      }
    } else {
      todaySynopsis = combinedSynopsis;
    }
  }

  // Parse Meteoalarm warnings box
  const warnings: WeatherWarning[] = [];
  const warningContainer = $('div')
    .filter((_idx, el) => {
      const style = $(el).attr('style') || '';
      return style.includes('overflow-y:scroll') && $(el).text().toLowerCase().includes('regija');
    })
    .first();

  if (warningContainer.length > 0) {
    const rawHtml = warningContainer.html() || '';
    const regionChunks = rawHtml.split(/<p>\s*<\/p>/i).map((c) => c.trim()).filter(Boolean);
    let warnIndex = 0;

    for (const chunk of regionChunks) {
      const chunk$ = cheerio.load(`<div>${chunk}</div>`);
      const innerHtml = chunk$('div').html() || '';
      const plain = cleanText(chunk$('div').text());
      const regionMatch = plain.match(/regija\s+([A-ZČĆŽŠĐa-zčćžšđ\s-]+?)(?=\s*\d{1,2}\.\d{1,2}\.\d{4}|\s*$)/);
      if (!regionMatch) continue;

      const region = cleanText(regionMatch[1]);
      // Skip empty duplicate "regija Mostar" headers
      const entries = innerHtml.split(/(?=<strong>\d{1,2}\.\d{1,2}\.\d{4}\.?<\/strong>)/i);

      for (const entry of entries) {
        const entryPlain = cleanText(cheerio.load(`<div>${entry}</div>`)('div').text());
        const timeMatch = entryPlain.match(
          /(\d{1,2}\.\d{1,2}\.\d{4}\.?)\s*od:\s*(\d{2}:\d{2})\s*do:\s*(\d{2}:\d{2})/i
        );
        if (!timeMatch) continue;

        const remainder = cleanText(entryPlain.slice((timeMatch.index ?? 0) + timeMatch[0].length));
        if (!remainder) continue;

        const lines = entry
          .split(/<br\s*\/?>/i)
          .map((l) => cleanText(cheerio.load(`<span>${l}</span>`)('span').text()))
          .filter(Boolean);

        const dateLineIdx = lines.findIndex((l) => /\d{1,2}\.\d{1,2}\.\d{4}/.test(l) && l.includes('od:'));
        const contentLines = dateLineIdx >= 0 ? lines.slice(dateLineIdx + 1) : lines;
        const summary = contentLines[0] || remainder;
        const advice = contentLines.slice(1).join(' ') || '';

        const { severity, severityLabel } = detectWarningSeverity(`${summary} ${advice}`);
        const categories = detectWarningCategories(`${summary} ${advice}`);

        warnIndex++;
        warnings.push({
          id: `${slugifyCity(region)}-${warnIndex}`,
          region,
          date: timeMatch[1].endsWith('.') ? timeMatch[1] : `${timeMatch[1]}.`,
          fromTime: timeMatch[2],
          toTime: timeMatch[3],
          summary,
          advice,
          severity,
          severityLabel,
          categories,
        });
      }
    }
  }

  return {
    forecastByCity,
    warnings,
    todaySynopsis,
    sarajevoPressureText,
    synopticDays,
  };
}

function parseLiveObservations(html: string): {
  observationTimeLabel: string;
  historyByCity: Map<string, HourlyObservation[]>;
} {
  const $ = cheerio.load(html);
  const historyByCity = new Map<string, HourlyObservation[]>();
  let observationTimeLabel = '';

  $('table').each((_tIdx, tableEl) => {
    const titleText = cleanText($(tableEl).find('tr').first().text());
    if (!titleText.toLowerCase().includes('vrijeme u bih')) return;

    const timeMatch = titleText.match(/(\d{1,2}\.\d{1,2}\.\d{4}\.?)\s*u\s*(\d{1,2})\s*h/i);
    const dateLabel = timeMatch ? timeMatch[1] : '';
    const hourNum = timeMatch ? timeMatch[2].padStart(2, '0') : '';
    const hour = hourNum ? `${hourNum}:00` : '';
    if (!observationTimeLabel && dateLabel && hour) {
      observationTimeLabel = `${dateLabel} u ${hourNum} h`;
    }

    const rows = $(tableEl).find('tr');
    rows.slice(2).each((_rIdx, rowEl) => {
      const cols = $(rowEl).find('td');
      if (cols.length < 10) return;

      const rawCity = cleanText($(cols[0]).text());
      if (!rawCity || rawCity.toLowerCase() === 'grad') return;
      const cityName = normalizeCityName(rawCity);

      const windDir = cleanText($(cols[1]).text());
      const windMs = parseNumber($(cols[2]).text());
      const windKmh = parseNumber($(cols[3]).text());
      const tempC = parseNumber($(cols[4]).text());
      const rawHumidity = parseNumber($(cols[5]).text());
      const humidity =
        rawHumidity !== null && rawHumidity >= 0 && rawHumidity <= 100 ? rawHumidity : null;
      const pressureHpa = parseNumber($(cols[6]).text());
      const rawSeaLevel = parseNumber($(cols[7]).text());
      // Guard against FHMZ placeholder/corrupted sea-level values (e.g. 267.0 or 156.5)
      const seaLevelPressureHpa =
        rawSeaLevel !== null && rawSeaLevel >= 900 && rawSeaLevel <= 1080 ? rawSeaLevel : null;
      const tendencyRaw = cleanText($(cols[8]).text());
      const tendency = tendencyRaw && tendencyRaw !== '-' ? tendencyRaw : '';
      const condition = cleanText($(cols[9]).text());

      const obs: HourlyObservation = {
        hour,
        dateLabel,
        tempC,
        windKmh,
        windMs,
        windDir,
        humidity,
        pressureHpa,
        seaLevelPressureHpa,
        tendency,
        condition,
      };

      const existing = historyByCity.get(cityName) || [];
      if (!existing.some((item) => item.hour === obs.hour && item.dateLabel === obs.dateLabel)) {
        existing.push(obs);
      }
      historyByCity.set(cityName, existing);
    });
  });

  // Sort each station's observations chronologically (oldest -> newest)
  for (const [city, items] of historyByCity.entries()) {
    items.sort((a, b) => a.hour.localeCompare(b.hour));
    historyByCity.set(city, items);
  }

  return { observationTimeLabel, historyByCity };
}

function buildForecastDays(halfDays: ForecastHalfDay[]): ForecastDay[] {
  const map = new Map<string, ForecastDay>();
  for (const hd of halfDays) {
    const key = hd.date || hd.dayLabel;
    const existing = map.get(key) || {
      date: hd.date,
      dayLabel: hd.dayLabel,
      shortDay: hd.shortDay,
      am: null,
      pm: null,
      minTempC: null,
      maxTempC: null,
    };
    if (hd.period === 'AM') {
      existing.am = hd;
      if (hd.tempC !== null) existing.minTempC = hd.tempC;
    } else {
      existing.pm = hd;
      if (hd.tempC !== null) existing.maxTempC = hd.tempC;
    }
    map.set(key, existing);
  }
  return Array.from(map.values());
}

export async function getFhmzWeatherData(forceRefresh = false): Promise<WeatherPayload> {
  const now = Date.now();
  if (!forceRefresh && cachedPayload && now - cachedAtMs < CACHE_TTL_MS) {
    return cachedPayload;
  }

  try {
    const [homeHtml, liveHtml] = await Promise.all([
      fetchHtml(FHMZ_HOME_URL),
      fetchHtml(FHMZ_LIVE_URL),
    ]);

    const { forecastByCity, warnings, todaySynopsis, sarajevoPressureText, synopticDays } =
      parseHomepage(homeHtml);
    const { observationTimeLabel, historyByCity } = parseLiveObservations(liveHtml);

    const allCityNames = new Set<string>([
      ...forecastByCity.keys(),
      ...historyByCity.keys(),
    ]);

    const cities: CityWeather[] = Array.from(allCityNames)
      .map((name) => {
        const forecastEntry = forecastByCity.get(name);
        const history = historyByCity.get(name) || [];
        const current = history.length > 0 ? history[history.length - 1] : null;
        const forecast = forecastEntry ? buildForecastDays(forecastEntry.halfDays) : [];
        const region = CITY_TO_REGION[name] || name;

        const activeWarnings = warnings.filter((w) => {
          const wr = w.region.toLowerCase();
          return wr === region.toLowerCase() || wr === name.toLowerCase();
        });

        return {
          id: slugifyCity(name),
          name,
          region,
          hasForecast: forecast.length > 0,
          hasLive: current !== null,
          current,
          history,
          forecast,
          activeWarnings,
          detailUrl: forecastEntry?.detailUrl || null,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'bs'));

    const payload: WeatherPayload = {
      source: 'Federalni hidrometeorološki zavod BiH',
      sourceUrl: FHMZ_HOME_URL,
      fetchedAt: new Date().toISOString(),
      observationTimeLabel: observationTimeLabel || new Date().toLocaleDateString('bs-BA'),
      sarajevoPressureText,
      todaySynopsis,
      synopticDays,
      cities,
      warnings,
      stale: false,
    };

    cachedPayload = payload;
    cachedAtMs = now;
    return payload;
  } catch (err) {
    if (cachedPayload) {
      return {
        ...cachedPayload,
        stale: true,
      };
    }
    throw err;
  }
}
