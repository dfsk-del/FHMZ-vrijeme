import { useMemo } from 'react';
import { CalendarDays, Sunrise, Sunset } from 'lucide-react';
import type { CityWeather, WeatherPayload } from '../../shared/weather.ts';
import { capitalizeFirst } from '../lib/weatherHelpers.ts';
import { WeatherIcon } from './WeatherIcon.tsx';

interface ForecastViewProps {
  city: CityWeather;
  payload: WeatherPayload;
  selectedDayIndex: number;
  onSelectDayIndex: (idx: number) => void;
  onSelectCity: (cityId: string) => void;
}

export function ForecastView({
  city,
  payload,
  selectedDayIndex,
  onSelectDayIndex,
  onSelectCity,
}: ForecastViewProps) {
  const forecastCities = useMemo(
    () => payload.cities.filter((c) => c.hasForecast),
    [payload.cities]
  );

  // Reference day tabs from the selected city, or fallback to first forecast city
  const referenceDays = city.hasForecast ? city.forecast : forecastCities[0]?.forecast || [];
  const safeIdx = Math.min(selectedDayIndex, Math.max(referenceDays.length - 1, 0));
  const activeDay = referenceDays[safeIdx];

  // Global min/max for relative temperature bar scaling on the chosen day
  const { globalMin, globalMax } = useMemo(() => {
    const temps: number[] = [];
    for (const c of forecastCities) {
      const d = c.forecast[safeIdx];
      if (!d) continue;
      if (d.minTempC !== null) temps.push(d.minTempC);
      if (d.maxTempC !== null) temps.push(d.maxTempC);
    }
    if (temps.length === 0) return { globalMin: -5, globalMax: 20 };
    return {
      globalMin: Math.min(...temps),
      globalMax: Math.max(...temps),
    };
  }, [forecastCities, safeIdx]);

  const span = Math.max(globalMax - globalMin, 1);

  // Matching official synoptic text for the selected day (index 0 -> todaySynopsis, index 1.. -> synopticDays[idx-1])
  const daySynopsisText =
    safeIdx === 0
      ? payload.todaySynopsis
      : payload.synopticDays[safeIdx - 1]?.text || null;

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Header + Day Selector Tabs */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Trodnevna prognoza
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {city.hasForecast ? city.name : 'Svi gradovi BiH'} · prijepodne (AM) i poslijepodne (PM)
            </p>
          </div>
          {activeDay?.date && (
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5" />
              <span>{activeDay.date}</span>
            </div>
          )}
        </div>

        {/* Interactive day selector segmented bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90">
          {referenceDays.map((day, idx) => {
            const active = idx === safeIdx;
            return (
              <button
                key={day.date || idx}
                type="button"
                onClick={() => onSelectDayIndex(idx)}
                className={`min-h-[52px] px-3 py-2 rounded-xl text-left sm:text-center transition-colors ${
                  active
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <div className="text-xs sm:text-sm font-semibold truncate">
                  {day.dayLabel.includes('·') ? day.dayLabel.split('·')[1].trim() : day.dayLabel}
                </div>
                <div
                  className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                    active ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {day.date.replace(/\d{4}\.$/, '')}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected City AM / PM Detail Cards */}
      {city.hasForecast && activeDay ? (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <HalfDayCard
            title="Prijepodne"
            subLabel="Jutarnja / minimalna"
            icon={<Sunrise className="w-4 h-4 text-amber-500" />}
            data={activeDay.am}
            tempLabel="Min"
          />
          <HalfDayCard
            title="Poslijepodne"
            subLabel="Dnevna / maksimalna"
            icon={<Sunset className="w-4 h-4 text-orange-500" />}
            data={activeDay.pm}
            tempLabel="Max"
          />
        </section>
      ) : (
        <section className="rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 p-5 text-sm text-slate-600 dark:text-slate-300">
          Odabrana stanica <strong>{city.name}</strong> ima samo trenutna mjerenja. Ispod je pregled trodnevne prognoze za svih {forecastCities.length} prognostičkih gradova BiH.
        </section>
      )}

      {/* Official Synoptic Text for Chosen Day */}
      {daySynopsisText && (
        <section className="rounded-3xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Službeni opis · {activeDay?.dayLabel || 'BiH'}
          </h2>
          <p className="mt-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {daySynopsisText}
          </p>
        </section>
      )}

      {/* All 25 Forecast Cities Comparison for Chosen Day */}
      <section className="rounded-3xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Svi gradovi za {activeDay?.date || 'odabrani dan'}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {forecastCities.length} gradova
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
          {forecastCities.map((c) => {
            const d = c.forecast[safeIdx];
            if (!d) return null;
            const isSelected = c.id === city.id;
            const leftPct = d.minTempC !== null ? ((d.minTempC - globalMin) / span) * 100 : 0;
            const rightPct = d.maxTempC !== null ? ((d.maxTempC - globalMin) / span) * 100 : 100;
            const widthPct = Math.max(rightPct - leftPct, 8);
            const iconKind = d.pm?.kind || d.am?.kind || 'cloudy';
            const condText = d.pm?.condition || d.am?.condition || '';

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectCity(c.id)}
                className={`w-full min-h-[58px] px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-left transition-colors ${
                  isSelected
                    ? 'bg-sky-500/8 dark:bg-sky-500/12'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <WeatherIcon kind={iconKind} size={30} className="shrink-0" />
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-semibold truncate ${
                        isSelected
                          ? 'text-sky-700 dark:text-sky-300'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {c.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {capitalizeFirst(condText)}
                    </div>
                  </div>
                </div>

                {/* Temp range bar (hidden on very tiny widths, visible >= sm) */}
                <div className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums text-xs sm:text-sm">
                  <span className="text-slate-500 dark:text-slate-400 w-8 text-right">
                    {d.minTempC ?? '—'}°
                  </span>
                  <div className="hidden sm:block relative w-24 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-sky-400 via-amber-400 to-orange-500"
                      style={{
                        left: `${Math.max(0, Math.min(leftPct, 92))}%`,
                        width: `${Math.min(widthPct, 100 - Math.max(0, Math.min(leftPct, 92)))}%`,
                      }}
                    />
                  </div>
                  <span className="font-semibold text-slate-900 dark:text-white w-8 text-right">
                    {d.maxTempC ?? '—'}°
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

interface HalfDayCardProps {
  title: string;
  subLabel: string;
  icon: React.ReactNode;
  data: CityWeather['forecast'][number]['am'];
  tempLabel: string;
}

function HalfDayCard({ title, subLabel, icon, data, tempLabel }: HalfDayCardProps) {
  return (
    <div className="rounded-3xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 p-5 sm:p-6 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          {icon}
          <span>{title}</span>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subLabel}</div>
        <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200 leading-snug">
          {data ? capitalizeFirst(data.condition) : 'Nema podataka'}
        </p>
        <div className="mt-2 font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
          {tempLabel} temperatura:{' '}
          <span className="text-slate-900 dark:text-white font-semibold text-base ml-1">
            {data?.tempC !== null && data?.tempC !== undefined ? `${data.tempC}°C` : '—'}
          </span>
        </div>
      </div>

      {data && (
        <div className="shrink-0">
          <WeatherIcon kind={data.kind} size={64} />
        </div>
      )}
    </div>
  );
}
