import type { HourlyObservation } from '../../shared/weather.ts';

interface HourlyTrendChartProps {
  history: HourlyObservation[];
}

export function HourlyTrendChart({ history }: HourlyTrendChartProps) {
  const points = history.filter((h) => h.tempC !== null);
  if (points.length < 2) {
    return null;
  }

  const width = 560;
  const height = 148;
  const padX = 28;
  const padTop = 28;
  const padBottom = 30;

  const temps = points.map((p) => p.tempC as number);
  const minT = Math.min(...temps);
  const maxT = Math.max(...temps);
  const range = Math.max(maxT - minT, 2);

  const coords = points.map((p, idx) => {
    const x = padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = padTop + (1 - ((p.tempC as number) - minT) / range) * (height - padTop - padBottom);
    return { x, y, obs: p };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(height - padBottom + 6).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padBottom + 6).toFixed(1)} Z`;

  return (
    <div className="w-full overflow-x-auto no-scrollbar">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[320px] h-auto"
        role="img"
        aria-label="Kretanje temperature po satima"
      >
        <defs>
          <linearGradient id="tempArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        <path d={areaPath} fill="url(#tempArea)" />
        <path
          d={linePath}
          fill="none"
          stroke="#0284c7"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="dark:stroke-sky-400"
        />

        {coords.map((c, idx) => (
          <g key={`${c.obs.hour}-${idx}`}>
            <circle
              cx={c.x}
              cy={c.y}
              r="4"
              className="fill-white dark:fill-[#131c2e] stroke-sky-600 dark:stroke-sky-400"
              strokeWidth="2.5"
            />
            <text
              x={c.x}
              y={c.y - 10}
              textAnchor="middle"
              className="fill-slate-900 dark:fill-slate-100 text-[12px] font-semibold"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {c.obs.tempC}°
            </text>
            <text
              x={c.x}
              y={height - 8}
              textAnchor="middle"
              className="fill-slate-500 dark:fill-slate-400 text-[11px]"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {c.obs.hour.replace(':00', 'h')}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
