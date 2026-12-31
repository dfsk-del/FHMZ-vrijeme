import type { AirQualityData, AirQualityLevel } from '../shared/weather.ts';
import { CITY_COORDS } from '../shared/cityCoordinates.ts';

const AIR_QUALITY_CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { data: AirQualityData; fetchedAtMs: number }>();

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

function roundOrNull(val: unknown): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  return Math.round(val * 10) / 10;
}

export async function getCityAirQuality(cityId: string, cityName = cityId): Promise<AirQualityData | null> {
  const safeId = cityId.trim().toLowerCase();
  const coords = CITY_COORDS[safeId];
  if (!coords) {
    return null;
  }

  const now = Date.now();
  const hit = cache.get(safeId);
  if (hit && now - hit.fetchedAtMs < AIR_QUALITY_CACHE_TTL_MS) {
    return { ...hit.data, cityName };
  }

  const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  url.searchParams.set('latitude', String(coords.lat));
  url.searchParams.set('longitude', String(coords.lon));
  url.searchParams.set(
    'current',
    'european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone'
  );
  url.searchParams.set('timezone', 'Europe/Sarajevo');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent': 'BiHVrijemeApp/1.0',
      },
    });
    if (!res.ok) {
      throw new Error(`Air quality HTTP ${res.status}`);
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
    const europeanAqi = roundOrNull(current.european_aqi);
    const { level, levelLabel, advice } = classifyEuropeanAqi(europeanAqi);

    const data: AirQualityData = {
      cityId: safeId,
      cityName,
      time: typeof current.time === 'string' ? current.time : new Date().toISOString(),
      europeanAqi: europeanAqi !== null ? Math.round(europeanAqi) : null,
      level,
      levelLabel,
      advice,
      pm25: roundOrNull(current.pm2_5),
      pm10: roundOrNull(current.pm10),
      no2: roundOrNull(current.nitrogen_dioxide),
      o3: roundOrNull(current.ozone),
      so2: roundOrNull(current.sulphur_dioxide),
      co: roundOrNull(current.carbon_monoxide),
      source: 'Open-Meteo (CAMS)',
    };

    cache.set(safeId, { data, fetchedAtMs: now });
    return data;
  } catch (err) {
    if (hit) {
      return { ...hit.data, cityName };
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
