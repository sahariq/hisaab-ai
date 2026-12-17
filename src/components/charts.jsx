import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';

/** Width of an element, kept in sync with resizes. */
function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    setWidth(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

const monthFmt = new Intl.DateTimeFormat('en-GB', { month: 'short' });
const dayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const fullFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** Pick ~n evenly spaced x-axis ticks, labelled by month for long ranges and by day for short ones. */
function xTicks(points, n) {
  if (points.length < 2) return [];
  const spanDays = (new Date(points.at(-1).date) - new Date(points[0].date)) / 864e5;
  const fmt = spanDays > 75 ? monthFmt : dayFmt;
  const step = (points.length - 1) / (n - 1);
  return Array.from({ length: n }, (_, i) => {
    const index = Math.round(i * step);
    return { index, label: fmt.format(new Date(points[index].date)) };
  });
}

/**
 * Single-series area chart for a dark panel: 2px line, fading fill, crosshair + tooltip on
 * pointer hover and on keyboard focus (arrow keys move through the days).
 */
export function AreaChart({ points, height = 260, formatValue = (v) => v.toLocaleString(), label }) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState(null);
  const gradientId = useId();
  const clipId = useId();
  // Changes whenever the series does, so the draw-in animation replays on open and on range change.
  const drawKey = points.length ? `${points[0].date}-${points.length}` : 'empty';

  const pad = { top: 16, right: 8, bottom: 28, left: 8 };
  const geometry = useMemo(() => {
    if (!width || points.length < 2) return null;
    const values = points.map((p) => p.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const headroom = (max - min) * 0.12 || 1;
    const lo = min - headroom;
    const hi = max + headroom;
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const x = (i) => pad.left + (i / (points.length - 1)) * innerW;
    const y = (v) => pad.top + (1 - (v - lo) / (hi - lo)) * innerH;
    const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join('');
    const area = `${line}L${x(points.length - 1).toFixed(1)},${pad.top + innerH}L${x(0).toFixed(1)},${pad.top + innerH}Z`;
    return { x, y, line, area, innerW, baseline: pad.top + innerH, lo, hi };
    // pad is a constant object literal; width/height/points drive the geometry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, points]);

  const ticks = useMemo(() => xTicks(points, width > 560 ? 6 : 4), [points, width]);

  const pickIndex = (clientX) => {
    const rect = ref.current.getBoundingClientRect();
    const ratio = (clientX - rect.left - pad.left) / geometry.innerW;
    return Math.min(points.length - 1, Math.max(0, Math.round(ratio * (points.length - 1))));
  };

  const onKeyDown = (e) => {
    if (!geometry) return;
    const step = e.shiftKey ? 7 : 1;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const from = active ?? points.length - 1;
      const next = from + (e.key === 'ArrowRight' ? step : -step);
      setActive(Math.min(points.length - 1, Math.max(0, next)));
    } else if (e.key === 'Escape') {
      setActive(null);
    }
  };

  const first = points[0];
  const last = points.at(-1);
  const summary = first && last
    ? `${label}: ${formatValue(first.value)} on ${fullFmt.format(new Date(first.date))} to ${formatValue(last.value)} on ${fullFmt.format(new Date(last.date))}. Use left and right arrow keys to read daily values.`
    : label;

  const activePoint = active != null ? points[active] : null;
  const tipX = activePoint && geometry ? geometry.x(active) : 0;

  return (
    <div
      ref={ref}
      className="relative select-none outline-none focus-visible:ring-2 focus-visible:ring-coral rounded-2xl"
      style={{ height }}
      role="img"
      aria-label={summary}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onBlur={() => setActive(null)}
      onPointerMove={(e) => geometry && setActive(pickIndex(e.clientX))}
      onPointerLeave={() => setActive(null)}
    >
      {geometry && (
        <svg width={width} height={height} className="block overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--coral)" stopOpacity="0.35" />
              <stop offset="100%" stopColor="var(--coral)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((f) => {
            const gy = pad.top + f * (geometry.baseline - pad.top);
            return (
              <g key={f}>
                <line x1={pad.left} x2={width - pad.right} y1={gy} y2={gy} stroke="white" strokeOpacity="0.06" />
                <text x={pad.left + 2} y={gy - 5} fill="white" fillOpacity="0.4" fontSize="10">
                  {formatValue(geometry.hi - f * (geometry.hi - geometry.lo))}
                </text>
              </g>
            );
          })}
          <g key={drawKey}>
            <clipPath id={clipId}>
              <rect className="chart-reveal" x="0" y="0" width={width} height={height} />
            </clipPath>
            <path d={geometry.area} fill={`url(#${gradientId})`} clipPath={`url(#${clipId})`} />
            <path
              className="chart-draw"
              d={geometry.line}
              pathLength="1"
              fill="none"
              stroke="var(--coral)"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
          {ticks.map((t) => (
            <text
              key={t.index}
              x={geometry.x(t.index)}
              y={height - 6}
              fill="white"
              fillOpacity="0.5"
              fontSize="11"
              textAnchor={t.index === 0 ? 'start' : t.index === points.length - 1 ? 'end' : 'middle'}
            >
              {t.label}
            </text>
          ))}
          {activePoint && (
            <g>
              <line x1={tipX} x2={tipX} y1={pad.top} y2={geometry.baseline} stroke="white" strokeOpacity="0.5" />
              <circle cx={tipX} cy={geometry.y(activePoint.value)} r="6" fill="var(--frame)" stroke="white" strokeWidth="2" />
            </g>
          )}
        </svg>
      )}
      {activePoint && geometry && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-full bg-white px-3 py-1 text-xs font-medium text-foreground shadow-lg whitespace-nowrap"
          style={{
            left: Math.min(Math.max(tipX, 70), width - 70),
            top: geometry.y(activePoint.value) - 12,
          }}
        >
          {formatValue(activePoint.value)}
          <span className="ml-1.5 text-muted-foreground font-normal">{dayFmt.format(new Date(activePoint.date))}</span>
        </div>
      )}
    </div>
  );
}

