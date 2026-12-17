import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Search } from 'lucide-react';

import { PageLoader, ErrorState } from '@/components/StateViews';
import { Sparkline } from '@/components/charts';
import StatusBadge from '@/components/StatusBadge';
import useQuotes from '@/hooks/useQuotes';
import { formatCompact, formatPct, formatPrice } from '@/lib/format';
import { statusKey } from '@/lib/status';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'halal', label: 'Halal' },
  { key: 'doubtful', label: 'Doubtful' },
  { key: 'haram', label: 'Haram' },
];

const COLUMNS = [
  { key: 'symbol', label: 'Stock', align: 'left' },
  { key: 'price', label: 'Price (Rs)', align: 'right' },
  { key: 'changePercent', label: 'Today', align: 'right' },
  { key: 'volume', label: 'Volume', align: 'right', className: 'hidden md:table-cell' },
  { key: 'trend', label: '30 days', align: 'right', sortable: false, className: 'hidden lg:table-cell' },
  { key: 'status', label: 'Shariah', align: 'left', className: 'hidden sm:table-cell' },
];

function Summary({ quotes }) {
  const up = quotes.filter((q) => q.changePercent > 0).length;
  const down = quotes.filter((q) => q.changePercent < 0).length;
  const halal = quotes.filter((q) => statusKey(q.shariahStatus) === 'halal').length;
  const best = [...quotes].sort((a, b) => b.changePercent - a.changePercent)[0];
  const items = [
    { label: 'Listed in HisaabAI', value: quotes.length },
    { label: 'Pass KMI screening', value: `${halal} of ${quotes.length}` },
    { label: 'Rising / falling today', value: <><span className="text-gain">{up}</span> / <span className="text-loss">{down}</span></> },
    { label: 'Best performer', value: best ? <>{best.symbol} <span className="text-gain text-base">{formatPct(best.changePercent)}</span></> : '–' },
  ];
  return (
    <dl className="panel grid grid-cols-2 lg:grid-cols-4 divide-border lg:divide-x">
      {items.map((it) => (
        <div key={it.label} className="p-5">
          <dt className="text-sm text-muted-foreground">{it.label}</dt>
          <dd className="figure mt-2 text-2xl font-medium">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function Markets() {
  const { quotes, loading, error } = useQuotes();
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ key: 'volume', dir: 'desc' });

  const counts = useMemo(() => {
    const c = { all: quotes.length, halal: 0, doubtful: 0, haram: 0 };
    for (const q of quotes) c[statusKey(q.shariahStatus)] += 1;
    return c;
  }, [quotes]);

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    const value = (q) => (sort.key === 'status' ? statusKey(q.shariahStatus) : q[sort.key]);
    return quotes
      .filter((q) => filter === 'all' || statusKey(q.shariahStatus) === filter)
      .filter((q) => !term || q.symbol.toLowerCase().includes(term) || q.name.toLowerCase().includes(term) || q.sector.toLowerCase().includes(term))
      .sort((a, b) => {
        const [va, vb] = [value(a), value(b)];
        const cmp = typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb));
        return sort.dir === 'asc' ? cmp : -cmp;
      });
  }, [quotes, filter, query, sort]);

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} />;

  const toggleSort = (key) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'symbol' ? 'asc' : 'desc' }));

  return (
    <div className="mx-auto max-w-[1500px] space-y-4 p-4 sm:p-6 lg:px-8">
      <Summary quotes={quotes} />

      <section className="panel" aria-labelledby="markets-title">
        <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 id="markets-title" className="font-display text-lg font-medium">PSX stocks</h2>
            <p className="mt-1 text-sm text-muted-foreground">Demo price feed with each company&apos;s KMI screening result.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="pill-group bg-muted" role="group" aria-label="Filter by Shariah status">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  aria-pressed={filter === f.key}
                  onClick={() => setFilter(f.key)}
                  className={`pill ${filter === f.key ? 'bg-frame text-white' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  {f.label} <span className="opacity-60">{counts[f.key]}</span>
                </button>
              ))}
            </div>
            <div className="relative">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Symbol, company or sector"
                aria-label="Search stocks"
                className="h-9 w-full rounded-full bg-muted pl-9 pr-4 text-sm placeholder:text-muted-foreground focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring/40 sm:w-60"
              />
            </div>
          </div>
        </div>

        <div className="relative overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-y border-border bg-muted/60 text-xs text-muted-foreground">
                {COLUMNS.map((c) => {
                  const active = sort.key === c.key;
                  const Arrow = sort.dir === 'asc' ? ArrowUp : ArrowDown;
                  return (
                    <th
                      key={c.key}
                      scope="col"
                      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                      className={`whitespace-nowrap px-5 py-2.5 font-medium sm:px-6 ${c.align === 'right' ? 'text-right' : 'text-left'} ${c.className ?? ''}`}
                    >
                      {c.sortable === false ? c.label : (
                        <button type="button" onClick={() => toggleSort(c.key)} className={`inline-flex items-center gap-1 hover:text-foreground ${active ? 'text-foreground' : ''}`}>
                          {c.label}
                          {active && <Arrow size={12} aria-hidden="true" />}
                        </button>
                      )}
                    </th>
                  );
                })}
                <th scope="col" className="hidden px-5 py-2.5 sm:table-cell sm:px-6"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((q) => {
                const up = q.changePercent >= 0;
                return (
                  <tr key={q.symbol} className="hover:bg-muted/50">
                    <td className="px-5 py-3 sm:px-6">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-frame text-[11px] font-semibold text-white">{q.symbol.slice(0, 2)}</span>
                        <div className="min-w-0">
                          <p className="font-medium">{q.symbol}</p>
                          <p className="max-w-[7.5rem] truncate text-xs text-muted-foreground sm:max-w-[14rem]">{q.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right font-medium sm:px-6">{formatPrice(q.price)}</td>
                    <td className={`px-5 py-3 text-right sm:px-6 ${up ? 'text-gain' : 'text-loss'}`}>
                      {up ? '+' : ''}{formatPrice(q.change)}
                      <span className="block text-xs">{formatPct(q.changePercent)}</span>
                    </td>
                    <td className="hidden px-5 py-3 text-right text-muted-foreground md:table-cell sm:px-6">{formatCompact(q.volume)}</td>
                    <td className="hidden px-5 py-3 lg:table-cell sm:px-6">
                      <Sparkline data={q.sparkline} width={110} height={32} className="ml-auto" />
                    </td>
                    <td className="hidden px-5 py-3 sm:table-cell sm:px-6"><StatusBadge status={q.shariahStatus} /></td>
                    <td className="hidden px-5 py-3 text-right sm:table-cell sm:px-6">
                      <Link
                        to={`/shariah?symbol=${q.symbol}`}
                        className="rounded-full border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                        aria-label={`See the KMI screening for ${q.symbol}`}
                      >
                        Screening
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="px-6 py-12 text-center text-muted-foreground">
                    No stocks match &ldquo;{query}&rdquo;. Clear the search or pick another filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
