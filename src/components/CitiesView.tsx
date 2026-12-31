import { useMemo, useState } from 'react';
import { AlertTriangle, Search, Star, Wind } from 'lucide-react';
import type { CityWeather } from '../../shared/weather.ts';
import {
  capitalizeFirst,
  getDisplayCondition,
  getDisplayTemp,
  getHighestSeverity,
  getSeverityStyles,
} from '../lib/weatherHelpers.ts';
import { WeatherIcon, getConditionKindFromText } from './WeatherIcon.tsx';

interface CitiesViewProps {
  cities: CityWeather[];
  selectedCityId: string;
  favoriteIds: string[];
  onSelectCity: (cityId: string) => void;
  onToggleFavorite: (cityId: string) => void;
}

type CityFilter = 'all' | 'favorites' | 'forecast' | 'live' | 'warnings';
type CitySort = 'name' | 'tempDesc' | 'tempAsc' | 'windDesc';

export function CitiesView({
  cities,
  selectedCityId,
  favoriteIds,
  onSelectCity,
  onToggleFavorite,
}: CitiesViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<CityFilter>('all');
  const [sort, setSort] = useState<CitySort>('name');

  const filteredCities = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = cities.filter((c) => {
      if (q && !c.name.toLowerCase().includes(q) && !c.region.toLowerCase().includes(q)) {
        return false;
      }
      if (filter === 'favorites') return favoriteIds.includes(c.id);
      if (filter === 'forecast') return c.hasForecast;
      if (filter === 'live') return c.hasLive;
      if (filter === 'warnings') return c.activeWarnings.length > 0;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sort === 'name') {
        const aFav = favoriteIds.includes(a.id) ? 1 : 0;
        const bFav = favoriteIds.includes(b.id) ? 1 : 0;
        if (filter === 'all' && aFav !== bFav) return bFav - aFav;
        return a.name.localeCompare(b.name, 'bs');
      }
      if (sort === 'tempDesc') {
        return (getDisplayTemp(b) ?? -999) - (getDisplayTemp(a) ?? -999);
      }
      if (sort === 'tempAsc') {
        return (getDisplayTemp(a) ?? 999) - (getDisplayTemp(b) ?? 999);
      }
      return (b.current?.windKmh ?? -1) - (a.current?.windKmh ?? -1);
    });
  }, [cities, favoriteIds, filter, query, sort]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Svi gradovi BiH
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          {cities.length} gradova i meteoroloških stanica sa FHMZ BiH
        </p>
      </div>

      {/* Search & Sort Row */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pretraži grad ili regiju..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as CitySort)}
          aria-label="Sortiranje gradova"
          className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          <option value="name">Sortiraj: A–Ž</option>
          <option value="tempDesc">Najtopliji prvo</option>
          <option value="tempAsc">Najhladniji prvo</option>
          <option value="windDesc">Najjači vjetar</option>
        </select>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            ['all', 'Svi'],
            ['favorites', `Omiljeni (${favoriteIds.length})`],
            ['forecast', 'Prognoza 3 dana'],
            ['live', 'Mjerenja uživo'],
            ['warnings', 'Sa upozorenjem'],
          ] as Array<[CityFilter, string]>
        ).map(([id, label]) => {
          const active = filter === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors border ${
                active
                  ? 'bg-sky-600 border-sky-600 text-white'
                  : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Cities Responsive Grid */}
      {filteredCities.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Nema rezultata za odabrani filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {filteredCities.map((city) => {
            const temp = getDisplayTemp(city);
            const cond = getDisplayCondition(city);
            const kind = city.current?.condition
              ? getConditionKindFromText(city.current.condition)
              : city.forecast[0]?.pm?.kind || city.forecast[0]?.am?.kind || 'cloudy';
            const isFav = favoriteIds.includes(city.id);
            const isSelected = city.id === selectedCityId;
            const sev = getHighestSeverity(city);
            const sevStyle = sev ? getSeverityStyles(sev) : null;
            const today = city.forecast[0];

            return (
              <article
                key={city.id}
                className={`rounded-2xl border p-4 transition-colors flex flex-col justify-between ${
                  isSelected
                    ? 'bg-sky-500/8 dark:bg-sky-500/12 border-sky-500/40'
                    : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-800/90 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectCity(city.id)}
                    className="flex-1 text-left min-w-0 min-h-[44px]"
                  >
                    <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
                      {city.name}
                    </h2>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {city.region} ·{' '}
                      {city.hasForecast && city.hasLive
                        ? 'Uživo + 3 dana'
                        : city.hasForecast
                          ? '3 dana'
                          : 'Uživo'}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(city.id)}
                    className="min-h-[44px] min-w-[44px] -mt-1.5 -mr-1.5 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                    aria-label={isFav ? `Ukloni ${city.name} iz omiljenih` : `Dodaj ${city.name} u omiljene`}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        isFav ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                      }`}
                    />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectCity(city.id)}
                  className="mt-3 w-full text-left flex items-end justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <WeatherIcon kind={kind} size={36} className="shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                        {capitalizeFirst(cond)}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {today && (
                          <span>
                            {today.minTempC ?? '—'}° / {today.maxTempC ?? '—'}°
                          </span>
                        )}
                        {city.current?.windKmh !== null && city.current?.windKmh !== undefined && (
                          <span className="inline-flex items-center gap-1">
                            <Wind className="w-3 h-3" />
                            {city.current.windKmh} km/h
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <span className="font-mono tabular-nums text-3xl font-semibold text-slate-900 dark:text-white shrink-0">
                    {temp !== null ? `${temp}°` : '—'}
                  </span>
                </button>

                {sev && sevStyle && (
                  <div
                    className={`mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 text-xs font-medium flex items-center gap-1.5 ${sevStyle.text}`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {city.activeWarnings.length === 1
                        ? city.activeWarnings[0].severityLabel
                        : `${city.activeWarnings.length} upozorenja u regiji`}
                    </span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
