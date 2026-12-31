export type WarningSeverity = 'yellow' | 'orange' | 'red';

export type WarningCategory =
  | 'vjetar'
  | 'kisa'
  | 'snijeg'
  | 'grmljavina'
  | 'magla'
  | 'temperatura'
  | 'ostalo';

export type WeatherConditionKind =
  | 'sun'
  | 'partly_cloudy'
  | 'cloudy'
  | 'overcast'
  | 'rain'
  | 'heavy_rain'
  | 'snow'
  | 'sleet'
  | 'thunder'
  | 'fog';

export interface HourlyObservation {
  hour: string;
  dateLabel: string;
  tempC: number | null;
  windKmh: number | null;
  windMs: number | null;
  windDir: string;
  humidity: number | null;
  pressureHpa: number | null;
  seaLevelPressureHpa: number | null;
  tendency: string;
  condition: string;
}

export interface ForecastHalfDay {
  date: string;
  dayLabel: string;
  shortDay: string;
  period: 'AM' | 'PM';
  iconCode: string;
  kind: WeatherConditionKind;
  condition: string;
  tempC: number | null;
}

export interface ForecastDay {
  date: string;
  dayLabel: string;
  shortDay: string;
  am: ForecastHalfDay | null;
  pm: ForecastHalfDay | null;
  minTempC: number | null;
  maxTempC: number | null;
}

export interface WeatherWarning {
  id: string;
  region: string;
  date: string;
  fromTime: string;
  toTime: string;
  summary: string;
  advice: string;
  severity: WarningSeverity;
  severityLabel: string;
  categories: WarningCategory[];
}

export interface CityWeather {
  id: string;
  name: string;
  region: string;
  hasForecast: boolean;
  hasLive: boolean;
  current: HourlyObservation | null;
  history: HourlyObservation[];
  forecast: ForecastDay[];
  activeWarnings: WeatherWarning[];
  detailUrl: string | null;
}

export interface SynopticDay {
  date: string;
  label: string;
  text: string;
}

export interface WeatherPayload {
  source: string;
  sourceUrl: string;
  fetchedAt: string;
  observationTimeLabel: string;
  sarajevoPressureText: string | null;
  todaySynopsis: string | null;
  synopticDays: SynopticDay[];
  cities: CityWeather[];
  warnings: WeatherWarning[];
  stale: boolean;
}

export type AirQualityLevel =
  | 'good'
  | 'fair'
  | 'moderate'
  | 'poor'
  | 'very_poor'
  | 'extremely_poor';

export interface AirQualityData {
  cityId: string;
  cityName: string;
  time: string;
  europeanAqi: number | null;
  level: AirQualityLevel;
  levelLabel: string;
  advice: string;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  o3: number | null;
  so2: number | null;
  co: number | null;
  source: string;
}
