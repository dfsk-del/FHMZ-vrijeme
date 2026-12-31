import type {
  AirQualityData,
  AirQualityLevel,
  CityWeather,
  ForecastDay,
  HourlyObservation,
  WeatherConditionKind,
  WeatherPayload,
} from '../../shared/weather.ts';
import { CITY_COORDS } from '../../shared/cityCoordinates.ts';

interface CityMeta {
  id: string;
  name: string;
  region: string;
}

const BIH_CITY_META: CityMeta[] = [
  { id: 'banja-luka', name: 'Banja Luka', region: 'Banja Luka' },
  { id: 'bihac', name: 'Bihać', region: 'Bihać' },
  { id: 'bijeljina', name: 'Bijeljina', region: 'Tuzla' },
  { id: 'bileca', name: 'Bileća', region: 'Trebinje' },
  { id: 'bjelasnica', name: 'Bjelašnica', region: 'Sarajevo' },
  { id: 'bosanski-novi', name: 'Bosanski Novi', region: 'Prijedor' },
  { id: 'brcko', name: 'Brčko', region: 'Tuzla' },
  { id: 'bugojno', name: 'Bugojno', region: 'Sarajevo' },
  { id: 'cemerno', name: 'Čemerno', region: 'Trebinje' },
  { id: 'doboj', name: 'Doboj', region: 'Banja Luka' },
  { id: 'drvar', name: 'Drvar', region: 'Livno' },
  { id: 'foca', name: 'Foča', region: 'Foča' },
  { id: 'gacko', name: 'Gacko', region: 'Trebinje' },
  { id: 'glamoc', name: 'Glamoč', region: 'Livno' },
  { id: 'gorazde', name: 'Goražde', region: 'Sarajevo' },
  { id: 'gradacac', name: 'Gradačac', region: 'Tuzla' },
  { id: 'han-pijesak', name: 'Han Pijesak', region: 'Foča' },
  { id: 'ivan-sedlo', name: 'Ivan Sedlo', region: 'Sarajevo' },
  { id: 'jajce', name: 'Jajce', region: 'Sarajevo' },
  { id: 'kladanj', name: 'Kladanj', region: 'Tuzla' },
  { id: 'konjic', name: 'Konjic', region: 'Mostar' },
  { id: 'kupres', name: 'Kupres', region: 'Livno' },
  { id: 'livno', name: 'Livno', region: 'Livno' },
  { id: 'maglaj', name: 'Maglaj', region: 'Tuzla' },
  { id: 'mostar', name: 'Mostar', region: 'Mostar' },
  { id: 'mrkonjic-grad', name: 'Mrkonjić Grad', region: 'Banja Luka' },
  { id: 'neum', name: 'Neum', region: 'Mostar' },
  { id: 'odzak', name: 'Odžak', region: 'Tuzla' },
  { id: 'posusje', name: 'Posušje', region: 'Mostar' },
  { id: 'prijedor', name: 'Prijedor', region: 'Prijedor' },
  { id: 'ravno', name: 'Ravno', region: 'Mostar' },
  { id: 'rudo', name: 'Rudo', region: 'Višegrad' },
  { id: 'sanski-most', name: 'Sanski Most', region: 'Bihać' },
  { id: 'sarajevo', name: 'Sarajevo', region: 'Sarajevo' },
  { id: 'sokolac', name: 'Sokolac', region: 'Foča' },
  { id: 'srebrenica', name: 'Srebrenica', region: 'Tuzla' },
  { id: 'stolac', name: 'Stolac', region: 'Mostar' },
  { id: 'trebinje', name: 'Trebinje', region: 'Trebinje' },
  { id: 'tuzla', name: 'Tuzla', region: 'Tuzla' },
  { id: 'visegrad', name: 'Višegrad', region: 'Višegrad' },
  { id: 'zenica', name: 'Zenica', region: 'Sarajevo' },
  { id: 'zvornik', name: 'Zvornik', region: 'Tuzla' },
];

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

const WIND_DIRS_SIMPLE = ['S', 'SI', 'I', 'JI', 'J', 'JZ', 'Z', 'SZ'];