/** Tiny trend line. Colour carries direction; pair it with a signed % next to it. */
export function Sparkline({ data, width = 96, height = 32, up, strokeWidth = 2, className = '', fluid = false, colors = { up: 'var(--gain)', down: 'var(--loss)' } }) {
  if (!data || data.length < 2) return <div style={{ width, height }} className={className} />;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const d = data
    .map((v, i) => `${i ? 'L' : 'M'}${((i / (data.length - 1)) * (width - 2) + 1).toFixed(1)},${(1 + (1 - (v - min) / span) * (height - 2)).toFixed(1)}`)
    .join('');
  const rising = up ?? data.at(-1) >= data[0];
  return (
    <svg
      width={fluid ? '100%' : width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio={fluid ? 'none' : undefined}
      className={className}
      aria-hidden="true"
    >
      <path
        d={d}
        fill="none"
        stroke={rising ? colors.up : colors.down}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        pathLength="1"
        className="spark-draw"
      />
    </svg>
  );
}

/**
 * One whole split into parts (thin, 8px). Parts are separated by a 2px gap; every part's
 * name, amount and share is in its title and in the bar's accessible name. Pair with a legend.
 */
export function SegmentedBar({ parts, formatValue = (v) => v, label = 'Breakdown', className = '' }) {
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  const visible = parts.filter((p) => p.value > 0);
  const described = visible
    .map((p) => `${p.label} ${formatValue(p.value)} (${((p.value / total) * 100).toFixed(0)}%)`)
    .join(', ');
  return (
    <div className={`flex h-2 w-full gap-0.5 ${className}`} role="img" aria-label={`${label}: ${described}`}>
      {visible.map((p, i) => (
        <div
          key={p.label}
          className="seg-grow h-full rounded-full first:rounded-l-full last:rounded-r-full"
          style={{ width: `${(p.value / total) * 100}%`, background: p.color, '--i': i }}
          title={`${p.label}: ${formatValue(p.value)} (${((p.value / total) * 100).toFixed(1)}%)`}
        />
      ))}
    </div>
  );
}
