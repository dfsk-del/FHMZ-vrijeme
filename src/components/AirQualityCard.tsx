import { useEffect, useState } from 'react';
import { ExternalLink, Leaf, ShieldAlert, Wind } from 'lucide-react';
import type { AirQualityData, AirQualityLevel, CityWeather } from '../../shared/weather.ts';
import { apiUrl } from '../lib/api.ts';

interface AirQualityCardProps {
  city: CityWeather;
}

function getLevelStyles(level: AirQualityLevel): {
  text: string;
  surface: string;
  border: string;
  marker: string;
} {
  switch (level) {
    case 'good':
      return {
        text: 'text-emerald-700 dark:text-emerald-300',
        surface: 'bg-emerald-500/10 dark:bg-emerald-500/15',
        border: 'border-emerald-500/30',
        marker: 'bg-emerald-500',
      };
    case 'fair':
      return {
        text: 'text-teal-700 dark:text-teal-300',
        surface: 'bg-teal-500/10 dark:bg-teal-500/15',
        border: 'border-teal-500/30',
        marker: 'bg-teal-500',
      };
    case 'moderate':
      return {
        text: 'text-amber-800 dark:text-amber-300',
        surface: 'bg-amber-500/12 dark:bg-amber-400/15',
        border: 'border-amber-500/30',
        marker: 'bg-amber-500',
      };
    case 'poor':
      return {
        text: 'text-orange-700 dark:text-orange-300',
        surface: 'bg-orange-500/10 dark:bg-orange-500/15',
        border: 'border-orange-500/30',
        marker: 'bg-orange-500',
      };
    case 'very_poor':
      return {
        text: 'text-red-700 dark:text-red-300',
        surface: 'bg-red-500/10 dark:bg-red-500/15',
        border: 'border-red-500/30',
        marker: 'bg-red-500',
      };
    case 'extremely_poor':
      return {
        text: 'text-rose-800 dark:text-rose-300',
        surface: 'bg-rose-600/12 dark:bg-rose-500/18',
        border: 'border-rose-500/35',
        marker: 'bg-rose-600',
      };
  }
}

function formatMeasureTime(raw: string): string {
  const m = raw.match(/T(\d{2}:\d{2})/);
  return m ? `u ${m[1]} h` : '';
}

export function AirQualityCard({ city }: AirQualityCardProps) {
  const [data, setData] = useState<AirQualityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const cacheKey = `bih-vrijeme-aqi-${city.id}`;
    try {
      const raw = window.localStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw) as AirQualityData;
        if (parsed && parsed.cityId === city.id) {
          setData(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }

    fetch(
      apiUrl(`/api/air-quality?city=${encodeURIComponent(city.id)}&name=${encodeURIComponent(city.name)}`)
    )
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.error || 'Kvalitet zraka trenutno nije dostupan.');
        }
        return (await res.json()) as AirQualityData;
      })
      .then((json) => {
        if (cancelled) return;
        setData(json);
        try {
          window.localStorage.setItem(cacheKey, JSON.stringify(json));
        } catch {
          // ignore
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Greška pri učitavanju kvaliteta zraka.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [city.id, city.name]);

  if (loading && !data) {
    return (
      <section className="rounded-3xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 p-5 sm:p-6 animate-pulse">
        <div className="h-5 w-44 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="mt-4 h-12 w-full rounded-xl bg-slate-200 dark:bg-slate-800/70" />
        <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-slate-200 dark:bg-slate-800/60" />
          ))}
        </div>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="rounded-3xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 p-5 sm:p-6">
        <div className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
          <Wind className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          <h2>Kvalitet zraka · {city.name}</h2>
        </div>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {error || 'Podaci o kvalitetu zraka trenutno nisu dostupni.'}
        </p>
      </section>
    );
  }

  const styles = getLevelStyles(data.level);
  const aqiValue = data.europeanAqi ?? 0;
  const markerPct = Math.max(2, Math.min((aqiValue / 120) * 100, 98));
  const isElevated = data.level === 'poor' || data.level === 'very_poor' || data.level === 'extremely_poor';

  const pollutants: Array<{ label: string; value: number | null; unit: string }> = [
    { label: 'PM2.5', value: data.pm25, unit: 'µg/m³' },
    { label: 'PM10', value: data.pm10, unit: 'µg/m³' },
    { label: 'NO₂', value: data.no2, unit: 'µg/m³' },
    { label: 'O₃', value: data.o3, unit: 'µg/m³' },
    { label: 'SO₂', value: data.so2, unit: 'µg/m³' },
    { label: 'CO', value: data.co, unit: 'µg/m³' },
  ];

  return (
    <section className="rounded-3xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 p-5 sm:p-6">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Kvalitet zraka · {city.name}
          </h2>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>Evropski indeks (EAQI)</span>
            {formatMeasureTime(data.time) && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{formatMeasureTime(data.time)}</span>
              </>
            )}
          </div>
        </div>

        <div
          className={`inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-xl border ${styles.surface} ${styles.border} ${styles.text}`}
        >
          {isElevated ? (
            <ShieldAlert className="w-4 h-4 shrink-0" />
          ) : (
            <Leaf className="w-4 h-4 shrink-0" />
          )}
          <span className="font-mono tabular-nums text-sm font-bold">
            {data.europeanAqi ?? '—'}
          </span>
          <span aria-hidden="true" className="opacity-60">·</span>
          <span className="text-xs font-semibold whitespace-nowrap">{data.levelLabel}</span>
        </div>
      </div>

      {/* EAQI Gradient Bar */}
      <div className="mt-4">
        <div className="relative h-2.5 rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 via-60% to-rose-600">
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white dark:bg-[#0b1220] border-2 border-slate-900 dark:border-white shadow-sm transition-transform"
            style={{ left: `${markerPct}%` }}
            aria-hidden="true"
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
          <span>0 Dobar</span>
          <span>40 Umjeren</span>
          <span>80 Loš</span>
          <span>120+ Vrlo loš</span>
        </div>
      </div>

      {/* Health Advice */}
      <p className="mt-3.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        {data.advice}
      </p>

      {/* Pollutants Grid */}
      <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 gap-2.5">
        {pollutants.map((p) => (
          <div
            key={p.label}
            className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 px-3 py-2.5"
          >
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {p.label}
            </div>
            <div className="mt-1 font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white">
              {p.value !== null ? p.value : '—'}
            </div>
            <div className="text-[10px] text-slate-400 dark:text-slate-500">{p.unit}</div>
          </div>
        ))}
      </div>

      {/* Source & FBiH official link */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>Izvor: {data.source}</span>
        <a
          href="https://zrak.fhmzbih.gov.ba/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-medium hover:underline"
        >
          <span>Zvanične stanice FHMZ BiH</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </section>
  );
}
