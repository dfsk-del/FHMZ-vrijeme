import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Clock,
  ExternalLink,
  MapPin,
  ShieldCheck,
  Thermometer,
  Wind,
} from 'lucide-react';
import type {
  CityWeather,
  WarningCategory,
  WarningSeverity,
  WeatherPayload,
} from '../../shared/weather.ts';
import {
  CATEGORY_LABELS,
  SEVERITY_LABELS,
  getSeverityRank,
  getSeverityStyles,
} from '../lib/weatherHelpers.ts';

interface WarningsViewProps {
  payload: WeatherPayload;
  selectedCity: CityWeather;
  onSelectRegionCity: (region: string) => void;
}

const FILTER_CATEGORIES: Array<'all' | WarningCategory> = [
  'all',
  'vjetar',
  'kisa',
  'snijeg',
  'grmljavina',
  'magla',
];

const FILTER_SEVERITIES: Array<'all' | WarningSeverity> = [
  'all',
  'red',
  'orange',
  'yellow',
];

function getCategoryIcon(category: WarningCategory) {
  switch (category) {
    case 'vjetar':
      return <Wind className="w-4 h-4 shrink-0" />;
    case 'kisa':
      return <CloudRain className="w-4 h-4 shrink-0" />;
    case 'snijeg':
      return <CloudSnow className="w-4 h-4 shrink-0" />;
    case 'grmljavina':
      return <CloudLightning className="w-4 h-4 shrink-0" />;
    case 'temperatura':
      return <Thermometer className="w-4 h-4 shrink-0" />;
    default:
      return <AlertTriangle className="w-4 h-4 shrink-0" />;
  }
}

export function WarningsView({
  payload,
  selectedCity,
  onSelectRegionCity,
}: WarningsViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | WarningCategory>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | WarningSeverity>('all');

  const countsBySeverity = useMemo(() => {
    const counts = { red: 0, orange: 0, yellow: 0 };
    for (const w of payload.warnings) {
      counts[w.severity]++;
    }
    return counts;
  }, [payload.warnings]);

  const filteredWarnings = useMemo(() => {
    return [...payload.warnings]
      .filter((w) => {
        if (categoryFilter !== 'all' && !w.categories.includes(categoryFilter)) return false;
        if (severityFilter !== 'all' && w.severity !== severityFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const aCity = a.region.toLowerCase() === selectedCity.region.toLowerCase() ? 1 : 0;
        const bCity = b.region.toLowerCase() === selectedCity.region.toLowerCase() ? 1 : 0;
        if (aCity !== bCity) return bCity - aCity;
        const rankDiff = getSeverityRank(b.severity) - getSeverityRank(a.severity);
        if (rankDiff !== 0) return rankDiff;
        return a.region.localeCompare(b.region, 'bs');
      });
  }, [categoryFilter, payload.warnings, selectedCity.region, severityFilter]);

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Header + Summary */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Meteoalarm upozorenja
          </h1>
          <div className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>Aktivno: {payload.warnings.length}</span>
            <span aria-hidden="true">·</span>
            <span className="text-orange-600 dark:text-orange-400 font-medium">
              Narandžasto: {countsBySeverity.orange}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-700 dark:text-amber-300 font-medium">
              Žuto: {countsBySeverity.yellow}
            </span>
            {countsBySeverity.red > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-red-600 dark:text-red-400 font-medium">
                  Crveno: {countsBySeverity.red}
                </span>
              </>
            )}
          </div>
        </div>

        <a
          href="https://www.meteoalarm.org/en/live/region/BA"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Meteoalarm mapa</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </section>

      {/* Interactive Filter Controls */}
      <section className="space-y-2.5">
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {FILTER_CATEGORIES.map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors border ${
                  active
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                {cat === 'all' ? 'Sve pojave' : CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {FILTER_SEVERITIES.map((sev) => {
            const active = severityFilter === sev;
            return (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? sev === 'red'
                      ? 'bg-red-600 text-white'
                      : sev === 'orange'
                        ? 'bg-orange-600 text-white'
                        : sev === 'yellow'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-300/70 dark:hover:bg-slate-700/80'
                }`}
              >
                {sev === 'all' ? 'Svi nivoi' : SEVERITY_LABELS[sev]}
              </button>
            );
          })}
        </div>
      </section>

      {/* Warning Cards */}
      {payload.warnings.length === 0 ? (
        <section className="rounded-3xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 p-8 text-center">
          <ShieldCheck className="w-10 h-10 text-emerald-500 mx-auto" />
          <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
            Trenutno nema aktivnih upozorenja
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            FHMZ BiH nije objavio opasne vremenske pojave za danas.
          </p>
        </section>
      ) : filteredWarnings.length === 0 ? (
        <section className="rounded-3xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 p-8 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Nema upozorenja za odabrane filtere.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('all');
              setSeverityFilter('all');
            }}
            className="mt-4 min-h-[44px] px-4 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 transition-colors"
          >
            Prikaži sva upozorenja
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          {filteredWarnings.map((w) => {
            const style = getSeverityStyles(w.severity);
            const matchesSelectedCity =
              w.region.toLowerCase() === selectedCity.region.toLowerCase();
            const categoryText = w.categories.map((c) => CATEGORY_LABELS[c]).join(' · ');

            return (
              <article
                key={w.id}
                className={`rounded-3xl border ${style.border} ${style.surface} p-5 flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className={`text-xs font-semibold flex items-center gap-1.5 ${style.text}`}>
                        {getCategoryIcon(w.categories[0])}
                        <span>{w.severityLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{categoryText}</span>
                      </div>
                      <h2 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span>Regija {w.region}</span>
                        {matchesSelectedCity && (
                          <span className="text-xs font-medium text-sky-700 dark:text-sky-300">
                            · Vaš grad
                          </span>
                        )}
                      </h2>
                    </div>
                  </div>

                  <div className="mt-2 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {w.date} {w.fromTime} – {w.toTime}
                    </span>
                  </div>

                  <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                    {w.summary}
                  </p>
                  {w.advice && (
                    <p className="mt-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {w.advice}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-900/10 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => onSelectRegionCity(w.region)}
                    className="inline-flex items-center gap-1.5 min-h-[38px] text-xs font-semibold text-slate-900 dark:text-white hover:underline"
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>Pogledaj vrijeme za {w.region}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
