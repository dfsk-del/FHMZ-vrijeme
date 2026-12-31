import type { AirQualityData, CityWeather, WeatherConditionKind } from '../../shared/weather.ts';
import { capitalizeFirst, getDisplayCondition, getDisplayTemp } from './weatherHelpers.ts';
import { getConditionKindFromText } from '../components/WeatherIcon.tsx';
import type { WidgetOptions } from '../components/WidgetCard.tsx';

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawWeatherGlyph(
  ctx: CanvasRenderingContext2D,
  kind: WeatherConditionKind,
  cx: number,
  cy: number,
  size: number
) {
  const s = size / 64;
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(s, s);

  if (kind === 'sun' || kind === 'partly_cloudy') {
    const sunX = kind === 'sun' ? 32 : 24;
    const sunY = kind === 'sun' ? 32 : 24;
    const sunR = kind === 'sun' ? 14 : 11;
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();
  }

  if (kind !== 'sun') {
    ctx.fillStyle = kind === 'thunder' ? '#94A3B8' : '#F1F5F9';
    ctx.beginPath();
    ctx.arc(24, 34, 10, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(34, 28, 12, Math.PI, Math.PI * 1.9);
    ctx.arc(45, 34, 10, Math.PI * 1.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
  }

  if (kind === 'rain' || kind === 'heavy_rain' || kind === 'sleet') {
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    const drops = kind === 'heavy_rain' ? [20, 29, 38, 47] : [24, 34, 44];
    for (const dx of drops) {
      ctx.beginPath();
      ctx.moveTo(dx, 46);
      ctx.lineTo(dx - 3, 55);
      ctx.stroke();
    }
  }

  if (kind === 'snow' || kind === 'sleet') {
    ctx.fillStyle = '#BAE6FD';
    for (const [fx, fy] of [
      [25, 50],
      [35, 54],
      [43, 49],
    ]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (kind === 'thunder') {
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.moveTo(35, 37);
    ctx.lineTo(27, 49);
    ctx.lineTo(34, 49);
    ctx.lineTo(31, 59);
    ctx.lineTo(42, 45);
    ctx.lineTo(35, 45);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export function downloadWidgetAsPng(
  city: CityWeather,
  aqi: AirQualityData | null,
  options: WidgetOptions
) {
  const isSmall = options.size === 'small';
  const showForecastRow = !isSmall && (options.size === 'large' || options.showForecast);
  const w = isSmall ? 460 : 760;
  const h = isSmall ? 460 : showForecastRow ? 460 : 310;
  const scale = 2;

  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(scale, scale);

  const kind = city.current?.condition
    ? getConditionKindFromText(city.current.condition)
    : city.forecast[0]?.pm?.kind || city.forecast[0]?.am?.kind || 'cloudy';

  // Background gradient
  drawRoundRect(ctx, 0, 0, w, h, 56);
  ctx.clip();

  if (options.style === 'oled') {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, w, h);
  } else if (options.style === 'glass') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#f8fafc');
    g.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else {
    const g = ctx.createLinearGradient(0, 0, w, h);
    if (kind === 'sun') {
      g.addColorStop(0, '#133d70');
      g.addColorStop(1, '#3176bd');
    } else if (kind === 'rain' || kind === 'heavy_rain') {
      g.addColorStop(0, '#0f2038');
      g.addColorStop(1, '#254c78');
    } else if (kind === 'thunder') {
      g.addColorStop(0, '#12182b');
      g.addColorStop(1, '#2d375c');
    } else {
      g.addColorStop(0, '#162947');
      g.addColorStop(1, '#2c5280');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  const fg = options.style === 'glass' ? '#0f172a' : '#f8fafc';
  const muted = options.style === 'glass' ? '#475569' : 'rgba(241,245,249,0.75)';
  const cardBg = options.style === 'glass' ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.12)';
  const temp = getDisplayTemp(city);
  const cond = capitalizeFirst(getDisplayCondition(city));
  const today = city.forecast[0];

  if (isSmall) {
    ctx.fillStyle = fg;
    ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(city.name, 38, 72);
    ctx.fillStyle = muted;
    ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`Regija ${city.region}`, 38, 104);

    drawWeatherGlyph(ctx, kind, w - 78, 86, 84);

    ctx.fillStyle = fg;
    ctx.font = '600 120px "IBM Plex Mono", monospace';
    ctx.fillText(temp !== null ? `${temp}°` : '—', 34, 305);

    ctx.fillStyle = muted;
    ctx.font = '500 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(cond.slice(0, 26), 38, 358);

    const metaParts: string[] = [];
    if (today) metaParts.push(`${today.minTempC ?? '—'}° / ${today.maxTempC ?? '—'}°`);
    if (options.showAqi && aqi?.europeanAqi !== null && aqi?.europeanAqi !== undefined) {
      metaParts.push(`Zrak ${aqi.europeanAqi}`);
    }
    ctx.font = '500 22px "IBM Plex Mono", monospace';
    ctx.fillText(metaParts.join('  ·  '), 38, 405);
  } else {
    ctx.fillStyle = fg;
    ctx.font = '700 38px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(city.name, 42, 76);

    ctx.fillStyle = muted;
    ctx.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(cond.slice(0, 32), 42, 114);

    if (today) {
      ctx.font = '500 22px "IBM Plex Mono", monospace';
      ctx.fillText(`Min ${today.minTempC ?? '—'}°  ·  Max ${today.maxTempC ?? '—'}°`, 42, 150);
    }

    drawWeatherGlyph(ctx, kind, w - 265, 98, 96);
    ctx.fillStyle = fg;
    ctx.font = '600 102px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(temp !== null ? `${temp}°` : '—', w - 42, 132);
    ctx.textAlign = 'left';

    const chips: string[] = [];
    if (options.showMetrics && city.current?.windKmh !== null && city.current?.windKmh !== undefined) {
      chips.push(`Vjetar ${city.current.windKmh} km/h`);
    }
    if (options.showMetrics && city.current?.humidity !== null && city.current?.humidity !== undefined) {
      chips.push(`Vlaga ${city.current.humidity}%`);
    }
    if (options.showAqi && aqi?.europeanAqi !== null && aqi?.europeanAqi !== undefined) {
      chips.push(`Zrak ${aqi.europeanAqi} · ${aqi.levelLabel}`);
    }

    let chipX = 42;
    const chipY = 186;
    ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
    for (const label of chips) {
      const cw = ctx.measureText(label).width + 32;
      if (chipX + cw > w - 36) break;
      ctx.fillStyle = cardBg;
      drawRoundRect(ctx, chipX, chipY, cw, 44, 14);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.fillText(label, chipX + 16, chipY + 29);
      chipX += cw + 12;
    }

    if (showForecastRow && city.forecast.length > 1) {
      const rowY = 262;
      const boxW = (w - 84 - 32) / 3;
      city.forecast.slice(1, 4).forEach((d, idx) => {
        const bx = 42 + idx * (boxW + 16);
        ctx.fillStyle = cardBg;
        drawRoundRect(ctx, bx, rowY, boxW, 136, 22);
        ctx.fill();

        ctx.fillStyle = muted;
        ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(d.shortDay, bx + boxW / 2, rowY + 34);

        const dk = d.pm?.kind || d.am?.kind || 'cloudy';
        drawWeatherGlyph(ctx, dk, bx + boxW / 2, rowY + 72, 48);

        ctx.fillStyle = fg;
        ctx.font = '600 22px "IBM Plex Mono", monospace';
        ctx.fillText(`${d.maxTempC ?? '—'}° / ${d.minTempC ?? '—'}°`, bx + boxW / 2, rowY + 118);
      });
      ctx.textAlign = 'left';
    }

    ctx.fillStyle = muted;
    ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('BiH Vrijeme · FHMZ BiH', 42, h - 24);
  }

  const link = document.createElement('a');
  link.download = `bih-vrijeme-widget-${city.id}-${options.size}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
