import { useState, useEffect, useMemo } from 'react';
import { 
  TrendingUp, TrendingDown, ShieldCheck, Plus, Sparkles, 
  ExternalLink, MoreHorizontal, LineChart, Activity, 
  Wallet, PieChart, DollarSign, Award, Globe, Minus, 
  Clock, Calendar, Zap, Hand 
} from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const portfolioHistory = [
  { date: 'Jan', value: 350000 },
  { date: 'Feb', value: 365000 },
  { date: 'Mar', value: 372000 },
  { date: 'Apr', value: 388000 },
  { date: 'May', value: 392694 },
];

const topHoldings = [
  { symbol: "ENGRO", name: "Engro Corporation", price: "392.45", change: "+2.34", status: "halal", value: 125000 },
  { symbol: "LUCK", name: "Lucky Cement", price: "245.80", change: "-0.85", status: "halal", value: 98000 },
  { symbol: "OGDC", name: "Oil & Gas Dev", price: "168.90", change: "+1.12", status: "halal", value: 87000 },
  { symbol: "HBL", name: "Habib Bank", price: "142.35", change: "+0.45", status: "doubtful", value: 45000 },
  { symbol: "MARI", name: "Mari Petroleum", price: "285.60", change: "+3.21", status: "halal", value: 37694 },
];

const aiInsights = [
  { headline: "MARI reports 23% profit increase", source: "Dawn", sentiment: "bullish", time: "2h ago" },
  { headline: "Banking sector sees rate cut benefits", source: "The News", sentiment: "bullish", time: "4h ago" },
  { headline: "Cement prices expected to rise", source: "Tribune", sentiment: "neutral", time: "6h ago" },
  { headline: "Energy crisis impacts production", source: "Reuters", sentiment: "bearish", time: "8h ago" },
];

const marketMovers = [
  { symbol: "SYS", name: "Systems Ltd", change: 8.5, trend: "up" },
  { symbol: "HBL", name: "Habib Bank", change: 3.2, trend: "up" },
  { symbol: "LUCK", name: "Lucky Cement", change: -4.1, trend: "down" },
  { symbol: "OGDC", name: "OGDC", change: 2.7, trend: "up" },
  { symbol: "PPL", name: "Pakistan Petroleum", change: -1.8, trend: "down" },
];

// ==================== SUB COMPONENTS ====================

