import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Download,
  ExternalLink,
  MessageSquare,
  Phone,
  Smartphone,
} from 'lucide-react';
import type { AirQualityData, CityWeather } from '../../shared/weather.ts';
import {
  WidgetCard,
  type WidgetOptions,
  type WidgetSize,
  type WidgetStyle,
} from './WidgetCard.tsx';
import { downloadWidgetAsPng } from '../lib/exportWidgetPng.ts';
import { apiUrl, API_BASE_URL, fetchJsonStrict } from '../lib/api.ts';
import { fetchOpenMeteoAirQualityFallback } from '../lib/openMeteoFallback.ts';

interface WidgetViewProps {
  cities: CityWeather[];
  defaultCityId: string;
  onOpenStandalone: (cityId: string, options: WidgetOptions) => void;
}

const STORAGE_WIDGET_KEY = 'bih-vrijeme-widget-options';

function loadSavedOptions(): WidgetOptions {
  try {
    const raw = window.localStorage.getItem(STORAGE_WIDGET_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WidgetOptions>;
      return {
        size: parsed.size === 'small' || parsed.size === 'wide' || parsed.size === 'large' ? parsed.size : 'wide',
        style: parsed.style === 'sky' || parsed.style === 'oled' || parsed.style === 'glass' ? parsed.style : 'sky',
        showAqi: parsed.showAqi !== false,
        showForecast: parsed.showForecast === true,
        showMetrics: parsed.showMetrics !== false,
        showWarnings: parsed.showWarnings !== false,
      };
    }
  } catch {
    // ignore
  }
  return {
    size: 'wide',
    style: 'sky',
    showAqi: true,
    showForecast: false,
    showMetrics: true,
    showWarnings: true,
  };
}

