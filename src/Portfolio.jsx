import { useState, useMemo } from 'react';
import { 
  TrendingUp, TrendingDown, ShieldCheck, Wallet, DollarSign, 
  Plus, Download, Search, Edit2, Trash2, PieChart, 
  Calendar, X 
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const initialHoldings = [
  { id: 1, symbol: "ENGRO", name: "Engro Corporation", shares: 250, avgCost: 380, currentPrice: 392.45, sector: "Fertilizer", status: "halal", dividend: 4.5, purchaseDate: "2024-01-15" },
  { id: 2, symbol: "LUCK", name: "Lucky Cement", shares: 400, avgCost: 240, currentPrice: 245.80, sector: "Cement", status: "halal", dividend: 3.2, purchaseDate: "2024-02-10" },
  { id: 3, symbol: "OGDC", name: "Oil & Gas Dev", shares: 500, avgCost: 165, currentPrice: 168.90, sector: "Energy", status: "halal", dividend: 6.1, purchaseDate: "2024-01-20" },
  { id: 4, symbol: "HBL", name: "Habib Bank", shares: 300, avgCost: 138, currentPrice: 142.35, sector: "Banking", status: "doubtful", dividend: 2.8, purchaseDate: "2024-03-05" },
  { id: 5, symbol: "MARI", name: "Mari Petroleum", shares: 132, avgCost: 275, currentPrice: 285.60, sector: "Energy", status: "halal", dividend: 5.2, purchaseDate: "2024-02-25" },
  { id: 6, symbol: "FFC", name: "Fauji Fertilizer", shares: 180, avgCost: 195, currentPrice: 202.50, sector: "Fertilizer", status: "halal", dividend: 7.5, purchaseDate: "2024-03-10" },
];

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
          <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center">
            {icon}
          </div>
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

function HoldingsRow({ holding, onEdit, onDelete }) {
  const currentValue = holding.shares * holding.currentPrice;
  const costBasis = holding.shares * holding.avgCost;
  const pnl = currentValue - costBasis;
  const pnlPercent = (pnl / costBasis) * 100;

  return (
    <tr className="border-b border-border/60 hover:bg-muted/50 transition-colors group">
      <td className="p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-pink/20 flex items-center justify-center font-mono font-bold">
            {holding.symbol.substring(0, 2)}
          </div>
          <div>
            <p className="font-semibold font-mono">{holding.symbol}</p>
            <p className="text-xs text-muted-foreground line-clamp-1">{holding.name}</p>
          </div>
        </div>
      </td>
      <td className="p-4 font-mono">{holding.shares}</td>
      <td className="p-4 font-mono">Rs {holding.avgCost}</td>
      <td className="p-4 font-mono">Rs {holding.currentPrice}</td>
      <td className="p-4 font-mono">Rs {costBasis.toLocaleString()}</td>
      <td className="p-4 font-mono font-semibold">Rs {currentValue.toLocaleString()}</td>
      <td className={`p-4 font-medium ${pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
        {pnl >= 0 ? '+' : ''}Rs {pnl.toLocaleString()}
      </td>
      <td className={`p-4 font-medium ${pnlPercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
        {pnlPercent >= 0 ? '+' : ''}{pnlPercent.toFixed(2)}%
      </td>
      <td className="p-4">
        <Badge variant={holding.status === 'halal' ? "default" : "destructive"}>
          {holding.status === 'halal' ? 'Halal' : 'Doubtful'}
        </Badge>
      </td>
      <td className="p-4">
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
          <Button variant="ghost" size="icon" onClick={() => onEdit(holding)} className="h-8 w-8">
            <Edit2 size={14} />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onDelete(holding.id)} className="h-8 w-8 text-red-400 hover:bg-red-500/10">
            <Trash2 size={14} />
          </Button>
        </div>
      </td>
    </tr>
  );
}

function AssetAllocation({ holdings }) {
  const totalValue = holdings.reduce((sum, h) => sum + h.shares * h.currentPrice, 0);
  const halalValue = holdings.filter(h => h.status === 'halal')
    .reduce((sum, h) => sum + h.shares * h.currentPrice, 0);
  const halalPercent = totalValue ? (halalValue / totalValue) * 100 : 0;

  const sectorMap = holdings.reduce((acc, h) => {
    const value = h.shares * h.currentPrice;
    acc[h.sector] = (acc[h.sector] || 0) + value;
    return acc;
  }, {});

  const sectors = Object.entries(sectorMap)
    .map(([name, value]) => ({ name, value, percent: (value / totalValue) * 100 }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="space-y-8">
      <div className="flex justify-center py-4">
        <div className="relative w-52 h-52">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="85" stroke="rgba(255,255,255,0.08)" strokeWidth="22" fill="none" />
            <circle 
              cx="100" cy="100" r="85" 
              stroke="#c084fc" 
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
                className="h-full bg-gradient-to-r from-primary via-purple-500 to-pink rounded-full"
                style={{ width: `${sector.percent}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Portfolio() {
  const [holdings, setHoldings] = useState(initialHoldings);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('symbol');
  const [sortOrder, setSortOrder] = useState('asc');

  // Portfolio Stats
  const totalValue = useMemo(() => 
    holdings.reduce((acc, h) => acc + h.shares * h.currentPrice, 0), [holdings]
  );
  const totalCost = useMemo(() => 
    holdings.reduce((acc, h) => acc + h.shares * h.avgCost, 0), [holdings]
  );
  const totalGain = totalValue - totalCost;
  const gainPercent = totalCost ? (totalGain / totalCost) * 100 : 0;
  const halalPercent = totalValue ? 
    (holdings.filter(h => h.status === 'halal')
      .reduce((acc, h) => acc + h.shares * h.currentPrice, 0) / totalValue) * 100 : 0;

  const totalDividends = holdings.reduce((acc, h) => 
    acc + (h.shares * h.currentPrice * (h.dividend / 100)), 0
  );

  // Filtered & Sorted Holdings
  const filteredHoldings = useMemo(() => {
    return holdings
      .filter(h => 
        h.symbol.toLowerCase().includes(searchTerm.toLowerCase()) || 
        h.name.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .sort((a, b) => {
        let valA = sortBy === 'value' ? a.shares * a.currentPrice : 
                   sortBy === 'pnl' ? (a.shares * a.currentPrice - a.shares * a.avgCost) : a[sortBy];
        let valB = sortBy === 'value' ? b.shares * b.currentPrice : 
                   sortBy === 'pnl' ? (b.shares * b.currentPrice - b.shares * b.avgCost) : b[sortBy];

        if (typeof valA === 'number') {
          return sortOrder === 'asc' ? valA - valB : valB - valA;
        }
        return sortOrder === 'asc' 
          ? String(valA).localeCompare(String(valB))
          : String(valB).localeCompare(String(valA));
      });
  }, [holdings, searchTerm, sortBy, sortOrder]);

  const handleDelete = (id) => {
    if (window.confirm('Delete this holding?')) {
      setHoldings(prev => prev.filter(h => h.id !== id));
    }
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  return (
    <div className="p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-6 mb-10">
        <div>
          <h1 className="text-5xl font-bold tracking-tighter flex items-center gap-4">
            <Wallet className="text-primary" size={40} /> My Portfolio
          </h1>
          <p className="text-muted-foreground text-lg mt-2">Manage your Shariah-compliant investments</p>
        </div>
        <Button size="lg" className="gap-2">
          <Plus size={18} /> Add New Holding
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <StatCard 
          title="Total Value" 
          value={`Rs ${totalValue.toLocaleString()}`}
          change={`${gainPercent >= 0 ? '+' : ''}${gainPercent.toFixed(2)}%`}
          trend={gainPercent >= 0 ? 'up' : 'down'}
          icon={<DollarSign size={24} />}
        />
        <StatCard 
          title="Total P&L" 
          value={`${totalGain >= 0 ? '+' : ''}Rs ${totalGain.toLocaleString()}`}
          change={`${gainPercent >= 0 ? '+' : ''}${gainPercent.toFixed(2)}%`}
          trend={gainPercent >= 0 ? 'up' : 'down'}
          icon={<TrendingUp size={24} />}
        />
        <StatCard 
          title="Halal Compliance" 
          value={`${halalPercent.toFixed(0)}%`}
          subValue={`${holdings.filter(h => h.status === 'halal').length} Halal Holdings`}
          icon={<ShieldCheck size={24} />}
        />
        <StatCard 
          title="Est. Dividends" 
          value={`Rs ${totalDividends.toFixed(0)}`}
          subValue="Annual"
          icon={<Wallet size={24} />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Holdings Table */}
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
                    <button onClick={() => setSearchTerm('')} className="absolute right-3 top-3">
                      <X size={16} />
                    </button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px]">
                  <thead>
                    <tr className="border-b text-left text-sm text-muted-foreground">
                      <th className="p-4 cursor-pointer hover:text-foreground" onClick={() => handleSort('symbol')}>Symbol</th>
                      <th className="p-4 cursor-pointer hover:text-foreground" onClick={() => handleSort('shares')}>Shares</th>
                      <th className="p-4">Avg Cost</th>
                      <th className="p-4">Current</th>
                      <th className="p-4">Investment</th>
                      <th className="p-4">Market Value</th>
                      <th className="p-4 cursor-pointer hover:text-foreground" onClick={() => handleSort('pnl')}>P&L</th>
                      <th className="p-4">P&L %</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHoldings.map(holding => (
                      <HoldingsRow 
                        key={holding.id} 
                        holding={holding} 
                        onEdit={() => alert('Edit modal coming soon')}
                        onDelete={handleDelete}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Asset Allocation */}
        <div className="lg:col-span-4">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChart size={18} /> Asset Allocation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <AssetAllocation holdings={holdings} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}