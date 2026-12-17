import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  TrendingUp, TrendingDown, ShieldCheck, Wallet, DollarSign,
  Plus, Download, Search, Trash2, PieChart, X, Loader2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { PageLoader, ErrorState } from '@/components/StateViews';
import usePortfolio from '@/hooks/usePortfolio';
import { addHolding, deleteHolding } from '@/api/portfolio';
import { getQuote } from '@/api/market';
import { exportCsv, exportPdf } from '@/api/exportApi';
import { formatPKR, formatPct, toNumber } from '@/lib/format';

// Fixed status colors, independent of the brand palette.
const STATUS_STYLE = {
  Halal: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  Doubtful: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  Haram: 'bg-red-500/15 text-red-400 border-red-500/30',
};

function StatCard({ title, value, subValue, change, trend, icon }) {
  return (
    <Card className="hover-lift transition-all">
      <CardContent className="p-6">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-3xl font-bold font-mono mt-2">{value}</p>
            {subValue && <p className="text-sm text-muted-foreground mt-1">{subValue}</p>}
          </div>
          <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center">{icon}</div>
        </div>
        {change && (
          <div className={`flex items-center gap-1.5 mt-4 text-sm font-medium ${trend === 'up' ? 'text-emerald-400' : 'text-red-400'}`}>
            {trend === 'up' ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            {change}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function HoldingsRow({ holding, onDelete, deleting }) {
  const pnl = toNumber(holding.gainLoss);
  const pnlPct = toNumber(holding.gainLossPercentage);

  return (
    <tr className="border-b border-border/60 hover:bg-muted/50 transition-colors group whitespace-nowrap">
      <td className="p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-pink/20 flex items-center justify-center font-mono font-bold">
            {holding.symbol.substring(0, 2)}
          </div>
          <div>
            <p className="font-semibold font-mono">{holding.symbol}</p>
            <p className="text-xs text-muted-foreground line-clamp-1">{holding.companyName}</p>
          </div>
        </div>
      </td>
      <td className="p-4 font-mono">{toNumber(holding.shares).toLocaleString()}</td>
      <td className="p-4 font-mono">{formatPKR(holding.avgCost)}</td>
      <td className="p-4 font-mono">{formatPKR(holding.currentPrice)}</td>
      <td className="p-4 font-mono">{formatPKR(holding.investedAmount)}</td>
      <td className="p-4 font-mono font-semibold">{formatPKR(holding.currentValue)}</td>
      <td className={`p-4 font-medium ${pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
        {pnl >= 0 ? '+' : '-'}{formatPKR(Math.abs(pnl))}
      </td>
      <td className={`p-4 font-medium ${pnlPct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{formatPct(pnlPct)}</td>
      <td className="p-4">
        <Badge variant="outline" className={STATUS_STYLE[holding.shariahStatus] || STATUS_STYLE.Doubtful}>{holding.shariahStatus}</Badge>
      </td>
      <td className="p-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onDelete(holding)}
          disabled={deleting}
          aria-label={`Delete ${holding.symbol}`}
          className="h-8 w-8 text-red-400 hover:bg-red-500/10 opacity-60 group-hover:opacity-100"
        >
          {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
        </Button>
      </td>
    </tr>
  );
}

function AssetAllocation({ holdings }) {
  const totalValue = holdings.reduce((sum, h) => sum + toNumber(h.currentValue), 0);
  const halalValue = holdings
    .filter((h) => h.shariahStatus === 'Halal')
    .reduce((sum, h) => sum + toNumber(h.currentValue), 0);
  const halalPercent = totalValue ? (halalValue / totalValue) * 100 : 0;

  const sectorMap = holdings.reduce((acc, h) => {
    const sector = h.sector || 'Other';
    acc[sector] = (acc[sector] || 0) + toNumber(h.currentValue);
    return acc;
  }, {});
  const sectors = Object.entries(sectorMap)
    .map(([name, value]) => ({ name, value, percent: totalValue ? (value / totalValue) * 100 : 0 }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="space-y-8">
      <div className="flex justify-center py-4">
        <div className="relative w-52 h-52">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="85" stroke="rgba(255,255,255,0.08)" strokeWidth="22" fill="none" />
            <circle
              cx="100" cy="100" r="85"
              stroke="#E17564"
              strokeWidth="22"
              fill="none"
              strokeDasharray={`${(halalPercent / 100) * 534} 534`}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center text-center">
            <div>
              <p className="text-5xl font-bold text-primary">{halalPercent.toFixed(0)}%</p>
              <p className="text-sm text-muted-foreground">Halal</p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {sectors.map((sector) => (
          <div key={sector.name}>
            <div className="flex justify-between text-sm mb-1.5">
              <span>{sector.name}</span>
              <span className="font-mono">{sector.percent.toFixed(1)}%</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-crimson via-pink to-primary rounded-full"
                style={{ width: `${sector.percent}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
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
            <Input id="symbol" placeholder="e.g. ENGRO" value={form.symbol} onChange={update('symbol')} onBlur={lookupPrice} required autoFocus />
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
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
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
      dividends: holdings.reduce((acc, h) => acc + toNumber(h.currentValue) * (toNumber(h.dividendYield) / 100), 0),
    };
  }, [holdings]);

  const filteredHoldings = useMemo(() => {
    const term = searchTerm.toLowerCase();
    const sortValue = (h) => {
      if (sortBy === 'value') return toNumber(h.currentValue);
      if (sortBy === 'pnl') return toNumber(h.gainLoss);
      if (sortBy === 'shares') return toNumber(h.shares);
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

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-6 mb-10">
        <div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tighter flex items-center gap-4">
            <Wallet className="text-primary" size={40} /> {portfolio.name}
          </h1>
          <p className="text-muted-foreground text-lg mt-2">Manage your Shariah-compliant investments</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="gap-2" onClick={() => handleExport(exportCsv)} disabled={!holdings.length}>
            <Download size={16} /> CSV
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => handleExport(exportPdf)} disabled={!holdings.length}>
            <Download size={16} /> PDF
          </Button>
          <Button size="lg" className="gap-2" onClick={() => setDialogOpen(true)}>
            <Plus size={18} /> Add Holding
          </Button>
        </div>
      </div>

      {actionError && <p role="alert" className="mb-6 text-sm text-red-400">{actionError}</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <StatCard
          title="Total Value"
          value={formatPKR(totals.value)}
          change={formatPct(totals.gainPct)}
          trend={totals.gainPct >= 0 ? 'up' : 'down'}
          icon={<DollarSign size={24} />}
        />
        <StatCard
          title="Total P&L"
          value={`${totals.gain >= 0 ? '+' : '-'}${formatPKR(Math.abs(totals.gain))}`}
          change={formatPct(totals.gainPct)}
          trend={totals.gainPct >= 0 ? 'up' : 'down'}
          icon={<TrendingUp size={24} />}
        />
        <StatCard
          title="Halal Compliance"
          value={`${totals.halalPct.toFixed(0)}%`}
          subValue={`${totals.halalCount} of ${holdings.length} holdings`}
          icon={<ShieldCheck size={24} />}
        />
        <StatCard
          title="Est. Dividends"
          value={formatPKR(totals.dividends)}
          subValue="Annual, from dividend yield"
          icon={<Wallet size={24} />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row justify-between gap-4">
                <CardTitle>Holdings</CardTitle>
                <div className="relative flex-1 max-w-sm">
                  <Search size={16} className="absolute left-3 top-3 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search by symbol or company..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 bg-muted border border-transparent rounded-xl text-sm focus:outline-none focus:border-primary card-gradient-border hover-lift"
                  />
                  {searchTerm && (
                    <button onClick={() => setSearchTerm('')} className="absolute right-3 top-3" aria-label="Clear search">
                      <X size={16} />
                    </button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {holdings.length === 0 ? (
                <div className="text-center py-16 space-y-4">
                  <p className="text-muted-foreground">Your portfolio is empty.</p>
                  <Button onClick={() => setDialogOpen(true)} className="gap-2"><Plus size={16} /> Add your first holding</Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px]">
                    <thead>
                      <tr className="border-b text-left text-sm text-muted-foreground">
                        <th className="p-4 cursor-pointer hover:text-foreground" onClick={() => handleSort('symbol')}>Symbol</th>
                        <th className="p-4 cursor-pointer hover:text-foreground" onClick={() => handleSort('shares')}>Shares</th>
                        <th className="p-4">Avg Cost</th>
                        <th className="p-4">Current</th>
                        <th className="p-4">Investment</th>
                        <th className="p-4 cursor-pointer hover:text-foreground" onClick={() => handleSort('value')}>Market Value</th>
                        <th className="p-4 cursor-pointer hover:text-foreground" onClick={() => handleSort('pnl')}>P&amp;L</th>
                        <th className="p-4">P&amp;L %</th>
                        <th className="p-4">Status</th>
                        <th className="p-4"><span className="sr-only">Actions</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredHoldings.map((holding) => (
                        <HoldingsRow
                          key={holding.id}
                          holding={holding}
                          onDelete={handleDelete}
                          deleting={deletingId === holding.id}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-4">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><PieChart size={18} /> Asset Allocation</CardTitle>
            </CardHeader>
            <CardContent>
              <AssetAllocation holdings={holdings} />
            </CardContent>
          </Card>
        </div>
      </div>

      <AddHoldingDialog open={dialogOpen} onOpenChange={setDialogOpen} portfolioId={portfolio.id} onAdded={reload} />
    </div>
  );
}
