import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowDown, ArrowUp, Download, Loader2, Plus, Search, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { PageLoader, ErrorState } from '@/components/StateViews';
import { SegmentedBar, Sparkline } from '@/components/charts';
import StatusBadge from '@/components/StatusBadge';
import SymbolCombobox from '@/components/SymbolCombobox';
import CountUp from '@/components/CountUp';
import usePortfolio from '@/hooks/usePortfolio';
import useQuotes from '@/hooks/useQuotes';
import { addHolding, deleteHolding } from '@/api/portfolio';
import { getQuote } from '@/api/market';
import { exportCsv, exportPdf } from '@/api/exportApi';
import { formatPKR, formatPct, formatPrice, formatSignedPKR, toNumber } from '@/lib/format';
import { STATUS, sectorColor, statusKey } from '@/lib/status';

const COLUMNS = [
  { key: 'symbol', label: 'Stock', align: 'left' },
  { key: 'shares', label: 'Shares', align: 'right' },
  { key: 'avgCost', label: 'Avg cost', align: 'right', className: 'hidden lg:table-cell' },
  { key: 'currentPrice', label: 'Price', align: 'right', className: 'hidden md:table-cell' },
  { key: 'trend', label: '30 days', align: 'right', sortable: false, className: 'hidden xl:table-cell' },
  { key: 'value', label: 'Value', align: 'right' },
  { key: 'pnl', label: 'P&L', align: 'right' },
  { key: 'status', label: 'Shariah', align: 'left', className: 'hidden sm:table-cell' },
];

function HoldingsRow({ holding, spark, onDelete, deleting }) {
  const pnl = toNumber(holding.gainLoss);
  const pnlPct = toNumber(holding.gainLossPercentage);
  const tone = pnl >= 0 ? 'text-gain' : 'text-loss';

  return (
    <tr className="group hover:bg-muted/50 whitespace-nowrap">
      <td className="px-5 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-frame text-[11px] font-semibold text-white">
            {holding.symbol.substring(0, 2)}
          </span>
          <div className="min-w-0">
            <p className="font-medium">{holding.symbol}</p>
            <p className="max-w-[7.5rem] truncate text-xs text-muted-foreground sm:max-w-[12rem]">{holding.companyName}</p>
          </div>
        </div>
      </td>
      <td className="px-5 py-3 text-right sm:px-6">{toNumber(holding.shares).toLocaleString()}</td>
      <td className="hidden px-5 py-3 text-right text-muted-foreground lg:table-cell sm:px-6">{formatPrice(holding.avgCost)}</td>
      <td className="hidden px-5 py-3 text-right md:table-cell sm:px-6">{formatPrice(holding.currentPrice)}</td>
      <td className="hidden px-5 py-3 xl:table-cell sm:px-6"><Sparkline data={spark} width={96} height={28} className="ml-auto" /></td>
      <td className="px-5 py-3 text-right font-medium sm:px-6">{formatPKR(holding.currentValue)}</td>
      <td className={`px-5 py-3 text-right sm:px-6 ${tone}`}>
        {formatSignedPKR(pnl)}
        <span className="block text-xs">{formatPct(pnlPct)}</span>
      </td>
      <td className="hidden px-5 py-3 sm:table-cell sm:px-6"><StatusBadge status={holding.shariahStatus} /></td>
      <td className="px-3 py-3 text-right">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onDelete(holding)}
          disabled={deleting}
          aria-label={`Remove ${holding.symbol}`}
          className="h-8 w-8 text-muted-foreground hover:bg-loss/10 hover:text-loss sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
        >
          {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
        </Button>
      </td>
    </tr>
  );
}

function Legend({ parts, withIcon, total }) {
  return (
    <ul className="mt-4 space-y-2.5">
      {parts.map((p) => {
        const Icon = withIcon ? STATUS[p.key].icon : null;
        return (
          <li key={p.key} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2">
              {Icon ? <Icon size={14} style={{ color: p.color }} aria-hidden="true" /> : <span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} aria-hidden="true" />}
              {p.label}
            </span>
            <span className="text-muted-foreground">{total ? ((p.value / total) * 100).toFixed(1) : 0}%</span>
          </li>
        );
      })}
    </ul>
  );
}

function Allocation({ holdings, total }) {
  const byStatus = ['halal', 'doubtful', 'haram'].map((key) => ({
    key,
    label: STATUS[key].label,
    color: STATUS[key].hex,
    value: holdings.filter((h) => statusKey(h.shariahStatus) === key).reduce((acc, h) => acc + toNumber(h.currentValue), 0),
  }));
  const sectorMap = {};
  for (const h of holdings) sectorMap[h.sector || 'Other'] = (sectorMap[h.sector || 'Other'] || 0) + toNumber(h.currentValue);
  const sectors = Object.entries(sectorMap)
    .map(([label, value]) => ({ key: label, label, value, color: sectorColor(label) }))
    .sort((a, b) => b.value - a.value);

  return (
    <section className="panel p-5 sm:p-6" aria-labelledby="allocation-title">
      <h2 id="allocation-title" className="font-display text-lg font-medium">Allocation</h2>
      <div className="grid gap-x-10 md:grid-cols-2 2xl:grid-cols-1">
      <div>
      <h3 className="mt-6 text-sm font-medium">By Shariah status</h3>
      <SegmentedBar className="mt-3" parts={byStatus} formatValue={formatPKR} label="Value by Shariah status" />
      <Legend parts={byStatus} withIcon total={total} />
      </div>
      <div>
      <h3 className="mt-6 text-sm font-medium 2xl:mt-8">By sector</h3>
      <SegmentedBar className="mt-3" parts={sectors} formatValue={formatPKR} label="Value by sector" />
      <Legend parts={sectors} total={total} />
      </div>
      </div>
    </section>
  );
}

