import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HandCoins, Percent, Plus, TrendingUp } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { PageLoader, ErrorState } from '@/components/StateViews';
import { AreaChart, SegmentedBar, Sparkline } from '@/components/charts';
import StatusBadge from '@/components/StatusBadge';
import CountUp from '@/components/CountUp';
import usePortfolio from '@/hooks/usePortfolio';
import useQuotes from '@/hooks/useQuotes';
import { getIndexHistory } from '@/api/market';
import { calculate as calculatePurification } from '@/api/purification';
import { formatPKR, formatPct, formatPrice, formatSignedPKR, toNumber } from '@/lib/format';
import { STATUS, sectorColor, statusKey } from '@/lib/status';

const RANGES = [
  { key: '1M', days: 30 },
  { key: '3M', days: 90 },
  { key: '6M', days: 180 },
  { key: '1Y', days: 365 },
];

function StatTile({ icon: Icon, title, children }) {
  return (
    <div className="panel flex flex-col justify-between gap-4 p-5 sm:gap-6">
      <p className="flex items-center gap-2.5 font-display text-[15px] font-medium">
        <span className="grid h-7 w-7 place-items-center rounded-lg border border-border">
          <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
        </span>
        {title}
      </p>
      <div className="flex items-baseline gap-2">{children}</div>
    </div>
  );
}

function IndexPanel() {
  const [range, setRange] = useState('6M');
  const [series, setSeries] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    getIndexHistory('kmi30', 365)
      .then((res) => setSeries(res.data.dataPoints))
      .catch(() => setError(true));
  }, []);

  const points = useMemo(() => {
    if (!series) return [];
    const days = RANGES.find((r) => r.key === range).days;
    const cutoff = new Date(series.at(-1).date).getTime() - days * 864e5; // measured back from the latest point
    return series.filter((p) => new Date(p.date).getTime() >= cutoff);
  }, [series, range]);

  const last = points.at(-1)?.value;
  const change = points.length > 1 ? ((last - points[0].value) / points[0].value) * 100 : 0;

  return (
    <section className="panel-dark p-5 sm:p-6" aria-labelledby="kmi-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="kmi-title" className="font-display text-xl font-medium">KMI-30 Shariah index</h2>
          {last != null && (
            <p className="mt-1 text-sm text-white/60">
              <span className="text-white">{last.toLocaleString('en-PK', { maximumFractionDigits: 0 })}</span>
              <span className={`ml-2 ${change >= 0 ? 'text-[#4ADE9B]' : 'text-[#FF7A7A]'}`}>
                {change >= 0 ? '▲' : '▼'} {formatPct(change)}
              </span>
              <span className="ml-1">over {range}</span>
            </p>
          )}
        </div>
        <div className="pill-group bg-white/[0.08]" role="group" aria-label="Chart range">
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRange(r.key)}
              aria-pressed={range === r.key}
              className={`pill ${range === r.key ? 'bg-white text-frame' : 'text-white/70 hover:text-white'}`}
            >
              {r.key}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4">
        {error ? (
          <p className="py-24 text-center text-sm text-white/60">Index history is unavailable right now.</p>
        ) : points.length > 1 ? (
          <AreaChart
            points={points}
            height={250}
            label="KMI-30 index"
            formatValue={(v) => v.toLocaleString('en-PK', { maximumFractionDigits: 0 })}
          />
        ) : (
          <div className="h-[250px]" />
        )}
      </div>
    </section>
  );
}