function degToWindDir(deg: unknown): string {
  if (typeof deg !== 'number' || !Number.isFinite(deg)) return '';
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return WIND_DIRS_SIMPLE[idx] || '';
}

function wmoToCondition(code: unknown): { kind: WeatherConditionKind; label: string } {
  const c = typeof code === 'number' && Number.isFinite(code) ? Math.round(code) : 3;
  if (c === 0) return { kind: 'sun', label: 'Vedro' };
  if (c === 1) return { kind: 'partly_cloudy', label: 'Pretežno vedro' };
  if (c === 2) return { kind: 'partly_cloudy', label: 'Umjereno oblačno' };
  if (c === 3) return { kind: 'overcast', label: 'Oblačno' };
  if (c === 45 || c === 48) return { kind: 'fog', label: 'Magla' };
  if (c >= 51 && c <= 57) return { kind: 'rain', label: 'Slaba kiša / rosulja' };
  if (c === 61 || c === 63 || c === 80 || c === 81) return { kind: 'rain', label: 'Kiša' };
  if (c === 65 || c === 82) return { kind: 'heavy_rain', label: 'Jaka kiša / pljusak' };
  if (c === 66 || c === 67) return { kind: 'sleet', label: 'Ledena kiša' };
  if (c >= 71 && c <= 77) return { kind: 'snow', label: 'Snijeg' };
  if (c === 85 || c === 86) return { kind: 'snow', label: 'Pljuskovi snijega' };
  if (c >= 95) return { kind: 'thunder', label: 'Grmljavina i pljuskovi' };
  return { kind: 'cloudy', label: 'Oblačno' };
}

function roundOrNull(val: unknown, decimals = 0): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  const f = 10 ** decimals;
  return Math.round(val * f) / f;
}

function formatIsoDateBs(isoDate: string): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return isoDate;
  return `${Number(m[3])}.${Number(m[2])}.${m[1]}.`;
}

function formatHourFromIso(isoTime: string): string {
  const m = isoTime.match(/T(\d{2}:\d{2})/);
  return m ? m[1] : '';
}

function getDayLabelsFromIso(isoDate: string, index: number): { dayLabel: string; shortDay: string } {
  if (index === 0) return { dayLabel: 'Danas', shortDay: 'Danas' };
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    const dow = dt.getUTCDay();
    if (index === 1) {
      return { dayLabel: `Sutra · ${BOSNIAN_DAYS[dow]}`, shortDay: BOSNIAN_DAYS_SHORT[dow] };
    }
    return { dayLabel: BOSNIAN_DAYS[dow], shortDay: BOSNIAN_DAYS_SHORT[dow] };
  }
  return { dayLabel: index === 1 ? 'Sutra' : `Dan ${index + 1}`, shortDay: `D+${index}` };
}

interface OpenMeteoForecastItem {
  current?: {
    time?: string;
    temperature_2m?: number;
    relative_humidity_2m?: number;
    weather_code?: number;
    surface_pressure?: number;
    pressure_msl?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
  };
  hourly?: {
    time?: string[];
    temperature_2m?: number[];
    relative_humidity_2m?: number[];
    surface_pressure?: number[];
    pressure_msl?: number[];
    wind_speed_10m?: number[];
    wind_direction_10m?: number[];
    weather_code?: number[];
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
  };
}