export function WidgetView({ cities, defaultCityId, onOpenStandalone }: WidgetViewProps) {
  const [cityId, setCityId] = useState(defaultCityId);
  const [options, setOptions] = useState<WidgetOptions>(() => loadSavedOptions());
  const [aqi, setAqi] = useState<AirQualityData | null>(null);
  const [copiedApi, setCopiedApi] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const city = cities.find((c) => c.id === cityId) || cities[0];

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_WIDGET_KEY, JSON.stringify(options));
    } catch {
      // ignore
    }
  }, [options]);

  useEffect(() => {
    if (!city) return;
    let cancelled = false;
    fetchJsonStrict<AirQualityData>(
      apiUrl(`/api/air-quality?city=${encodeURIComponent(city.id)}&name=${encodeURIComponent(city.name)}`)
    )
      .catch(() => fetchOpenMeteoAirQualityFallback(city.id, city.name))
      .then((json) => {
        if (!cancelled) setAqi(json);
      })
      .catch(() => {
        if (!cancelled) setAqi(null);
      });
    return () => {
      cancelled = true;
    };
  }, [city]);

  if (!city) return null;

  const widgetApiOrigin = API_BASE_URL || window.location.origin;
  const widgetApiUrl = `${widgetApiOrigin}/api/widget?city=${encodeURIComponent(city.id)}`;
  const standaloneUrl = `${window.location.origin}/?view=widget&city=${encodeURIComponent(city.id)}&size=${options.size}&style=${options.style}&aqi=${options.showAqi ? '1' : '0'}&forecast=${options.showForecast ? '1' : '0'}&metrics=${options.showMetrics ? '1' : '0'}&warnings=${options.showWarnings ? '1' : '0'}`;

  const copyText = async (text: string, onDone: (v: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(text);
      onDone(true);
      window.setTimeout(() => onDone(false), 2500);
    } catch {
      onDone(false);
    }
  };

  const now = new Date();
  const clockLabel = now.toLocaleTimeString('bs-BA', { hour: '2-digit', minute: '2-digit' });
  const dateLabel = now.toLocaleDateString('bs-BA', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Widget za početni ekran
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Prilagodite izgled, pogledajte kako izgleda na telefonu i dodajte ga na početni ekran.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live Android Home Screen Preview */}
        <section className="lg:col-span-6 flex justify-center">
          <div className="w-full max-w-[390px] rounded-[42px] border-[6px] border-slate-800 dark:border-slate-700/80 bg-gradient-to-b from-[#0b1f3f] via-[#13325e] to-[#0d2240] p-4 shadow-2xl overflow-hidden">
            {/* Android Status Bar */}
            <div className="flex items-center justify-between px-2 pt-1 pb-4 text-[11px] font-mono text-white/80">
              <span>{clockLabel}</span>
              <div className="w-16 h-4 rounded-full bg-black/45" aria-hidden="true" />
              <span>5G · 92%</span>
            </div>

            {/* Clock Header on Wallpaper */}
            <div className="text-center text-white mb-5">
              <div className="font-mono tabular-nums text-4xl font-semibold tracking-tight leading-none">
                {clockLabel}
              </div>
              <div className="mt-1 text-xs text-white/75 capitalize">{dateLabel}</div>
            </div>

            {/* Live Weather Widget Sitting on the Phone Home Screen */}
            <div className="flex justify-center min-h-[200px] items-center">
              <WidgetCard city={city} aqi={aqi} options={options} />
            </div>

            {/* Mock Launcher Dock Icons */}
            <div className="mt-8 pt-4 border-t border-white/10 grid grid-cols-4 gap-3 text-center">
              <div className="flex flex-col items-center gap-1.5">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/85 flex items-center justify-center text-white">
                  <Phone className="w-5 h-5" />
                </div>
                <span className="text-[10px] text-white/75">Telefon</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="w-12 h-12 rounded-2xl bg-sky-500/85 flex items-center justify-center text-white">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <span className="text-[10px] text-white/75">Poruke</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <img
                  src="/app-icon.png"
                  alt="BiH vrijeme"
                  className="w-12 h-12 rounded-2xl object-cover shadow-md"
                />
                <span className="text-[10px] text-white font-medium">Vrijeme</span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="w-12 h-12 rounded-2xl bg-slate-700/85 flex items-center justify-center text-white">
                  <Camera className="w-5 h-5" />
                </div>
                <span className="text-[10px] text-white/75">Kamera</span>
              </div>
            </div>

            {/* Home Pill Indicator */}
            <div className="mt-5 flex justify-center">
              <div className="w-28 h-1 rounded-full bg-white/40" aria-hidden="true" />
            </div>
          </div>
        </section>

        {/* Controls & Add-to-Home-Screen Actions */}
        <section className="lg:col-span-6 space-y-5">
          {/* Customizer Card */}
          <div className="rounded-3xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Prilagodi widget
            </h2>

            {/* City */}
            <div>
              <label
                htmlFor="widget-city-select"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
              >
                Grad na widgetu
              </label>
              <select
                id="widget-city-select"
                value={city.id}
                onChange={(e) => setCityId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.region})
                  </option>
                ))}
              </select>
            </div>

            {/* Size Selector */}
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                Veličina
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['small', 'Mali 2×2'],
                    ['wide', 'Široki 4×2'],
                    ['large', 'Detaljni 4×3'],
                  ] as Array<[WidgetSize, string]>
                ).map(([size, label]) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setOptions((prev) => ({ ...prev, size }))}
                    className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold transition-colors border ${
                      options.size === size
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Theme Selector */}
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                Tema izgleda
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['sky', 'Dinamična'],
                    ['oled', 'OLED Tamna'],
                    ['glass', 'Svijetla'],
                  ] as Array<[WidgetStyle, string]>
                ).map(([style, label]) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setOptions((prev) => ({ ...prev, style }))}
                    className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold transition-colors border ${
                      options.style === style
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Data Toggles */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {(
                [
                  ['showAqi', 'Kvalitet zraka'],
                  ['showMetrics', 'Vjetar i vlaga'],
                  ['showWarnings', 'Meteoalarm'],
                  ['showForecast', 'Prognoza 3 dana'],
                ] as Array<[keyof Pick<WidgetOptions, 'showAqi' | 'showMetrics' | 'showWarnings' | 'showForecast'>, string]>
              ).map(([key, label]) => {
                const checked = options[key];
                const disabled = options.size === 'small' && (key === 'showMetrics' || key === 'showWarnings' || key === 'showForecast');
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      setOptions((prev) => ({
                        ...prev,
                        [key]: !prev[key],
                      }))
                    }
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-colors disabled:opacity-40 ${
                      checked && !disabled
                        ? 'bg-sky-500/10 border-sky-500/40 text-sky-700 dark:text-sky-300'
                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <span className="truncate">{label}</span>
                    <span
                      className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 ${
                        checked && !disabled
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    >
                      {checked && !disabled && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Action Buttons */}
            <div className="pt-2 space-y-2.5">
              <button
                type="button"
                onClick={() => onOpenStandalone(city.id, options)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <ExternalLink className="w-4 h-4 shrink-0" />
                <span>Otvori čist widget prikaz (za početni ekran)</span>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => downloadWidgetAsPng(city, aqi, options)}
                  className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Preuzmi PNG sliku</span>
                </button>

                <button
                  type="button"
                  onClick={() => copyText(standaloneUrl, setCopiedUrl)}
                  className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  {copiedUrl ? (
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Copy className="w-4 h-4 shrink-0" />
                  )}
                  <span>{copiedUrl ? 'Link kopiran' : 'Kopiraj widget link'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Honest Step-by-Step Android Guide */}
          <div className="rounded-3xl bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/90 p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Kako dodati na Android početni ekran
              </h2>
            </div>

            <p className="mt-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Web preglednici na Androidu ne dozvoljavaju automatsko postavljanje nativnog widgeta bez vaše akcije, ali ga možete dodati na dva jednostavna načina:
            </p>

            <ol className="mt-3 space-y-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside leading-relaxed">
              <li>
                <strong className="text-slate-900 dark:text-white">Direktna widget prečica:</strong> Kliknite{' '}
                <em>Otvori čist widget prikaz</em> iznad, zatim u Chrome meniju (<strong>⋮</strong>) izaberite{' '}
                <strong>Dodaj na početni ekran</strong> — dobit ćete brz pristup samo ovom widgetu u punom ekranu.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">Pravi Android home-screen widget (KWGT / Web Widget):</strong> Kopirajte živi JSON link ispod i zalijepite ga u aplikaciju za widgete (npr. KWGT) da dobijete automatsko ažuriranje direktno na glavnom ekranu.
              </li>
            </ol>

            <div className="mt-3.5 flex items-center gap-2">
              <code className="flex-1 min-w-0 truncate rounded-xl bg-slate-100 dark:bg-slate-800/90 px-3 py-2.5 text-[11px] font-mono text-slate-700 dark:text-slate-300">
                {widgetApiUrl}
              </code>
              <button
                type="button"
                onClick={() => copyText(widgetApiUrl, setCopiedApi)}
                className="min-h-[40px] px-3 rounded-xl bg-slate-900 dark:bg-sky-600 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 hover:opacity-90 transition-opacity"
              >
                {copiedApi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedApi ? 'Kopirano' : 'Kopiraj'}</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
