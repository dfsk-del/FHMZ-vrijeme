import type { WeatherConditionKind } from '../../shared/weather.ts';

interface WeatherIconProps {
  kind: WeatherConditionKind;
  size?: number;
  className?: string;
}

export function getConditionKindFromText(text: string): WeatherConditionKind {
  const t = text.toLowerCase();
  if (t.includes('grmljavin') || t.includes('oluja')) return 'thunder';
  if (t.includes('susnježic') || t.includes('susnjezic')) return 'sleet';
  if (t.includes('snijeg') || t.includes('snjež')) return 'snow';
  if (t.includes('pljusak') || t.includes('jaka kiša')) return 'heavy_rain';
  if (t.includes('kiš') || t.includes('kis')) return 'rain';
  if (t.includes('magl') || t.includes('sumaglic')) return 'fog';
  if (t.includes('pretežno vedro') || t.includes('malo oblačno')) return 'partly_cloudy';
  if (t.includes('vedro') || t.includes('sunčano') || t.includes('suncano')) return 'sun';
  if (t.includes('umjereno oblačno') || t.includes('promjenjivo') || t.includes('djelimično')) {
    return 'partly_cloudy';
  }
  if (t.includes('pretežno oblačno')) return 'overcast';
  return 'cloudy';
}

export function getHeroGradientClass(kind: WeatherConditionKind): string {
  switch (kind) {
    case 'sun':
      return 'from-[#1d5fa7] via-[#2b7fd1] to-[#4fa4ea] dark:from-[#0f3460] dark:via-[#1b4f8a] dark:to-[#2e6fb0]';
    case 'partly_cloudy':
      return 'from-[#225787] via-[#346e9e] to-[#5189b5] dark:from-[#122645] dark:via-[#1f3e66] dark:to-[#315b8a]';
    case 'overcast':
    case 'cloudy':
      return 'from-[#334e68] via-[#486581] to-[#627d98] dark:from-[#141e30] dark:via-[#1f2f46] dark:to-[#2c3f59]';
    case 'rain':
    case 'heavy_rain':
      return 'from-[#1f3a5f] via-[#2b4f7a] to-[#3a6899] dark:from-[#0d192b] dark:via-[#152a45] dark:to-[#1e3a5f]';
    case 'thunder':
      return 'from-[#242c44] via-[#333d5c] to-[#465175] dark:from-[#0c1120] dark:via-[#19213a] dark:to-[#273052]';
    case 'snow':
    case 'sleet':
      return 'from-[#355c7d] via-[#4e7a9e] to-[#729ec2] dark:from-[#15283b] dark:via-[#223e59] dark:to-[#335a7d]';
    case 'fog':
      return 'from-[#425263] via-[#5a6c7e] to-[#738699] dark:from-[#1a2430] dark:via-[#263342] dark:to-[#364657]';
    default:
      return 'from-[#225787] via-[#346e9e] to-[#5189b5] dark:from-[#122645] dark:via-[#1f3e66] dark:to-[#315b8a]';
  }
}

