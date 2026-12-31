import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  ChevronDown,
  CloudSun,
  LayoutGrid,
  Loader2,
  LocateFixed,
  MapPin,
  Moon,
  RefreshCw,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import type { AirQualityData, WeatherPayload } from '../shared/weather.ts';
import { useGeolocation } from './hooks/useGeolocation.ts';
import { useOnlineStatus } from './hooks/useOnlineStatus.ts';
import { useTheme } from './hooks/useTheme.ts';
import { findNearestCity } from './lib/cityCoordinates.ts';
import { TodayView } from './components/TodayView.tsx';
import { ForecastView } from './components/ForecastView.tsx';
import { WarningsView } from './components/WarningsView.tsx';
import { CitiesView } from './components/CitiesView.tsx';
import { WidgetView } from './components/WidgetView.tsx';
import { WidgetCard, type WidgetOptions, type WidgetSize, type WidgetStyle } from './components/WidgetCard.tsx';
import { CityPickerSheet } from './components/CityPickerSheet.tsx';
import { PWAInstallButton } from './components/PWAInstallBanner.tsx';
import { apiUrl, fetchJsonStrict } from './lib/api.ts';
import {
  fetchOpenMeteoAirQualityFallback,
  fetchOpenMeteoWeatherFallback,
} from './lib/openMeteoFallback.ts';
import { formatFetchedTime } from './lib/weatherHelpers.ts';

type TabId = 'today' | 'forecast' | 'warnings' | 'cities' | 'widget';

const STORAGE_CITY_KEY = 'bih-vrijeme-selected-city';
const STORAGE_FAVS_KEY = 'bih-vrijeme-favorites';
const STORAGE_CACHE_KEY = 'bih-vrijeme-payload-cache';

const DEFAULT_FAVORITES = ['sarajevo', 'mostar', 'tuzla', 'banja-luka', 'bihac'];

function readStoredString(key: string, fallback: string): string {
  try {
    return window.localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

function readStoredFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_FAVS_KEY);
    if (!raw) return DEFAULT_FAVORITES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : DEFAULT_FAVORITES;
  } catch {
    return DEFAULT_FAVORITES;
  }
}

