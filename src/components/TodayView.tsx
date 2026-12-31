import {
  AlertTriangle,
  ArrowRight,
  Compass,
  Droplets,
  Gauge,
  Star,
  Wind,
} from 'lucide-react';
import type { CityWeather, WeatherPayload } from '../../shared/weather.ts';
import {
  CATEGORY_LABELS,
  capitalizeFirst,
  formatWindDirection,
  getDisplayCondition,
  getDisplayTemp,
  getHighestSeverity,
  getSeverityStyles,
} from '../lib/weatherHelpers.ts';
import {
  WeatherIcon,
  getConditionKindFromText,
  getHeroGradientClass,
} from './WeatherIcon.tsx';
import { HourlyTrendChart } from './HourlyTrendChart.tsx';
import { AirQualityCard } from './AirQualityCard.tsx';

interface TodayViewProps {
  city: CityWeather;
  payload: WeatherPayload;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onOpenCityPicker: () => void;
  onOpenForecast: (dayIndex?: number) => void;
  onOpenWarnings: () => void;
}

export function TodayView({
  city,
  payload,
  isFavorite,
  onToggleFavorite,
  onOpenCityPicker,
  onOpenForecast,
  onOpenWarnings,
}: TodayViewProps) {
  const temp = getDisplayTemp(city);
  const condition = getDisplayCondition(city);
  const heroKind =
    city.current?.condition
      ? getConditionKindFromText(city.current.condition)
      : city.forecast[0]?.pm?.kind || city.forecast[0]?.am?.kind || 'cloudy';

  const heroGradient = getHeroGradientClass(heroKind);
  const todayForecast = city.forecast[0];
  const topSeverity = getHighestSeverity(city);
  const topWarningStyle = topSeverity ? getSeverityStyles(topSeverity) : null;

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Main Hero + Quick 3-day split on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
        {/* Hero Weather Card */}
        <section
          className={`lg:col-span-7 relative overflow-hidden rounded-3xl bg-gradient-to-br ${heroGradient} text-white p-6 sm:p-8 shadow-sm flex flex-col justify-between min-h-[270px]`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <button
                type="button"
                onClick={onOpenCityPicker}
                className="text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 rounded-lg"
              >
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance group-hover:underline underline-offset-4">
                  {city.name}
                </h1>
              </button>
              <div className="mt-1 text-xs sm:text-sm text-white/80 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>Regija {city.region}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {city.current?.hour
                    ? `Mjerenje u ${city.current.hour.replace(':00', 'h')}`
                    : payload.observationTimeLabel}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleFavorite}
              className="min-h-[44px] min-w-[44px] -mt-1 -mr-1 flex items-center justify-center rounded-2xl bg-white/10 hover:bg-white/20 transition-colors shrink-0"
              aria-label={isFavorite ? 'Ukloni iz omiljenih' : 'Dodaj u omiljene'}
            >
              <Star
                className={`w-5 h-5 ${
                  isFavorite ? 'fill-amber-300 text-amber-300' : 'text-white/90'
                }`}
              />
            </button>
          </div>

          <div className="mt-6 flex items-end justify-between gap-4">
            <div>
              <div className="flex items-start gap-1">
                <span className="font-mono tabular-nums text-6xl sm:text-7xl font-semibold tracking-tight leading-none">
                  {temp !== null ? temp : '—'}
                </span>
                <span className="text-2xl sm:text-3xl font-medium text-white/85 mt-1">°C</span>
              </div>
              <p className="mt-3 text-base sm:text-lg font-medium text-white/95">
                {capitalizeFirst(condition)}
              </p>
              {todayForecast && (
                <div className="mt-1 text-xs sm:text-sm text-white/80 font-mono tabular-nums flex items-center gap-2">
                  <span>Min {todayForecast.minTempC ?? '—'}°</span>
                  <span aria-hidden="true">·</span>
                  <span>Max {todayForecast.maxTempC ?? '—'}°</span>
                </div>
              )}
            </div>

            <div className="shrink-0 -mb-2 -mr-1">
              <WeatherIcon kind={heroKind} size={96} className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-md" />
            </div>
          </div>
        </section>

        {/* Next Days Quick Card */}
        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Trodnevna prognoza
              </h2>
              {city.hasForecast && (
                <button
                  type="button"
                  onClick={() => onOpenForecast(0)}
                  className="inline-flex items-center gap-1 min-h-[36px] text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
                >
                  <span>Detaljnije</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {city.hasForecast ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {city.forecast.slice(0, 4).map((day, idx) => {
                  const iconKind = day.pm?.kind || day.am?.kind || 'cloudy';
                  const desc = day.pm?.condition || day.am?.condition || '';
                  return (
                    <button
                      key={day.date || idx}
                      type="button"
                      onClick={() => onOpenForecast(idx)}
                      className="w-full min-h-[54px] py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-xl transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <WeatherIcon kind={iconKind} size={32} className="shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {day.dayLabel}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {capitalizeFirst(desc)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 font-mono tabular-nums text-sm shrink-0">
                        <span className="text-slate-500 dark:text-slate-400">
                          {day.minTempC ?? '—'}°
                        </span>
                        <span className="text-slate-300 dark:text-slate-700">/</span>
                        <span className="font-semibold text-slate-900 dark:text-white min-w-[2.5ch] text-right">
                          {day.maxTempC ?? '—'}°
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="py-6 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Za stanicu {city.name} FHMZ objavljuje trenutna mjerenja. Za trodnevni pregled
                otvorite najbliži prognostički grad u regiji {city.region}.
                <button
                  type="button"
                  onClick={onOpenCityPicker}
                  className="mt-3 block min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  Odaberi drugi grad
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Regional Weather Warning Banner (when active for selected city) */}
      {city.activeWarnings.length > 0 && topWarningStyle && (
        <section
          className={`rounded-2xl border ${topWarningStyle.border} ${topWarningStyle.surface} p-4 sm:p-5`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <AlertTriangle className={`w-5 h-5 mt-0.5 shrink-0 ${topWarningStyle.icon}`} />
              <div className="min-w-0">
                <div className={`text-sm font-semibold ${topWarningStyle.text}`}>
                  {city.activeWarnings.length === 1
                    ? city.activeWarnings[0].severityLabel
                    : `${city.activeWarnings.length} aktivna upozorenja`}{' '}
                  · Regija {city.region}
                </div>
                <p className="mt-1 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {city.activeWarnings
                    .map((w) => {
                      const cats = w.categories.map((c) => CATEGORY_LABELS[c]).join(', ');
                      return `${cats}: ${w.summary}`;
                    })
                    .join(' ')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenWarnings}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold text-slate-900 dark:text-white hover:bg-white dark:hover:bg-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Sva upozorenja</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* Live Metrics Grid */}
      {city.current && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <MetricCard
            icon={<Wind className="w-4 h-4 text-sky-600 dark:text-sky-400" />}
            label="Vjetar"
            value={city.current.windKmh !== null ? `${city.current.windKmh} km/h` : '—'}
            sub={
              city.current.windMs !== null
                ? `${city.current.windMs} m/s`
                : 'Bez podatka'
            }
          />
          <MetricCard
            icon={<Compass className="w-4 h-4 text-sky-600 dark:text-sky-400" />}
            label="Smjer vjetra"
            value={city.current.windDir || '—'}
            sub={formatWindDirection(city.current.windDir)}
          />
          <MetricCard
            icon={<Droplets className="w-4 h-4 text-sky-600 dark:text-sky-400" />}
            label="Vlažnost zraka"
            value={city.current.humidity !== null ? `${city.current.humidity}%` : '—'}
            sub={
              city.current.humidity !== null
                ? city.current.humidity >= 80
                  ? 'Visoka vlažnost'
                  : city.current.humidity >= 45
                    ? 'Umjerena'
                    : 'Suh zrak'
                : 'Bez podatka'
            }
          />
          <MetricCard
            icon={<Gauge className="w-4 h-4 text-sky-600 dark:text-sky-400" />}
            label="Pritisak"
            value={
              city.current.seaLevelPressureHpa !== null
                ? `${city.current.seaLevelPressureHpa} hPa`
                : city.current.pressureHpa !== null
                  ? `${city.current.pressureHpa} hPa`
                  : '—'
            }
            sub={
              city.current.seaLevelPressureHpa !== null
                ? `Stanica: ${city.current.pressureHpa ?? '—'} hPa`
                : 'Stanični pritisak'
            }
          />
        </section>
      )}

      {/* Air Quality for Selected City */}
      <AirQualityCard city={city} />

      {/* Hourly Trend + Synoptic Text */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
        {city.history.length >= 2 && (
          <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-3 mb-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Danas po satima
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Izmjereno · {city.history.length} termina
              </span>
            </div>
            <HourlyTrendChart history={city.history} />
            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex gap-4 overflow-x-auto no-scrollbar">
              {city.history.map((h) => (
                <div
                  key={h.hour}
                  className="shrink-0 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums"
                >
                  <span className="text-slate-800 dark:text-slate-200 font-medium">{h.hour.replace(':00', 'h')}</span>
                  {h.windKmh !== null && <span> · {h.windKmh} km/h</span>}
                  {h.humidity !== null && <span> · {h.humidity}%</span>}
                </div>
              ))}
            </div>
          </section>
        )}

        {payload.todaySynopsis && (
          <section
            className={`${
              city.history.length >= 2 ? 'lg:col-span-5' : 'lg:col-span-12'
            } rounded-3xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 p-5 sm:p-6 flex flex-col justify-between`}
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Opća prognoza za BiH
              </h2>
              <p className="mt-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {payload.todaySynopsis}
              </p>
            </div>
            <p className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
              Izvor: {payload.source}
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

interface MetricCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}

function MetricCard({ icon, label, value, sub }: MetricCardProps) {
  return (
    <div className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 p-4">
      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        {icon}
        <span>{label}</span>
      </div>
      <div className="mt-2 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white">
        {value}
      </div>
      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">{sub}</div>
    </div>
  );
}