function PortfolioPanel({ stats, onAdd }) {
  const parts = ['halal', 'doubtful', 'haram'].map((key) => ({
    key,
    label: STATUS[key].label,
    value: stats.byStatus[key].value,
    count: stats.byStatus[key].count,
    color: STATUS[key].hex,
  }));

  return (
    <section className="panel flex h-full flex-col p-5 sm:p-6" aria-labelledby="portfolio-title">
      <div className="flex items-center justify-between">
        <h2 id="portfolio-title" className="font-display text-lg font-medium">My portfolio</h2>
        <Button size="sm" onClick={onAdd}><Plus /> Add holding</Button>
      </div>

      <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="figure text-[44px] leading-none font-medium"><CountUp value={stats.total} format={formatPKR} duration={1400} /></p>
        <p className={`text-sm ${stats.gain >= 0 ? 'text-gain' : 'text-loss'}`}>{formatPct(stats.gainPct)} all time</p>
      </div>

      <h3 className="mt-8 text-sm font-medium">Value by Shariah status</h3>
      <SegmentedBar className="mt-3" parts={parts} formatValue={formatPKR} label="Portfolio value by Shariah status" />
      <ul className="mt-4 space-y-3">
        {parts.map((p) => {
          const Icon = STATUS[p.key].icon;
          return (
            <li key={p.key} className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <Icon size={15} style={{ color: p.color }} aria-hidden="true" />
                {p.label}
                <span className="text-xs text-muted-foreground">
                  {stats.total ? Math.round((p.value / stats.total) * 100) : 0}%, {p.count} {p.count === 1 ? 'stock' : 'stocks'}
                </span>
              </span>
              <span className="font-medium">{formatPKR(p.value)}</span>
            </li>
          );
        })}
      </ul>

      <dl className="mt-8 grid grid-cols-3 gap-3 border-t border-border pt-6">
        {[
          ['Invested', formatPKR(stats.invested)],
          ['Unrealised', formatSignedPKR(stats.gain)],
          ['Holdings', stats.count],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="mt-1 text-sm font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-auto pt-8">
        <Button asChild className="h-12 w-full text-[15px]">
          <Link to="/portfolio">Manage portfolio</Link>
        </Button>
      </div>
    </section>
  );
}

function SectorMix({ holdings, total }) {
  const sectors = useMemo(() => {
    const map = {};
    for (const h of holdings) map[h.sector || 'Other'] = (map[h.sector || 'Other'] || 0) + toNumber(h.currentValue);
    return Object.entries(map)
      .map(([label, value]) => ({ label, value, color: sectorColor(label) }))
      .sort((a, b) => b.value - a.value);
  }, [holdings]);

  return (
    <section className="panel p-5 sm:p-6" aria-labelledby="sector-title">
      <h2 id="sector-title" className="font-display text-lg font-medium">Sector mix</h2>
      <p className="mt-1 text-sm text-muted-foreground">{sectors.length} sectors across {holdings.length} holdings</p>
      <SegmentedBar className="mt-5" parts={sectors} formatValue={formatPKR} label="Portfolio value by sector" />
      <ul className="mt-5 space-y-3">
        {sectors.map((s) => (
          <li key={s.label} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} aria-hidden="true" />
              {s.label}
              <span className="text-xs text-muted-foreground">{total ? ((s.value / total) * 100).toFixed(0) : 0}%</span>
            </span>
            <span className="font-medium">{formatPKR(s.value)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MoverCard({ quote: q, hidden = false }) {
  const up = q.changePercent >= 0;
  return (
    <li aria-hidden={hidden || undefined} className="min-w-0 shrink-0 basis-[calc(50%-6px)]">
      <Link
        to={`/shariah?symbol=${q.symbol}`}
        tabIndex={hidden ? -1 : undefined}
        aria-label={`${q.symbol}, ${formatPrice(q.price)} rupees, ${formatPct(q.changePercent)} today. See its KMI screening.`}
        className="mover-card panel-dark block rounded-[22px] p-4 ring-1 ring-white/[0.06]"
      >
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-semibold">{q.symbol.slice(0, 2)}</span>
          <div className="min-w-0">
            <p className="text-sm font-medium">{q.symbol}</p>
            <p className="truncate text-[11px] text-white/55">{q.name}</p>
          </div>
        </div>
        <Sparkline data={q.sparkline} width={160} height={72} fluid className="mt-5" colors={{ up: 'var(--coral)', down: 'var(--coral)' }} />
        <p className="mt-1 text-[10px] text-white/40">30 days</p>
        <p className="figure mt-2 text-2xl font-medium">{formatPrice(q.price)}</p>
        <p className={`text-xs ${up ? 'text-[#4ADE9B]' : 'text-[#FF7A7A]'}`}>
          {up ? '▲' : '▼'} {formatPct(q.changePercent)} today
        </p>
      </Link>
    </li>
  );
}

const ADVANCE_MS = 3200;
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Two cards in view; every few seconds it snaps one card along. The first two cards are
 * repeated at the end so the loop wraps without a visible jump. Pauses on hover and focus.
 */
function Trending({ quotes }) {
  const trending = useMemo(
    () => [...quotes].sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent)).slice(0, 6),
    [quotes]
  );
  const breadth = {
    up: quotes.filter((q) => q.changePercent > 0).length,
    down: quotes.filter((q) => q.changePercent < 0).length,
  };
  const count = trending.length;
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || count < 3 || reducedMotion()) return undefined;
    const id = setInterval(() => setIndex((i) => i + 1), ADVANCE_MS);
    return () => clearInterval(id);
  }, [paused, count]);

  // After sliding onto the repeated cards, jump back to the real first card without animating.
  const onTransitionEnd = () => {
    if (index >= count) {
      setAnimate(false);
      setIndex(0);
      requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
    }
  };

  const active = count ? index % count : 0;
  const slides = count > 2 ? [...trending, ...trending.slice(0, 2)] : trending;

  return (
    <section className="panel flex min-w-0 flex-col p-5 pb-2 sm:p-6 sm:pb-3" aria-labelledby="trending-title">
      <div className="flex items-center justify-between">
        <h2 id="trending-title" className="font-display text-lg font-medium">Biggest moves today</h2>
        <Link to="/markets" className="text-sm text-muted-foreground hover:text-foreground">View all</Link>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        <span className="text-gain">{breadth.up} rising</span>, <span className="text-loss">{breadth.down} falling</span> across {quotes.length} PSX stocks
      </p>
      <SegmentedBar
        className="mt-4"
        parts={[
          { label: 'Rising', value: breadth.up, color: 'var(--gain)' },
          { label: 'Falling', value: breadth.down, color: 'var(--loss)' },
        ]}
        label="Stocks rising and falling today"
      />

      {count > 2 && (
        <div className="mt-5 flex justify-end gap-1.5" role="group" aria-label="Choose a card">
          {trending.map((q, i) => (
            <button
              key={q.symbol}
              type="button"
              onClick={() => { setAnimate(true); setIndex(i); }}
              aria-label={`Show ${q.symbol}`}
              aria-current={active === i || undefined}
              className={`h-1.5 rounded-full transition-all ${active === i ? 'w-5 bg-frame' : 'w-1.5 bg-border hover:bg-muted-foreground'}`}
            />
          ))}
        </div>
      )}

      <div
        className="mt-auto overflow-x-hidden pb-5 pt-4"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        <ul
          className={`flex gap-3 ${animate ? 'transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none' : ''}`}
          style={{ transform: `translateX(calc(${index} * (-50% - 6px)))` }}
          onTransitionEnd={onTransitionEnd}
        >
          {slides.map((q, i) => <MoverCard key={`${q.symbol}-${i}`} quote={q} hidden={i >= count} />)}
        </ul>
      </div>
    </section>
  );
}

function TopHoldings({ holdings }) {
  return (
    <section className="panel p-5 sm:p-6" aria-labelledby="holdings-title">
      <div className="flex items-center justify-between">
        <h2 id="holdings-title" className="font-display text-lg font-medium">Largest holdings</h2>
        <Link to="/portfolio" className="text-sm text-muted-foreground hover:text-foreground">View all</Link>
      </div>
      {holdings.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">
          No holdings yet. <Link to="/portfolio" state={{ addHolding: true }} className="font-medium text-foreground underline">Add your first stock</Link>
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {holdings.map((h) => {
            const pct = toNumber(h.gainLossPercentage);
            return (
              <li key={h.id} className="flex items-center gap-3 py-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-frame text-xs font-semibold text-white">
                  {h.symbol.slice(0, 2)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{h.symbol}</p>
                  <StatusBadge status={h.shariahStatus} className="mt-0.5" />
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{formatPKR(h.currentValue)}</p>
                  <p className={`text-xs ${pct >= 0 ? 'text-gain' : 'text-loss'}`}>{formatPct(pct)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { portfolio, holdings, loading, error, reload } = usePortfolio();
  const { quotes } = useQuotes();
  const [purification, setPurification] = useState(null);

  useEffect(() => {
    if (!portfolio) return;
    calculatePurification(portfolio.id)
      .then((res) => setPurification(res.data))
      .catch(() => setPurification(null));
  }, [portfolio]);

  const stats = useMemo(() => {
    const total = holdings.reduce((sum, h) => sum + toNumber(h.currentValue), 0);
    const invested = holdings.reduce((sum, h) => sum + toNumber(h.investedAmount), 0);
    const byStatus = { halal: { value: 0, count: 0 }, doubtful: { value: 0, count: 0 }, haram: { value: 0, count: 0 } };
    for (const h of holdings) {
      const k = statusKey(h.shariahStatus);
      byStatus[k].value += toNumber(h.currentValue);
      byStatus[k].count += 1;
    }
    return {
      total,
      invested,
      count: holdings.length,
      gain: total - invested,
      gainPct: invested ? ((total - invested) / invested) * 100 : 0,
      halalPct: total ? (byStatus.halal.value / total) * 100 : 0,
      byStatus,
      top: [...holdings].sort((a, b) => toNumber(b.currentValue) - toNumber(a.currentValue)).slice(0, 5),
    };
  }, [holdings]);

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const addHolding = () => navigate('/portfolio', { state: { addHolding: true } });

  return (
    <div className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:px-8">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatTile icon={TrendingUp} title="Total return">
              <span className={`figure text-3xl font-medium ${stats.gain >= 0 ? '' : 'text-loss'}`}><CountUp value={stats.gain} format={formatSignedPKR} /></span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium text-white ${stats.gain >= 0 ? 'bg-gain' : 'bg-loss'}`}>
                {formatPct(stats.gainPct)}
              </span>
            </StatTile>
            <StatTile icon={Percent} title="Halal share">
              <span className="figure text-3xl font-medium"><CountUp value={stats.halalPct} format={(v) => `${v.toFixed(1)}%`} /></span>
              <span className="text-sm text-muted-foreground">of value</span>
            </StatTile>
            <StatTile icon={HandCoins} title="Purification due">
              <span className="figure text-3xl font-medium"><CountUp value={purification?.totalPurification} format={formatPKR} /></span>
              <span className="text-sm text-muted-foreground">for {purification?.year ?? new Date().getFullYear()}</span>
            </StatTile>
          </div>
          <IndexPanel />
        </div>

        <div className="xl:col-span-4">
          <PortfolioPanel stats={stats} onAdd={addHolding} />
        </div>

        <div className="grid grid-cols-1 gap-4 xl:col-span-12 lg:grid-cols-3">
          <SectorMix holdings={holdings} total={stats.total} />
          <Trending quotes={quotes} />
          <TopHoldings holdings={stats.top} />
        </div>
      </div>
    </div>
  );
}