export function WeatherIcon({ kind, size = 40, className = '' }: WeatherIconProps) {
  const s = size;
  switch (kind) {
    case 'sun':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="14" fill="#FBBF24" />
          <g stroke="#FCD34D" strokeWidth="3.5" strokeLinecap="round">
            <line x1="32" y1="8" x2="32" y2="13" />
            <line x1="32" y1="51" x2="32" y2="56" />
            <line x1="8" y1="32" x2="13" y2="32" />
            <line x1="51" y1="32" x2="56" y2="32" />
            <line x1="15" y1="15" x2="18.6" y2="18.6" />
            <line x1="45.4" y1="45.4" x2="49" y2="49" />
            <line x1="49" y1="15" x2="45.4" y2="18.6" />
            <line x1="18.6" y1="45.4" x2="15" y2="49" />
          </g>
        </svg>
      );

    case 'partly_cloudy':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="11" fill="#FBBF24" />
          <path
            d="M21 48h25a10 10 0 0 0 1.4-19.9A13.5 13.5 0 0 0 22 25.4 11 11 0 0 0 21 48Z"
            fill="#F1F5F9"
          />
          <path
            d="M21 48h25a10 10 0 0 0 1.4-19.9A13.5 13.5 0 0 0 22 25.4 11 11 0 0 0 21 48Z"
            fill="#CBD5E1"
            fillOpacity="0.25"
          />
        </svg>
      );

    case 'overcast':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M29 40h20a8 8 0 0 0 1-15.9A11 11 0 0 0 29 22a8.5 8.5 0 0 0 0 18Z"
            fill="#94A3B8"
          />
          <path
            d="M15 48h27a9.5 9.5 0 0 0 1.4-18.9A13 13 0 0 0 18.8 27 10.5 10.5 0 0 0 15 48Z"
            fill="#E2E8F0"
          />
        </svg>
      );

    case 'cloudy':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M18 46h28a10 10 0 0 0 1.6-19.9A13.5 13.5 0 0 0 21.8 24 11 11 0 0 0 18 46Z"
            fill="#E2E8F0"
          />
        </svg>
      );

    case 'rain':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M18 40h28a10 10 0 0 0 1.6-19.9A13.5 13.5 0 0 0 21.8 18 11 11 0 0 0 18 40Z"
            fill="#E2E8F0"
          />
          <g stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round">
            <line x1="23" y1="46" x2="20" y2="54" />
            <line x1="33" y1="46" x2="30" y2="54" />
            <line x1="43" y1="46" x2="40" y2="54" />
          </g>
        </svg>
      );

    case 'heavy_rain':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M17 38h30a9.5 9.5 0 0 0 1.4-18.9A13.2 13.2 0 0 0 22.8 17 10.5 10.5 0 0 0 17 38Z"
            fill="#CBD5E1"
          />
          <g stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round">
            <line x1="20" y1="44" x2="16" y2="55" />
            <line x1="29" y1="44" x2="25" y2="55" />
            <line x1="38" y1="44" x2="34" y2="55" />
            <line x1="47" y1="44" x2="43" y2="55" />
          </g>
        </svg>
      );

    case 'thunder':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M17 38h30a9.5 9.5 0 0 0 1.4-18.9A13.2 13.2 0 0 0 22.8 17 10.5 10.5 0 0 0 17 38Z"
            fill="#94A3B8"
          />
          <path d="M35 37l-8 12h7l-3 10 11-14h-7l3-8h-3Z" fill="#FBBF24" />
          <g stroke="#38BDF8" strokeWidth="3" strokeLinecap="round">
            <line x1="20" y1="44" x2="17" y2="51" />
            <line x1="47" y1="44" x2="44" y2="51" />
          </g>
        </svg>
      );

    case 'snow':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M18 39h28a10 10 0 0 0 1.6-19.9A13.5 13.5 0 0 0 21.8 17 11 11 0 0 0 18 39Z"
            fill="#E2E8F0"
          />
          <g fill="#BAE6FD">
            <circle cx="22" cy="48" r="2.8" />
            <circle cx="32" cy="52" r="2.8" />
            <circle cx="42" cy="48" r="2.8" />
            <circle cx="27" cy="57" r="2.2" />
            <circle cx="38" cy="57" r="2.2" />
          </g>
        </svg>
      );

    case 'sleet':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M18 39h28a10 10 0 0 0 1.6-19.9A13.5 13.5 0 0 0 21.8 17 11 11 0 0 0 18 39Z"
            fill="#CBD5E1"
          />
          <line x1="23" y1="45" x2="20" y2="54" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="42" y1="45" x2="39" y2="54" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="31.5" cy="50" r="3" fill="#BAE6FD" />
          <circle cx="28" cy="57" r="2.2" fill="#BAE6FD" />
        </svg>
      );

    case 'fog':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M18 34h28a9 9 0 0 0 1.5-17.9A12.5 12.5 0 0 0 23.2 14.4 10 10 0 0 0 18 34Z"
            fill="#CBD5E1"
          />
          <g stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round">
            <line x1="14" y1="42" x2="50" y2="42" />
            <line x1="18" y1="49" x2="46" y2="49" />
            <line x1="22" y1="56" x2="42" y2="56" />
          </g>
        </svg>
      );
  }
}