const EMPTY_FORM = { symbol: '', shares: '', avgCost: '', currentPrice: '' };

function AddHoldingDialog({ open, onOpenChange, portfolioId, onAdded }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  // Prefill the market price once a known ticker is entered.
  const lookupPrice = async () => {
    const symbol = form.symbol.trim().toUpperCase();
    if (!symbol || form.currentPrice) return;
    try {
      const { data } = await getQuote(symbol);
      if (data.price) setForm((f) => ({ ...f, currentPrice: String(data.price) }));
    } catch {
      // Unknown to the demo price feed; the user can type the price manually.
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await addHolding(portfolioId, {
        symbol: form.symbol.trim().toUpperCase(),
        shares: Number(form.shares),
        avgCost: Number(form.avgCost),
        currentPrice: Number(form.currentPrice || form.avgCost),
      });
      setForm(EMPTY_FORM);
      onOpenChange(false);
      onAdded();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add holding</DialogTitle>
          <DialogDescription>
            Enter a PSX ticker. Its Shariah status is looked up automatically.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="symbol">Symbol</Label>
            <SymbolCombobox
              id="symbol"
              placeholder="Search a ticker or company, e.g. Lucky"
              value={form.symbol}
              onChange={update('symbol')}
              onBlur={lookupPrice}
              onPick={(q) => setForm((f) => ({ ...f, symbol: q.symbol, currentPrice: String(q.price) }))}
              required
              autoFocus
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="shares">Shares</Label>
              <Input id="shares" type="number" min="0" step="any" value={form.shares} onChange={update('shares')} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="avgCost">Avg cost (Rs)</Label>
              <Input id="avgCost" type="number" min="0" step="any" value={form.avgCost} onChange={update('avgCost')} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="currentPrice">Price (Rs)</Label>
              <Input id="currentPrice" type="number" min="0" step="any" value={form.currentPrice} onChange={update('currentPrice')} placeholder="auto" />
            </div>
          </div>
          {error && <p role="alert" className="text-sm text-loss">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 size={16} className="animate-spin mr-2" />} Add holding
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Portfolio() {
  const location = useLocation();
  const { portfolio, holdings, loading, error, reload } = usePortfolio();
  const { quotes } = useQuotes();
  const sparkBySymbol = useMemo(() => Object.fromEntries(quotes.map((q) => [q.symbol, q.sparkline])), [quotes]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('symbol');
  const [sortOrder, setSortOrder] = useState('asc');
  const [dialogOpen, setDialogOpen] = useState(Boolean(location.state?.addHolding));
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState('');

  const totals = useMemo(() => {
    const value = holdings.reduce((acc, h) => acc + toNumber(h.currentValue), 0);
    const cost = holdings.reduce((acc, h) => acc + toNumber(h.investedAmount), 0);
    const halal = holdings.filter((h) => h.shariahStatus === 'Halal');
    return {
      value,
      gain: value - cost,
      gainPct: cost ? ((value - cost) / cost) * 100 : 0,
      halalPct: value ? (halal.reduce((acc, h) => acc + toNumber(h.currentValue), 0) / value) * 100 : 0,
      halalCount: halal.length,
    };
  }, [holdings]);

  const filteredHoldings = useMemo(() => {
    const term = searchTerm.toLowerCase();
    const sortValue = (h) => {
      if (sortBy === 'value') return toNumber(h.currentValue);
      if (sortBy === 'pnl') return toNumber(h.gainLoss);
      if (sortBy === 'shares') return toNumber(h.shares);
      if (sortBy === 'avgCost' || sortBy === 'currentPrice') return toNumber(h[sortBy]);
      if (sortBy === 'status') return statusKey(h.shariahStatus);
      return h[sortBy];
    };
    return holdings
      .filter((h) => h.symbol.toLowerCase().includes(term) || (h.companyName || '').toLowerCase().includes(term))
      .sort((a, b) => {
        const [va, vb] = [sortValue(a), sortValue(b)];
        const cmp = typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb));
        return sortOrder === 'asc' ? cmp : -cmp;
      });
  }, [holdings, searchTerm, sortBy, sortOrder]);

  const handleDelete = async (holding) => {
    if (!window.confirm(`Remove ${holding.symbol} from your portfolio?`)) return;
    setActionError('');
    setDeletingId(holding.id);
    try {
      await deleteHolding(portfolio.id, holding.id);
      await reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const handleExport = async (fn) => {
    setActionError('');
    try {
      await fn(portfolio.id);
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleSort = (field) => {
    if (sortBy === field) setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  if (loading && !portfolio) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  // Day change at live prices: shares x today's move per share.
  const changeBySymbol = Object.fromEntries(quotes.map((q) => [q.symbol, q.change]));
  const todayChange = holdings.reduce((acc, h) => acc + toNumber(h.shares) * toNumber(changeBySymbol[h.symbol]), 0);

  const stats = [
    { label: 'Market value', value: <CountUp value={totals.value} format={formatPKR} /> },
    { label: 'Total P&L', value: <span className={totals.gain >= 0 ? 'text-gain' : 'text-loss'}>{formatSignedPKR(totals.gain)}</span>, note: formatPct(totals.gainPct) },
    { label: 'Halal share', value: <CountUp value={totals.halalPct} format={(v) => `${v.toFixed(1)}%`} />, note: `${totals.halalCount} of ${holdings.length} holdings` },
    { label: "Today's change", value: <span className={todayChange >= 0 ? 'text-gain' : 'text-loss'}>{formatSignedPKR(todayChange)}</span>, note: 'at live prices' },
  ];

  return (
    <div className="mx-auto max-w-[1500px] space-y-4 p-4 sm:p-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-xl font-medium">{portfolio.name}</h2>
          {portfolio.description && <p className="mt-1 text-sm text-muted-foreground">{portfolio.description}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => handleExport(exportCsv)} disabled={!holdings.length}>
            <Download /> CSV
          </Button>
          <Button variant="outline" onClick={() => handleExport(exportPdf)} disabled={!holdings.length}>
            <Download /> PDF report
          </Button>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus /> Add holding
          </Button>
        </div>
      </div>

      {actionError && <p role="alert" className="text-sm text-loss">{actionError}</p>}

      <dl className="panel grid grid-cols-2 lg:grid-cols-4 lg:divide-x divide-border">
        {stats.map((s) => (
          <div key={s.label} className="p-5">
            <dt className="text-sm text-muted-foreground">{s.label}</dt>
            <dd className="mt-2 flex flex-wrap items-baseline gap-x-2">
              <span className="figure text-2xl sm:text-[28px] font-medium">{s.value}</span>
              {s.note && <span className="text-xs text-muted-foreground">{s.note}</span>}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 2xl:grid-cols-12">
        <section className="panel min-w-0 2xl:col-span-8" aria-labelledby="holdings-title">
          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <h2 id="holdings-title" className="font-display text-lg font-medium">
              Holdings <span className="text-muted-foreground font-normal">{holdings.length}</span>
            </h2>
            <div className="relative sm:w-72">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                type="text"
                placeholder="Search symbol or company"
                aria-label="Search holdings"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-9 w-full rounded-full bg-muted pl-9 pr-9 text-sm placeholder:text-muted-foreground focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring/40"
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-label="Clear search">
                  <X size={15} />
                </button>
              )}
            </div>
          </div>

          {holdings.length === 0 ? (
            <div className="space-y-4 border-t border-border px-6 py-16 text-center">
              <p className="text-muted-foreground">Your portfolio is empty. Add a PSX stock to see its value and Shariah status.</p>
              <Button onClick={() => setDialogOpen(true)}><Plus /> Add holding</Button>
            </div>
          ) : (
            <div className="relative overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-y border-border bg-muted/60 text-xs text-muted-foreground">
                    {COLUMNS.map((c) => {
                      const active = sortBy === c.key;
                      const Arrow = sortOrder === 'asc' ? ArrowUp : ArrowDown;
                      return (
                        <th
                          key={c.key}
                          scope="col"
                          aria-sort={active ? (sortOrder === 'asc' ? 'ascending' : 'descending') : undefined}
                          className={`whitespace-nowrap px-5 py-2.5 font-medium sm:px-6 ${c.align === 'right' ? 'text-right' : 'text-left'} ${c.className ?? ''}`}
                        >
                          {c.sortable === false ? c.label : (
                            <button type="button" onClick={() => handleSort(c.key)} className={`inline-flex items-center gap-1 hover:text-foreground ${active ? 'text-foreground' : ''}`}>
                              {c.label}
                              {active && <Arrow size={12} aria-hidden="true" />}
                            </button>
                          )}
                        </th>
                      );
                    })}
                    <th scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredHoldings.map((holding) => (
                    <HoldingsRow
                      key={holding.id}
                      holding={holding}
                      spark={sparkBySymbol[holding.symbol]}
                      onDelete={handleDelete}
                      deleting={deletingId === holding.id}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="2xl:col-span-4">
          <Allocation holdings={holdings} total={totals.value} />
        </div>
      </div>

      <AddHoldingDialog open={dialogOpen} onOpenChange={setDialogOpen} portfolioId={portfolio.id} onAdded={reload} />
    </div>
  );
}
