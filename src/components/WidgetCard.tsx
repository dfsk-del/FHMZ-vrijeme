import { AlertTriangle, Droplets, Leaf, Wind } from 'lucide-react';
import type { AirQualityData, CityWeather } from '../../shared/weather.ts';
import {
  capitalizeFirst,
  getDisplayCondition,
  getDisplayTemp,
  getHighestSeverity,
} from '../lib/weatherHelpers.ts';
import {
  WeatherIcon,
  getConditionKindFromText,
  getHeroGradientClass,
} from './WeatherIcon.tsx';

export type WidgetSize = 'small' | 'wide' | 'large';
export type WidgetStyle = 'sky' | 'oled' | 'glass';

export interface WidgetOptions {
  size: WidgetSize;
  style: WidgetStyle;
  showAqi: boolean;
  showForecast: boolean;
  showMetrics: boolean;
  showWarnings: boolean;
}

interface WidgetCardProps {
  city: CityWeather;
  aqi: AirQualityData | null;
  options: WidgetOptions;
}

export function WidgetCard({ city, aqi, options }: WidgetCardProps) {
  const temp = getDisplayTemp(city);
  const condition = capitalizeFirst(getDisplayCondition(city));
  const kind = city.current?.condition
    ? getConditionKindFromText(city.current.condition)
    : city.forecast[0]?.pm?.kind || city.forecast[0]?.am?.kind || 'cloudy';
  const today = city.forecast[0];
  const topSeverity = getHighestSeverity(city);

  const surfaceClass =
    options.style === 'oled'
      ? 'bg-[#090d16] text-white border border-white/12'
      : options.style === 'glass'
        ? 'bg-white/82 text-slate-900 backdrop-blur-xl border border-white/70 shadow-xl'
        : `bg-gradient-to-br ${getHeroGradientClass(kind)} text-white border border-white/15 shadow-xl`;

  const mutedText =
    options.style === 'glass' ? 'text-slate-600' : 'text-white/75';
  const subtleSurface =
    options.style === 'glass'
      ? 'bg-slate-900/6 border-slate-900/10'
      : 'bg-white/10 border-white/15';
  const dividerClass =
    options.style === 'glass' ? 'border-slate-900/10' : 'border-white/15';

  const warningTextClass =
    topSeverity === 'red'
      ? options.style === 'glass'
        ? 'text-red-700 bg-red-500/12 border-red-500/25'
        : 'text-red-100 bg-red-500/30 border-red-300/35'
      : topSeverity === 'orange'
        ? options.style === 'glass'
          ? 'text-orange-700 bg-orange-500/12 border-orange-500/25'
          : 'text-orange-100 bg-orange-500/30 border-orange-300/35'
        : options.style === 'glass'
          ? 'text-amber-800 bg-amber-500/15 border-amber-500/30'
          : 'text-amber-100 bg-amber-400/25 border-amber-200/35';

  const widthClass =
    options.size === 'small'
      ? 'w-[200px] sm:w-[216px]'
      : 'w-full max-w-[360px]';

  // SMALL 2x2 Widget
  if (options.size === 'small') {
    return (
      <div
        className={`${widthClass} aspect-square rounded-[28px] p-4 flex flex-col justify-between select-none ${surfaceClass}`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight truncate">{city.name}</div>
            <div className={`text-[11px] truncate ${mutedText}`}>{city.region}</div>
          </div>
          <WeatherIcon kind={kind} size={34} className="shrink-0 -mt-0.5 -mr-1" />
        </div>

        <div>
          <div className="font-mono tabular-nums text-5xl font-semibold tracking-tight leading-none">
            {temp !== null ? `${temp}°` : '—'}
          </div>
          <div className={`mt-1.5 text-xs font-medium truncate ${mutedText}`}>{condition}</div>
          <div className={`mt-1 flex items-center gap-1.5 text-[11px] font-mono tabular-nums ${mutedText}`}>
            {today && (
              <span>
                {today.minTempC ?? '—'}° / {today.maxTempC ?? '—'}°
              </span>
            )}
            {options.showAqi && aqi?.europeanAqi !== null && aqi?.europeanAqi !== undefined && (
              <>
                <span aria-hidden="true">·</span>
                <span>Zrak {aqi.europeanAqi}</span>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // WIDE 4x2 & LARGE 4x3 Widgets
  return (
    <div
      className={`${widthClass} rounded-[28px] p-5 flex flex-col gap-3.5 select-none ${surfaceClass}`}
    >
      {/* Top Row */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold tracking-tight truncate">{city.name}</span>
          </div>
          <div className={`text-xs truncate ${mutedText}`}>{condition}</div>
          {today && (
            <div className={`mt-1 text-xs font-mono tabular-nums ${mutedText}`}>
              Min {today.minTempC ?? '—'}° · Max {today.maxTempC ?? '—'}°
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <WeatherIcon kind={kind} size={52} />
          <div className="font-mono tabular-nums text-5xl font-semibold tracking-tight leading-none">
            {temp !== null ? `${temp}°` : '—'}
          </div>
        </div>
      </div>

      {/* Optional Warning Strip */}
      {options.showWarnings && city.activeWarnings.length > 0 && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium ${warningTextClass}`}
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {city.activeWarnings[0].severityLabel}: {city.activeWarnings[0].summary}
          </span>
        </div>
      )}

      {/* Optional Metrics + Air Quality Row */}
      {(options.showMetrics || options.showAqi) && (
        <div className="flex flex-wrap items-center gap-2">
          {options.showMetrics && city.current?.windKmh !== null && city.current?.windKmh !== undefined && (
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-mono tabular-nums ${subtleSurface}`}
            >
              <Wind className="w-3.5 h-3.5 opacity-80 shrink-0" />
              <span>{city.current.windKmh} km/h</span>
            </div>
          )}
          {options.showMetrics && city.current?.humidity !== null && city.current?.humidity !== undefined && (
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-mono tabular-nums ${subtleSurface}`}
            >
              <Droplets className="w-3.5 h-3.5 opacity-80 shrink-0" />
              <span>{city.current.humidity}%</span>
            </div>
          )}
          {options.showAqi && aqi && aqi.europeanAqi !== null && (
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-medium ${subtleSurface}`}
            >
              <Leaf className="w-3.5 h-3.5 opacity-85 shrink-0" />
              <span className="font-mono tabular-nums">{aqi.europeanAqi}</span>
              <span className="truncate">{aqi.levelLabel}</span>
            </div>
          )}
        </div>
      )}

      {/* Optional 3-Day Forecast Strip (Large 4x3) */}
      {(options.size === 'large' || options.showForecast) && city.forecast.length > 0 && (
        <div className={`pt-3 border-t grid grid-cols-3 gap-2 ${dividerClass}`}>
          {city.forecast.slice(1, 4).map((d) => {
            const dKind = d.pm?.kind || d.am?.kind || 'cloudy';
            return (
              <div
                key={d.date}
                className={`rounded-2xl border px-2.5 py-2 flex flex-col items-center text-center ${subtleSurface}`}
              >
                <span className={`text-[11px] font-semibold ${mutedText}`}>{d.shortDay}</span>
                <WeatherIcon kind={dKind} size={28} className="my-1" />
                <span className="text-xs font-mono tabular-nums font-semibold">
                  {d.maxTempC ?? '—'}°{' '}
                  <span className={`font-normal ${mutedText}`}>{d.minTempC ?? '—'}°</span>
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Subtle footer mark */}
      <div className={`flex items-center justify-between text-[10px] ${mutedText}`}>
        <span>BiH vrijeme</span>
        <span className="font-mono tabular-nums">
          {city.current?.hour ? `FHMZ · ${city.current.hour.replace(':00', 'h')}` : 'FHMZ BiH'}
        </span>
      </div>
    </div>
  );
}
