import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  TrendingUp, TrendingDown, ShieldCheck, Plus, ExternalLink, Activity,
  PieChart, Zap, Hand, Calculator, ArrowRight,
} from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageLoader, ErrorState } from '@/components/StateViews';
import { useAuth } from '@/auth/AuthContext';
import usePortfolio from '@/hooks/usePortfolio';
import { getKMI30, getKSE100, getSectors, getTopMovers } from '@/api/market';
import { calculate as calculatePurification } from '@/api/purification';
import { formatPKR, formatPct, greeting, toNumber } from '@/lib/format';

// Fixed status colors, independent of the brand palette.
const STATUS_BADGE = {
  Halal: { className: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', label: 'Halal' },
  Doubtful: { className: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30', label: 'Review' },
  Haram: { className: 'bg-red-500/15 text-red-400 border-red-500/30', label: 'Haram' },
};

function IndexChip({ index }) {
  if (!index) return null;
  const up = index.change >= 0;
  return (
    <div className="flex items-center gap-3 bg-card border border-transparent px-5 py-3 rounded-xl card-gradient-border hover-lift">
      <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
      <span className="font-mono font-medium">{index.name}</span>
      <span className="font-mono text-xl font-semibold">{index.value.toLocaleString('en-PK', { maximumFractionDigits: 0 })}</span>
      <span className={`font-mono flex items-center gap-1 ${up ? 'text-emerald-400' : 'text-red-400'}`}>
        {up ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
        {formatPct(index.changePercent)}
      </span>
    </div>
  );
}

function HoldingsRow({ holding }) {
  const change = toNumber(holding.gainLossPercentage);
  const badge = STATUS_BADGE[holding.shariahStatus] || STATUS_BADGE.Doubtful;

  return (
    <div className="flex items-center justify-between gap-4 p-4 hover:bg-white/5 rounded-2xl transition-colors">
      <div className="flex items-center gap-4 min-w-0">
        <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-primary/20 to-pink/20 flex items-center justify-center text-sm font-bold font-mono">
          {holding.symbol.slice(0, 2)}
        </div>
        <div className="min-w-0">
          <p className="font-semibold font-mono">{holding.symbol}</p>
          <p className="text-xs text-muted-foreground truncate">{holding.companyName}</p>
        </div>
      </div>

      <div className="text-right">
        <p className="font-mono">{formatPKR(holding.currentValue)}</p>
        <p className={`text-xs flex items-center justify-end gap-1 ${change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
          {change >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {formatPct(change)}
        </p>
      </div>

      <Badge variant="outline" className={`font-medium shrink-0 ${badge.className}`}>
        <ShieldCheck size={14} className="mr-1" />
        {badge.label}
      </Badge>
    </div>
  );
}

function HalalRing({ percent }) {
  const circumference = 2 * Math.PI * 56;
  return (
    <div className="relative w-40 h-40">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
        <circle cx="64" cy="64" r="56" stroke="rgba(255,255,255,0.08)" strokeWidth="14" fill="none" />
        <circle
          cx="64" cy="64" r="56"
          stroke="#E17564"
          strokeWidth="14"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-5xl font-bold text-primary">{Math.round(percent)}%</p>
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <ShieldCheck size={14} /> HALAL
        </p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { portfolio, holdings, loading, error, reload } = usePortfolio();
  const [market, setMarket] = useState({ indices: [], movers: [], sectors: [] });
  const [purification, setPurification] = useState(null);

  // Market widgets load independently so a slow feed never blocks the portfolio view.
  useEffect(() => {
    Promise.allSettled([getKSE100(), getKMI30(), getTopMovers(), getSectors()]).then(([kse, kmi, movers, sectors]) => {
      const ok = (r) => (r.status === 'fulfilled' ? r.value.data : null);
      const m = ok(movers);
      setMarket({
        indices: [ok(kse), ok(kmi)].filter(Boolean),
        movers: m ? [...m.gainers.slice(0, 3), ...m.losers.slice(0, 2)] : [],
        sectors: ok(sectors)?.sectors ?? [],
      });
    });
  }, []);

  useEffect(() => {
    if (!portfolio) return;
    calculatePurification(portfolio.id)
      .then((res) => setPurification(res.data))
      .catch(() => setPurification(null));
  }, [portfolio]);

  const stats = useMemo(() => {
    const total = holdings.reduce((sum, h) => sum + toNumber(h.currentValue), 0);
    const invested = holdings.reduce((sum, h) => sum + toNumber(h.investedAmount), 0);
    const halal = holdings.filter((h) => h.shariahStatus === 'Halal');
    const halalValue = halal.reduce((sum, h) => sum + toNumber(h.currentValue), 0);
    return {
      total,
      gain: total - invested,
      gainPct: invested ? ((total - invested) / invested) * 100 : 0,
      halalPct: total ? (halalValue / total) * 100 : 0,
      halalCount: halal.length,
      top: [...holdings].sort((a, b) => toNumber(b.currentValue) - toNumber(a.currentValue)).slice(0, 5),
    };
  }, [holdings]);

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const maxSectorMove = Math.max(1, ...market.sectors.map((s) => Math.abs(s.avgChange)));

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start gap-6 mb-10">
        <div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tighter flex items-center gap-4">
            {greeting()}, {user?.firstName} <Hand size={36} className="text-primary" />
          </h1>
          <p className="text-muted-foreground text-lg mt-2 flex items-center gap-2">
            <Zap size={18} className="text-yellow-400" />
            Your Shariah-compliant portfolio at a glance
          </p>
        </div>

        <Button size="lg" className="gap-2" onClick={() => navigate('/portfolio', { state: { addHolding: true } })}>
          <Plus size={18} /> Add Holding
        </Button>
      </div>

      {/* Index tickers */}
      <div className="flex flex-wrap gap-3 mb-8">
        {market.indices.map((index) => <IndexChip key={index.name} index={index} />)}
      </div>

      {/* Portfolio Overview */}
      <Card className="mb-8 overflow-hidden border-0 bg-gradient-to-br from-card to-card/70">
        <CardContent className="p-6 sm:p-10">
          <div className="flex flex-col lg:flex-row justify-between gap-12">
            <div>
              <p className="uppercase tracking-widest text-sm text-muted-foreground">Total Portfolio Value</p>
              <p className="text-5xl sm:text-7xl font-bold tracking-tighter mt-4">{formatPKR(stats.total)}</p>
              <p className={`text-xl sm:text-2xl mt-4 flex items-center gap-3 ${stats.gain >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {stats.gain >= 0 ? <TrendingUp size={32} /> : <TrendingDown size={32} />}
                {stats.gain >= 0 ? '+' : '-'}{formatPKR(Math.abs(stats.gain))} ({formatPct(stats.gainPct)}) all time
              </p>
            </div>

            <div className="flex items-center gap-12">
              <HalalRing percent={stats.halalPct} />
              <div className="space-y-6">
                <div>
                  <p className="text-4xl font-semibold font-mono">{holdings.length}</p>
                  <p className="text-sm text-muted-foreground">Holdings</p>
                </div>
                <div>
                  <p className="text-4xl font-semibold font-mono">{stats.halalCount}/{holdings.length}</p>
                  <p className="text-sm text-muted-foreground">Shariah Compliant</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center gap-3">
                  <TrendingUp className="text-primary" /> Top Holdings
                </CardTitle>
                <Button variant="ghost" size="sm" className="gap-2" asChild>
                  <Link to="/portfolio">View All <ExternalLink size={14} /></Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              {stats.top.length === 0 ? (
                <p className="text-sm text-muted-foreground p-4">
                  No holdings yet. <Link to="/portfolio" state={{ addHolding: true }} className="text-primary underline">Add your first stock</Link>.
                </p>
              ) : (
                stats.top.map((holding) => <HoldingsRow key={holding.id} holding={holding} />)
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <PieChart className="text-primary" /> Sector Performance Today
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {market.sectors.map((s) => (
                <div key={s.sector} className="grid grid-cols-[7rem_1fr_4rem] items-center gap-3 text-sm">
                  <span className="truncate">{s.sector}</span>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${s.avgChange >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`}
                      style={{ width: `${(Math.abs(s.avgChange) / maxSectorMove) * 100}%` }}
                    />
                  </div>
                  <span className={`font-mono text-right ${s.avgChange >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {formatPct(s.avgChange)}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Calculator className="text-primary" /> Purification {purification?.year}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-4xl font-bold font-mono">{formatPKR(purification?.totalPurification)}</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Impure dividend income to donate this year
                </p>
              </div>
              <Button variant="outline" className="w-full gap-2" asChild>
                <Link to="/shariah">Review compliance <ArrowRight size={16} /></Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Activity className="text-primary" /> Today&apos;s Movers
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {market.movers.map((mover) => {
                const up = mover.changePercent >= 0;
                return (
                  <div key={mover.symbol} className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center">
                        {up ? <TrendingUp size={18} className="text-emerald-400" /> : <TrendingDown size={18} className="text-red-400" />}
                      </div>
                      <div>
                        <p className="font-mono font-bold">{mover.symbol}</p>
                        <p className="text-xs text-muted-foreground font-mono">{formatPKR(mover.price)}</p>
                      </div>
                    </div>
                    <span className={`font-mono font-semibold ${up ? 'text-emerald-400' : 'text-red-400'}`}>
                      {formatPct(mover.changePercent)}
                    </span>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