export async function fetchOpenMeteoWeatherFallback(): Promise<WeatherPayload> {
  const validCities = BIH_CITY_META.filter((c) => Boolean(CITY_COORDS[c.id]));
  const lats = validCities.map((c) => CITY_COORDS[c.id].lat).join(',');
  const lons = validCities.map((c) => CITY_COORDS[c.id].lon).join(',');

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', lats);
  url.searchParams.set('longitude', lons);
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,weather_code,surface_pressure,pressure_msl,wind_speed_10m,wind_direction_10m'
  );
  url.searchParams.set(
    'hourly',
    'temperature_2m,relative_humidity_2m,surface_pressure,pressure_msl,wind_speed_10m,wind_direction_10m,weather_code'
  );
  url.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min');
  url.searchParams.set('past_hours', '6');
  url.searchParams.set('forecast_hours', '1');
  url.searchParams.set('forecast_days', '4');
  url.searchParams.set('wind_speed_unit', 'kmh');
  url.searchParams.set('timezone', 'Europe/Sarajevo');

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`Open-Meteo HTTP ${res.status}`);
  }

  const raw = (await res.json()) as OpenMeteoForecastItem | OpenMeteoForecastItem[];
  const items = Array.isArray(raw) ? raw : [raw];

  let observationTimeLabel = '';
  const cities: CityWeather[] = validCities
    .map((meta, idx) => {
      const item = items[idx] || {};
      const cur = item.current || {};
      const curTime = typeof cur.time === 'string' ? cur.time : '';
      const dateStr = formatIsoDateBs(curTime);
      const hourStr = formatHourFromIso(curTime);
      if (!observationTimeLabel && dateStr && hourStr) {
        observationTimeLabel = `${dateStr} u ${hourStr} h`;
      }

      const cond = wmoToCondition(cur.weather_code);
      const windKmh = roundOrNull(cur.wind_speed_10m, 0);
      const current: HourlyObservation = {
        hour: hourStr,
        dateLabel: dateStr,
        tempC: roundOrNull(cur.temperature_2m, 1),
        windKmh,
        windMs: windKmh !== null ? roundOrNull(windKmh / 3.6, 1) : null,
        windDir: degToWindDir(cur.wind_direction_10m),
        humidity: roundOrNull(cur.relative_humidity_2m, 0),
        pressureHpa: roundOrNull(cur.surface_pressure, 0),
        seaLevelPressureHpa: roundOrNull(cur.pressure_msl, 0),
        tendency: '',
        condition: cond.label,
      };

      const hTimes = item.hourly?.time || [];
      const history: HourlyObservation[] = hTimes
        .map((t, hIdx) => {
          const hCond = wmoToCondition(item.hourly?.weather_code?.[hIdx]);
          const hWindKmh = roundOrNull(item.hourly?.wind_speed_10m?.[hIdx], 0);
          return {
            hour: formatHourFromIso(t),
            dateLabel: formatIsoDateBs(t),
            tempC: roundOrNull(item.hourly?.temperature_2m?.[hIdx], 1),
            windKmh: hWindKmh,
            windMs: hWindKmh !== null ? roundOrNull(hWindKmh / 3.6, 1) : null,
            windDir: degToWindDir(item.hourly?.wind_direction_10m?.[hIdx]),
            humidity: roundOrNull(item.hourly?.relative_humidity_2m?.[hIdx], 0),
            pressureHpa: roundOrNull(item.hourly?.surface_pressure?.[hIdx], 0),
            seaLevelPressureHpa: roundOrNull(item.hourly?.pressure_msl?.[hIdx], 0),
            tendency: '',
            condition: hCond.label,
          };
        })
        .slice(-7);

      const dTimes = item.daily?.time || [];
      const forecast: ForecastDay[] = dTimes.slice(0, 4).map((isoDate, dIdx) => {
        const dDate = formatIsoDateBs(isoDate);
        const { dayLabel, shortDay } = getDayLabelsFromIso(isoDate, dIdx);
        const dCond = wmoToCondition(item.daily?.weather_code?.[dIdx]);
        const minTempC = roundOrNull(item.daily?.temperature_2m_min?.[dIdx], 0);
        const maxTempC = roundOrNull(item.daily?.temperature_2m_max?.[dIdx], 0);

        return {
          date: dDate,
          dayLabel,
          shortDay,
          minTempC,
          maxTempC,
          am: {
            date: dDate,
            dayLabel,
            shortDay,
            period: 'AM',
            iconCode: '',
            kind: dCond.kind,
            condition: dCond.label,
            tempC: minTempC,
          },
          pm: {
            date: dDate,
            dayLabel,
            shortDay,
            period: 'PM',
            iconCode: '',
            kind: dCond.kind,
            condition: dCond.label,
            tempC: maxTempC,
          },
        };
      });

      return {
        id: meta.id,
        name: meta.name,
        region: meta.region,
        hasForecast: forecast.length > 0,
        hasLive: true,
        current,
        history,
        forecast,
        activeWarnings: [],
        detailUrl: null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'bs'));

  return {
    source: 'Open-Meteo (rezervni izvor)',
    sourceUrl: 'https://open-meteo.com/',
    fetchedAt: new Date().toISOString(),
    observationTimeLabel: observationTimeLabel || new Date().toLocaleDateString('bs-BA'),
    sarajevoPressureText: null,
    todaySynopsis:
      'Prikazani su podaci uživo sa Open-Meteo servisa jer FHMZ server trenutno nije dostupan. Zvanična Meteoalarm upozorenja nisu dostupna u ovom režimu.',
    synopticDays: [],
    cities,
    warnings: [],
    stale: false,
  };
}