function HoldingsRow({ stock }) {
  const isPositive = stock.change.startsWith('+');
  
  return (
    <div className="flex items-center justify-between p-4 hover:bg-white/5 rounded-2xl transition-colors group">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-purple-500/20 flex items-center justify-center text-sm font-bold font-mono">
          {stock.symbol.slice(0, 2)}
        </div>
        <div>
          <p className="font-semibold font-mono">{stock.symbol}</p>
          <p className="text-xs text-muted-foreground">{stock.name}</p>
        </div>
      </div>

      <div className="text-right">
        <p className="font-mono">Rs {stock.price}</p>
        <p className={`text-xs flex items-center justify-end gap-1 ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
          {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {stock.change}%
        </p>
      </div>

      <Badge variant={stock.status === 'halal' ? 'default' : 'secondary'} className="font-medium">
        <ShieldCheck size={14} className="mr-1" />
        {stock.status === 'halal' ? 'Halal' : 'Review'}
      </Badge>
    </div>
  );
}

function AIFeedItem({ insight }) {
  const sentimentConfig = {
    bullish: { color: 'emerald', icon: TrendingUp },
    bearish: { color: 'red', icon: TrendingDown },
    neutral: { color: 'yellow', icon: Minus },
  };

  const config = sentimentConfig[insight.sentiment];
  const Icon = config.icon;

  return (
    <div className="p-4 rounded-2xl hover:bg-white/5 transition-colors">
      <div className="flex justify-between gap-3">
        <p className="text-sm leading-snug flex-1">{insight.headline}</p>
        <Badge variant="outline" className={`border-${config.color}-400 text-${config.color}-400 flex items-center gap-1 shrink-0`}>
          <Icon size={12} />
          {insight.sentiment}
        </Badge>
      </div>
      <div className="flex justify-between text-xs text-muted-foreground mt-3">
        <span className="flex items-center gap-1.5">
          <Globe size={12} /> {insight.source}
        </span>
        <span className="flex items-center gap-1.5">
          <Clock size={12} /> {insight.time}
        </span>
      </div>
    </div>
  );
}

// ==================== MAIN DASHBOARD ====================

export default function Dashboard() {
  const [psxIndex, setPsxIndex] = useState(78452);
  const [expandedInsights, setExpandedInsights] = useState(false);

  // Live PSX Index
  useEffect(() => {
    const interval = setInterval(() => {
      setPsxIndex(prev => Math.round(prev + (Math.random() - 0.5) * 25));
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const psxChange = ((psxIndex - 78452) / 78452 * 100).toFixed(2);

  // Memoized Sparkline
  const chartPath = useMemo(() => {
    const max = Math.max(...portfolioHistory.map(d => d.value));
    const min = Math.min(...portfolioHistory.map(d => d.value));
    const width = 320;
    const height = 90;

    const points = portfolioHistory.map((d, i) => {
      const x = (i / (portfolioHistory.length - 1)) * width;
      const y = height - ((d.value - min) / (max - min)) * height + 5;
      return `${x},${y}`;
    });

    return points.join(' ');
  }, []);

  return (
    <div className="p-6 lg:p-8 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start gap-6 mb-10">
        <div>
          <h1 className="text-5xl font-bold tracking-tighter flex items-center gap-4">
            Good afternoon, Ahmed <Hand size={36} className="text-primary" />
          </h1>
          <p className="text-muted-foreground text-lg mt-2 flex items-center gap-2">
            <Zap size={18} className="text-yellow-400" />
            Your Shariah-compliant portfolio at a glance
          </p>
        </div>

        <Button size="lg" className="gap-2">
          <Plus size={18} /> New Transaction
        </Button>
      </div>

      {/* PSX Ticker */}
      <div className="flex items-center gap-3 bg-card border border-transparent px-5 py-3 rounded-xl mb-8 w-fit card-gradient-border hover-lift">
        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
        <span className="font-mono font-medium">KSE-100</span>
        <span className="font-mono text-xl font-semibold">{Math.round(psxIndex)}</span>
        <span className={`font-mono flex items-center gap-1 ${psxChange >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
          {psxChange >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
          {psxChange}%
        </span>
      </div>

      {/* Portfolio Overview */}
      <Card className="mb-8 overflow-hidden border-0 bg-gradient-to-br from-card to-card/70">
        <CardContent className="p-10">
          <div className="flex flex-col lg:flex-row justify-between gap-12">
            <div>
              <p className="uppercase tracking-widest text-sm text-muted-foreground">Total Portfolio Value</p>
              <p className="text-7xl font-bold tracking-tighter mt-4">Rs 392,694</p>
              <p className="text-emerald-400 text-2xl mt-4 flex items-center gap-3">
                <TrendingUp size={32} /> +Rs 26,325 (7.19%) this month
              </p>
            </div>

            <div className="flex items-center gap-12">
              {/* Halal Circle */}
              <div className="relative w-40 h-40">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
                  <circle cx="64" cy="64" r="56" stroke="rgba(255,255,255,0.08)" strokeWidth="14" fill="none" />
                  <circle 
                    cx="64" cy="64" r="56" 
                    stroke="#a855f7" 
                    strokeWidth="14" 
                    fill="none"
                    strokeDasharray="351.86"
                    strokeDashoffset="96"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-5xl font-bold text-primary">71%</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <ShieldCheck size={14} /> HALAL
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <p className="text-4xl font-semibold font-mono">7</p>
                  <p className="text-sm text-muted-foreground">Holdings</p>
                </div>
                <div>
                  <p className="text-4xl font-semibold font-mono">5/7</p>
                  <p className="text-sm text-muted-foreground">KMI-30 Compliant</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-6">
          {/* Top Holdings */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center gap-3">
                  <TrendingUp className="text-primary" /> Top Holdings
                </CardTitle>
                <Button variant="ghost" size="sm" className="gap-2">
                  View All <ExternalLink size={14} />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              {topHoldings.map((stock, i) => (
                <HoldingsRow key={i} stock={stock} />
              ))}
            </CardContent>
          </Card>

          {/* Market Sentiment */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <PieChart className="text-primary" /> Market Sentiment
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-3 rounded-full overflow-hidden flex mb-3 bg-white/5">
                <div className="bg-emerald-500 w-[45%]" />
                <div className="bg-yellow-500 w-[25%]" />
                <div className="bg-red-500 w-[30%]" />
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-emerald-400">45% Bullish</span>
                <span className="text-yellow-400">25% Neutral</span>
                <span className="text-red-400">30% Bearish</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-5 space-y-6">
          {/* AI Insights */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center gap-3">
                  <Sparkles className="text-pink-500" /> AI Insights
                </CardTitle>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setExpandedInsights(!expandedInsights)}
                >
                  <MoreHorizontal size={18} />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {(expandedInsights ? aiInsights : aiInsights.slice(0, 3)).map((insight, idx) => (
                <AIFeedItem key={idx} insight={insight} />
              ))}
            </CardContent>
          </Card>

          {/* Today's Movers */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Activity className="text-primary" /> Today's Movers
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {marketMovers.map((mover, idx) => (
                <div key={idx} className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center">
                      {mover.trend === 'up' ? 
                        <TrendingUp size={18} className="text-emerald-400" /> : 
                        <TrendingDown size={18} className="text-red-400" />}
                    </div>
                    <div>
                      <p className="font-mono font-bold">{mover.symbol}</p>
                      <p className="text-xs text-muted-foreground">{mover.name}</p>
                    </div>
                  </div>
                  <span className={`font-mono font-semibold ${mover.change > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {mover.change > 0 ? '+' : ''}{mover.change}%
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}