function readStoredPayload(): WeatherPayload | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WeatherPayload;
    if (parsed && Array.isArray(parsed.cities) && parsed.cities.length > 0) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const isOnline = useOnlineStatus();
  const {
    permission: locationPermission,
    locating,
    locationError,
    promptDismissed,
    dismissPrompt,
    requestLocation,
    clearLocationError,
  } = useGeolocation();

  const [payload, setPayload] = useState<WeatherPayload | null>(() => readStoredPayload());
  const [loading, setLoading] = useState<boolean>(() => readStoredPayload() === null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('tab');
    if (t === 'forecast' || t === 'warnings' || t === 'cities' || t === 'widget') return t;
    return 'today';
  });
  const [standaloneWidget, setStandaloneWidget] = useState<{
    enabled: boolean;
    cityId: string;
    options: WidgetOptions;
  }>(() => {
    const params = new URLSearchParams(window.location.search);
    const rawSize = params.get('size');
    const rawStyle = params.get('style');
    const size: WidgetSize =
      rawSize === 'small' || rawSize === 'wide' || rawSize === 'large' ? rawSize : 'wide';
    const style: WidgetStyle =
      rawStyle === 'sky' || rawStyle === 'oled' || rawStyle === 'glass' ? rawStyle : 'sky';
    return {
      enabled: params.get('view') === 'widget',
      cityId: params.get('city') || readStoredString(STORAGE_CITY_KEY, 'mostar'),
      options: {
        size,
        style,
        showAqi: params.get('aqi') !== '0',
        showForecast: params.get('forecast') === '1',
        showMetrics: params.get('metrics') !== '0',
        showWarnings: params.get('warnings') !== '0',
      },
    };
  });
  const [standaloneAqi, setStandaloneAqi] = useState<AirQualityData | null>(null);
  const [forecastDayIndex, setForecastDayIndex] = useState(0);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);

  const [selectedCityId, setSelectedCityId] = useState<string>(() =>
    readStoredString(STORAGE_CITY_KEY, 'mostar')
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => readStoredFavorites());

  const fetchWeather = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshing(true);
    }
    setError(null);

    try {
      const url = apiUrl(forceRefresh ? '/api/weather?refresh=1' : '/api/weather');
      const data = await fetchJsonStrict<WeatherPayload>(url);
      setPayload(data);
      try {
        window.localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(data));
      } catch {
        // Ignore storage quota errors
      }
    } catch {
      try {
        const fallbackData = await fetchOpenMeteoWeatherFallback();
        setPayload(fallbackData);
        try {
          window.localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(fallbackData));
        } catch {
          // Ignore storage quota errors
        }
      } catch {
        setError(
          'Server za zvaničnu FHMZ prognozu trenutno nije dostupan (primljen je neispravan odgovor umjesto JSON podataka).'
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchWeather(false);
  }, [fetchWeather]);

  const handleSelectCity = useCallback((cityId: string) => {
    setSelectedCityId(cityId);
    try {
      window.localStorage.setItem(STORAGE_CITY_KEY, cityId);
    } catch {
      // ignore
    }
  }, []);

  const handleToggleFavorite = useCallback((cityId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(cityId)
        ? prev.filter((id) => id !== cityId)
        : [...prev, cityId];
      try {
        window.localStorage.setItem(STORAGE_FAVS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const selectedCity = useMemo(() => {
    if (!payload || payload.cities.length === 0) return null;
    return (
      payload.cities.find((c) => c.id === selectedCityId) ||
      payload.cities.find((c) => c.id === 'mostar') ||
      payload.cities.find((c) => c.id === 'sarajevo') ||
      payload.cities[0]
    );
  }, [payload, selectedCityId]);

  const handleSelectRegionCity = useCallback(
    (region: string) => {
      if (!payload) return;
      const match =
        payload.cities.find((c) => c.name.toLowerCase() === region.toLowerCase()) ||
        payload.cities.find((c) => c.region.toLowerCase() === region.toLowerCase());
      if (match) {
        handleSelectCity(match.id);
        setActiveTab('today');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [handleSelectCity, payload]
  );

  const handleLocateNearestCity = useCallback(async () => {
    setLocationNotice(null);
    const coords = await requestLocation();
    if (!coords || !payload) return;

    const match = findNearestCity(coords, payload.cities);
    if (match) {
      handleSelectCity(match.city.id);
      setActiveTab('today');
      const dist = Math.round(match.distanceKm);
      setLocationNotice(
        dist <= 2
          ? `Odabrana vaša lokacija: ${match.city.name}`
          : `Pronađen najbliži grad: ${match.city.name} (${dist} km)`
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [handleSelectCity, payload, requestLocation]);

  useEffect(() => {
    if (!locationNotice) return;
    const timer = window.setTimeout(() => setLocationNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [locationNotice]);

  const showLocationPrompt =
    payload !== null &&
    !promptDismissed &&
    !standaloneWidget.enabled &&
    (locationPermission === 'prompt' || locationPermission === 'unknown');

  useEffect(() => {
    if (!standaloneWidget.enabled) return;
    let cancelled = false;
    fetchJsonStrict<AirQualityData>(
      apiUrl(`/api/air-quality?city=${encodeURIComponent(standaloneWidget.cityId)}`)
    )
      .catch(() => fetchOpenMeteoAirQualityFallback(standaloneWidget.cityId))
      .then((json) => {
        if (!cancelled) setStandaloneAqi(json);
      })
      .catch(() => {
        if (!cancelled) setStandaloneAqi(null);
      });
    return () => {
      cancelled = true;
    };
  }, [standaloneWidget.cityId, standaloneWidget.enabled]);

  const handleOpenStandaloneWidget = useCallback((cityId: string, options: WidgetOptions) => {
    setStandaloneWidget({ enabled: true, cityId, options });
    const url = `/?view=widget&city=${encodeURIComponent(cityId)}&size=${options.size}&style=${options.style}&aqi=${options.showAqi ? '1' : '0'}&forecast=${options.showForecast ? '1' : '0'}&metrics=${options.showMetrics ? '1' : '0'}&warnings=${options.showWarnings ? '1' : '0'}`;
    window.history.replaceState({}, '', url);
  }, []);

  const handleExitStandaloneWidget = useCallback(() => {
    setStandaloneWidget((prev) => ({ ...prev, enabled: false }));
    window.history.replaceState({}, '', '/');
  }, []);

  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'today', label: 'Danas', icon: <CloudSun className="w-5 h-5" /> },
    { id: 'forecast', label: '3 Dana', icon: <CalendarDays className="w-5 h-5" /> },
    {
      id: 'warnings',
      label: 'Alarmi',
      icon: <AlertTriangle className="w-5 h-5" />,
      badge: payload?.warnings.length || 0,
    },
    { id: 'cities', label: 'Gradovi', icon: <MapPin className="w-5 h-5" /> },
    { id: 'widget', label: 'Widget', icon: <LayoutGrid className="w-5 h-5" /> },
  ];

  if (standaloneWidget.enabled) {
    const widgetCity =
      payload?.cities.find((c) => c.id === standaloneWidget.cityId) || selectedCity;

    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-5 bg-gradient-to-br from-[#081224] via-[#0e203d] to-[#132c52] text-white">
        {widgetCity ? (
          <WidgetCard
            city={widgetCity}
            aqi={standaloneAqi}
            options={standaloneWidget.options}
          />
        ) : (
          <div className="text-sm text-white/75">Učitavam widget...</div>
        )}

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={() => fetchWeather(true)}
            disabled={refreshing}
            className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Osvježi</span>
          </button>
          <button
            type="button"
            onClick={handleExitStandaloneWidget}
            className="min-h-[44px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors"
          >
            Otvori aplikaciju
          </button>
        </div>

        <p className="mt-4 text-[11px] text-white/60 text-center max-w-xs leading-relaxed">
          Za prečicu na početni ekran: Chrome meni (⋮) → Dodaj na početni ekran.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900 dark:bg-[#0b1220] dark:text-slate-100">
      {/* Compact Sticky Top App Bar (<= 56px height) */}
      <header className="sticky top-0 z-30 pt-safe bg-slate-100/85 dark:bg-[#0b1220]/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          {/* City Switcher / Brand */}
          <button
            type="button"
            onClick={() => setCityPickerOpen(true)}
            disabled={!payload}
            className="inline-flex items-center gap-2 min-h-[44px] min-w-0 px-1.5 -ml-1.5 rounded-xl hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors"
          >
            <img
              src="/app-icon.png"
              alt="BiH vrijeme"
              className="w-7 h-7 rounded-lg shrink-0 object-cover"
            />
            <span className="text-base font-bold tracking-tight truncate max-w-[140px] sm:max-w-[200px]">
              {selectedCity ? selectedCity.name : 'BiH vrijeme'}
            </span>
            <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
          </button>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Glavna navigacija">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-sky-600/12 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="font-mono tabular-nums text-xs text-orange-600 dark:text-orange-400 font-semibold">
                      ({item.badge})
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Header Actions */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <div className="hidden sm:block mr-1">
              <PWAInstallButton compact />
            </div>

            <button
              type="button"
              onClick={handleLocateNearestCity}
              disabled={locating || !payload}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
                locationPermission === 'granted'
                  ? 'text-sky-600 dark:text-sky-400 hover:bg-sky-500/10'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70'
              }`}
              aria-label="Pronađi najbliži grad prema lokaciji"
              title="Moja lokacija"
            >
              {locating ? (
                <Loader2 className="w-4.5 h-4.5 animate-spin text-sky-500" />
              ) : (
                <LocateFixed className="w-4.5 h-4.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => fetchWeather(true)}
              disabled={refreshing}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors"
              aria-label="Osvježi prognozu"
            >
              <RefreshCw className={`w-4.5 h-4.5 ${refreshing ? 'animate-spin text-sky-500' : ''}`} />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors"
              aria-label={theme === 'dark' ? 'Svijetla tema' : 'Tamna tema'}
            >
              {theme === 'dark' ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 pt-5 pb-24 lg:pb-12">
        {/* Mobile Install Prompt Row inside scroll flow (never blocks sticky cap) */}
        <div className="sm:hidden mb-4 flex items-center justify-between gap-3 rounded-2xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 px-4 py-3">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
              BiH vrijeme za Android
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Dodajte ikonu na početni ekran
            </div>
          </div>
          <PWAInstallButton compact />
        </div>

        {/* Location Permission Prompt Card (inline, dismissed once answered) */}
        {showLocationPrompt && (
          <div className="mb-4 rounded-2xl bg-white dark:bg-[#131c2e] border border-sky-500/30 dark:border-sky-400/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-sky-500/12 flex items-center justify-center shrink-0">
                <LocateFixed className="w-5 h-5 text-sky-600 dark:text-sky-400" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Prikaži prognozu za moju lokaciju
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  Dozvolite pristup lokaciji kako bismo automatski odabrali najbliži grad u BiH.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={dismissPrompt}
                className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Kasnije
              </button>
              <button
                type="button"
                onClick={handleLocateNearestCity}
                disabled={locating}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-60"
              >
                {locating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{locating ? 'Tražim...' : 'Dozvoli lokaciju'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Location Error Notice */}
        {locationError && (
          <div className="mb-4 rounded-2xl bg-amber-500/12 border border-amber-500/30 px-4 py-3 text-xs sm:text-sm text-amber-800 dark:text-amber-300 flex items-center justify-between gap-3">
            <span>{locationError}</span>
            <button
              type="button"
              onClick={clearLocationError}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-amber-500/15 shrink-0"
              aria-label="Zatvori obavještenje"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Location Found Confirmation Notice */}
        {locationNotice && !locationError && (
          <div
            role="status"
            className="mb-4 rounded-2xl bg-sky-500/10 border border-sky-500/25 px-4 py-3 text-xs sm:text-sm text-sky-800 dark:text-sky-200 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2 min-w-0">
              <LocateFixed className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <span className="truncate">{locationNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setLocationNotice(null)}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-sky-500/15 shrink-0"
              aria-label="Zatvori obavještenje"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Non-blocking stale/error notice when cached data is visible */}
        {error && payload && (
          <div className="mb-4 rounded-2xl bg-amber-500/12 border border-amber-500/30 px-4 py-3 text-xs sm:text-sm text-amber-800 dark:text-amber-300 flex items-center justify-between gap-3">
            <span>{error} Prikazani su zadnje spremljeni podaci.</span>
            <button
              type="button"
              onClick={() => fetchWeather(true)}
              className="font-semibold underline shrink-0 min-h-[36px]"
            >
              Pokušaj ponovo
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && !payload && (
          <div className="space-y-4 animate-pulse">
            <div className="h-[270px] rounded-3xl bg-slate-200 dark:bg-slate-800/70" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800/70" />
              <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800/70" />
              <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800/70" />
              <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800/70" />
            </div>
          </div>
        )}

        {/* Fatal Empty Error State */}
        {!loading && !payload && error && (
          <div className="rounded-3xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800 p-8 text-center max-w-md mx-auto mt-10">
            <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
            <h1 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
              Podaci trenutno nisu dostupni
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {error}
            </p>
            <button
              type="button"
              onClick={() => fetchWeather(true)}
              className="mt-5 min-h-[48px] px-6 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors"
            >
              Pokušaj ponovo
            </button>
          </div>
        )}

        {/* Active View */}
        {payload && selectedCity && (
          <>
            {activeTab === 'today' && (
              <TodayView
                city={selectedCity}
                payload={payload}
                isFavorite={favoriteIds.includes(selectedCity.id)}
                onToggleFavorite={() => handleToggleFavorite(selectedCity.id)}
                onOpenCityPicker={() => setCityPickerOpen(true)}
                onOpenForecast={(dayIdx = 0) => {
                  setForecastDayIndex(dayIdx);
                  setActiveTab('forecast');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenWarnings={() => {
                  setActiveTab('warnings');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activeTab === 'forecast' && (
              <ForecastView
                city={selectedCity}
                payload={payload}
                selectedDayIndex={forecastDayIndex}
                onSelectDayIndex={setForecastDayIndex}
                onSelectCity={(cityId) => {
                  handleSelectCity(cityId);
                  setActiveTab('today');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activeTab === 'warnings' && (
              <WarningsView
                payload={payload}
                selectedCity={selectedCity}
                onSelectRegionCity={handleSelectRegionCity}
              />
            )}

            {activeTab === 'cities' && (
              <CitiesView
                cities={payload.cities}
                selectedCityId={selectedCity.id}
                favoriteIds={favoriteIds}
                onSelectCity={(cityId) => {
                  handleSelectCity(cityId);
                  setActiveTab('today');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onToggleFavorite={handleToggleFavorite}
              />
            )}

            {activeTab === 'widget' && (
              <WidgetView
                cities={payload.cities}
                defaultCityId={selectedCity.id}
                onOpenStandalone={handleOpenStandaloneWidget}
              />
            )}

            {/* Quiet Source Footer */}
            <footer className="mt-8 pt-4 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <div>
                Podaci:{' '}
                <a
                  href={payload.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline text-slate-700 dark:text-slate-300"
                >
                  {payload.sourceUrl.includes('open-meteo') ? 'open-meteo.com' : 'fhmzbih.gov.ba'}
                </a>
                <span aria-hidden="true"> · </span>
                <span>Ažurirano u {formatFetchedTime(payload.fetchedAt)}</span>
              </div>
              <div className="hidden sm:block">
                {payload.cities.length} stanica i gradova · {payload.warnings.length} aktivnih alarma
              </div>
            </footer>
          </>
        )}
      </main>

      {/* Offline Toast */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-4 left-4 right-4 sm:right-auto z-40 inline-flex items-center gap-2 rounded-xl bg-amber-600 text-white px-3.5 py-2.5 text-xs font-semibold shadow-lg"
        >
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>Offline način — prikazuju se zadnji spremljeni podaci</span>
        </div>
      )}

      {/* Mobile Fixed Bottom Navigation Bar (thumb-zone anchor) */}
      <nav
        aria-label="Mobilna navigacija"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/92 dark:bg-[#0e1627]/92 backdrop-blur-md border-t border-slate-200 dark:border-slate-800/90 pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                  active
                    ? 'text-sky-600 dark:text-sky-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <div className="relative">
                  {item.icon}
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-orange-600 text-white text-[10px] font-mono font-semibold flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium tracking-tight leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* City Picker Bottom Sheet / Modal */}
      {payload && (
        <CityPickerSheet
          open={cityPickerOpen}
          onClose={() => setCityPickerOpen(false)}
          cities={payload.cities}
          selectedCityId={selectedCity?.id || selectedCityId}
          favoriteIds={favoriteIds}
          locating={locating}
          onSelectCity={handleSelectCity}
          onToggleFavorite={handleToggleFavorite}
          onUseLocation={handleLocateNearestCity}
        />
      )}
    </div>
  );
}