function classifyEuropeanAqi(aqi: number | null): {
  level: AirQualityLevel;
  levelLabel: string;
  advice: string;
} {
  if (aqi === null || aqi <= 20) {
    return {
      level: 'good',
      levelLabel: 'Dobar',
      advice: 'Kvalitet zraka je vrlo dobar — idealni uslovi za boravak i aktivnosti na otvorenom.',
    };
  }
  if (aqi <= 40) {
    return {
      level: 'fair',
      levelLabel: 'Zadovoljavajući',
      advice: 'Zrak je prihvatljivog kvaliteta za većinu osoba i uobičajene aktivnosti na otvorenom.',
    };
  }
  if (aqi <= 60) {
    return {
      level: 'moderate',
      levelLabel: 'Umjeren',
      advice: 'Osjetljive osobe mogu osjetiti blage smetnje pri dužem boravku na otvorenom.',
    };
  }
  if (aqi <= 80) {
    return {
      level: 'poor',
      levelLabel: 'Loš',
      advice: 'Preporučuje se smanjenje intenzivnih aktivnosti vani, posebno za djecu i osjetljive osobe.',
    };
  }
  if (aqi <= 100) {
    return {
      level: 'very_poor',
      levelLabel: 'Vrlo loš',
      advice: 'Izbjegavajte duži boravak na otvorenom i ograničite provjetravanje u najzagađenijim satima.',
    };
  }
  return {
    level: 'extremely_poor',
    levelLabel: 'Izuzetno loš',
    advice: 'Ostanite u zatvorenom prostoru kad god je moguće i izbjegavajte fizički napor vani.',
  };
}

export async function fetchOpenMeteoAirQualityFallback(
  cityId: string,
  cityName = cityId
): Promise<AirQualityData | null> {
  const safeId = cityId.trim().toLowerCase();
  const coords = CITY_COORDS[safeId];
  if (!coords) return null;

  const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  url.searchParams.set('latitude', String(coords.lat));
  url.searchParams.set('longitude', String(coords.lon));
  url.searchParams.set(
    'current',
    'european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone'
  );
  url.searchParams.set('timezone', 'Europe/Sarajevo');

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`Open-Meteo AQI HTTP ${res.status}`);
  }

  const json = (await res.json()) as {
    current?: {
      time?: string;
      european_aqi?: number;
      pm2_5?: number;
      pm10?: number;
      nitrogen_dioxide?: number;
      ozone?: number;
      sulphur_dioxide?: number;
      carbon_monoxide?: number;
    };
  };

  const current = json.current || {};
  const europeanAqi = roundOrNull(current.european_aqi, 1);
  const { level, levelLabel, advice } = classifyEuropeanAqi(europeanAqi);

  return {
    cityId: safeId,
    cityName,
    time: typeof current.time === 'string' ? current.time : new Date().toISOString(),
    europeanAqi: europeanAqi !== null ? Math.round(europeanAqi) : null,
    level,
    levelLabel,
    advice,
    pm25: roundOrNull(current.pm2_5, 1),
    pm10: roundOrNull(current.pm10, 1),
    no2: roundOrNull(current.nitrogen_dioxide, 1),
    o3: roundOrNull(current.ozone, 1),
    so2: roundOrNull(current.sulphur_dioxide, 1),
    co: roundOrNull(current.carbon_monoxide, 1),
    source: 'Open-Meteo (CAMS)',
  };
}
