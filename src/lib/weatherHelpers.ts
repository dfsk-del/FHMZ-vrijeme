import type { CityWeather, WarningCategory, WarningSeverity } from '../../shared/weather.ts';

export const CATEGORY_LABELS: Record<WarningCategory, string> = {
  vjetar: 'Vjetar',
  kisa: 'Kiša',
  snijeg: 'Snijeg',
  grmljavina: 'Grmljavina',
  magla: 'Magla',
  temperatura: 'Temperatura',
  ostalo: 'Ostalo',
};

export const SEVERITY_LABELS: Record<WarningSeverity, string> = {
  red: 'Crveno',
  orange: 'Narandžasto',
  yellow: 'Žuto',
};

export function getSeverityRank(severity: WarningSeverity): number {
  if (severity === 'red') return 3;
  if (severity === 'orange') return 2;
  return 1;
}

export function getSeverityStyles(severity: WarningSeverity): {
  surface: string;
  text: string;
  icon: string;
  border: string;
  solid: string;
} {
  switch (severity) {
    case 'red':
      return {
        surface: 'bg-red-500/10 dark:bg-red-500/15',
        text: 'text-red-700 dark:text-red-300',
        icon: 'text-red-600 dark:text-red-400',
        border: 'border-red-500/30 dark:border-red-400/30',
        solid: 'bg-red-600 text-white',
      };
    case 'orange':
      return {
        surface: 'bg-orange-500/10 dark:bg-orange-500/15',
        text: 'text-orange-700 dark:text-orange-300',
        icon: 'text-orange-600 dark:text-orange-400',
        border: 'border-orange-500/30 dark:border-orange-400/30',
        solid: 'bg-orange-600 text-white',
      };
    default:
      return {
        surface: 'bg-amber-500/12 dark:bg-amber-400/12',
        text: 'text-amber-800 dark:text-amber-300',
        icon: 'text-amber-600 dark:text-amber-400',
        border: 'border-amber-500/30 dark:border-amber-400/30',
        solid: 'bg-amber-500 text-slate-950',
      };
  }
}

export function getHighestSeverity(city: CityWeather): WarningSeverity | null {
  if (city.activeWarnings.length === 0) return null;
  let max: WarningSeverity = 'yellow';
  for (const w of city.activeWarnings) {
    if (getSeverityRank(w.severity) > getSeverityRank(max)) {
      max = w.severity;
    }
  }
  return max;
}

export function formatWindDirection(dir: string): string {
  const map: Record<string, string> = {
    N: 'Sjever (N)',
    NE: 'Sjeveroistok (NE)',
    E: 'Istok (E)',
    SE: 'Jugoistok (SE)',
    S: 'Jug (S)',
    SW: 'Jugozapad (SW)',
    W: 'Zapad (W)',
    NW: 'Sjeverozapad (NW)',
    C: 'Tiho',
  };
  return map[dir.toUpperCase()] || dir || 'N/A';
}

export function getDisplayTemp(city: CityWeather): number | null {
  if (city.current?.tempC !== null && city.current?.tempC !== undefined) {
    return city.current.tempC;
  }
  const today = city.forecast[0];
  if (today?.maxTempC !== null && today?.maxTempC !== undefined) {
    return today.maxTempC;
  }
  if (today?.minTempC !== null && today?.minTempC !== undefined) {
    return today.minTempC;
  }
  return null;
}

export function getDisplayCondition(city: CityWeather): string {
  if (city.current?.condition) return city.current.condition;
  const today = city.forecast[0];
  return today?.pm?.condition || today?.am?.condition || 'Nema podataka';
}

export function capitalizeFirst(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatFetchedTime(iso: string): string {
  try {
    const dt = new Date(iso);
    return dt.toLocaleTimeString('bs-BA', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}
