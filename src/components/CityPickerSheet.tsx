import { useMemo, useState } from 'react';
import { AlertTriangle, Loader2, LocateFixed, MapPin, Search, Star, X } from 'lucide-react';
import type { CityWeather } from '../../shared/weather.ts';
import {
  getDisplayTemp,
  getHighestSeverity,
  getSeverityStyles,
} from '../lib/weatherHelpers.ts';

interface CityPickerSheetProps {
  open: boolean;
  onClose: () => void;
  cities: CityWeather[];
  selectedCityId: string;
  favoriteIds: string[];
  locating: boolean;
  onSelectCity: (cityId: string) => void;
  onToggleFavorite: (cityId: string) => void;
  onUseLocation: () => void;
}

export function CityPickerSheet({
  open,
  onClose,
  cities,
  selectedCityId,
  favoriteIds,
  locating,
  onSelectCity,
  onToggleFavorite,
  onUseLocation,
}: CityPickerSheetProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? cities.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.region.toLowerCase().includes(q)
        )
      : cities;

    return [...list].sort((a, b) => {
      const aFav = favoriteIds.includes(a.id) ? 1 : 0;
      const bFav = favoriteIds.includes(b.id) ? 1 : 0;
      if (aFav !== bFav) return bFav - aFav;
      if (a.hasForecast !== b.hasForecast) return a.hasForecast ? -1 : 1;
      return a.name.localeCompare(b.name, 'bs');
    });
  }, [cities, favoriteIds, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="city-picker-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[86vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#11192b] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-3 px-5 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <h2
              id="city-picker-title"
              className="text-lg font-semibold text-slate-900 dark:text-white"
            >
              Odaberite grad
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Zatvori izbor grada"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative mt-3">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pretraži grad ili regiju..."
              autoFocus
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-slate-100 dark:bg-slate-800/90 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              onUseLocation();
              onClose();
            }}
            disabled={locating}
            className="mt-2.5 w-full min-h-[44px] px-3.5 rounded-xl bg-sky-500/10 hover:bg-sky-500/15 dark:bg-sky-500/15 dark:hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {locating ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <LocateFixed className="w-4 h-4 shrink-0" />
            )}
            <span>{locating ? 'Tražim vašu lokaciju...' : 'Koristi moju trenutnu lokaciju'}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80 pb-safe">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Nema pronađenih gradova za „{query}“.
            </div>
          ) : (
            filtered.map((city) => {
              const isSelected = city.id === selectedCityId;
              const isFav = favoriteIds.includes(city.id);
              const temp = getDisplayTemp(city);
              const sev = getHighestSeverity(city);
              const sevStyle = sev ? getSeverityStyles(sev) : null;

              return (
                <div
                  key={city.id}
                  className={`flex items-center justify-between gap-2 px-4 py-2 transition-colors ${
                    isSelected
                      ? 'bg-sky-500/10 dark:bg-sky-500/15'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCity(city.id);
                      onClose();
                    }}
                    className="flex-1 min-h-[48px] flex items-center justify-between gap-3 text-left py-1"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {city.name}
                        </span>
                        {isSelected && (
                          <MapPin className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
                        <span>Regija {city.region}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {city.hasForecast && city.hasLive
                            ? 'Uživo + 3 dana'
                            : city.hasForecast
                              ? 'Prognoza 3 dana'
                              : 'Mjerenje uživo'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {sev && sevStyle && (
                        <AlertTriangle className={`w-4 h-4 ${sevStyle.icon}`} aria-label="Aktivno upozorenje" />
                      )}
                      <span className="font-mono tabular-nums text-base font-semibold text-slate-900 dark:text-white min-w-[3ch] text-right">
                        {temp !== null ? `${temp}°` : '—'}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(city.id)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors shrink-0"
                    aria-label={isFav ? `Ukloni ${city.name} iz omiljenih` : `Dodaj ${city.name} u omiljene`}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        isFav ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                      }`}
                    />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
