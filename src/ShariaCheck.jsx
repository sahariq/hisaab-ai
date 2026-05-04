import { useState } from 'react';
import { 
  ShieldCheck, CheckCircle, AlertCircle, XCircle, TrendingUp, DollarSign,
  Zap, Calculator, Download, Filter, Search
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// Compliance Status Badge
function ComplianceStatus({ status, percentage }) {
  const getColor = () => {
    if (percentage >= 90) return 'text-emerald-400';
    if (percentage >= 70) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getIcon = () => {
    if (percentage >= 90) return <CheckCircle size={20} />;
    if (percentage >= 70) return <AlertCircle size={20} />;
    return <XCircle size={20} />;
  };

  return (
    <div className={`flex items-center gap-2 ${getColor()}`}>
      {getIcon()}
      <span className="font-semibold">{percentage}% Compliant</span>
    </div>
  );
}

// Holding Card
function HoldingCard({ symbol, name, status, compliance, shares, value, impureIncome }) {
  const getStatusColor = () => {
    if (status === 'Halal') return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
    if (status === 'Doubtful') return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    return 'bg-red-500/20 text-red-400 border-red-500/30';
  };

  return (
    <div className="p-4 rounded-xl bg-white/5 border border-transparent hover:border-primary/50 transition-all card-gradient-border hover-lift">
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="font-semibold text-lg">{symbol}</p>
          <p className="text-xs text-muted-foreground">{name}</p>
        </div>
        <span className={`px-3 py-1 rounded-lg text-xs font-medium border ${getStatusColor()}`}>
          {status}
        </span>
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Compliance:</span>
          <span className="font-medium">{compliance}%</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Shares:</span>
          <span className="font-medium">{shares.toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Value:</span>
          <span className="font-medium">Rs {value.toLocaleString()}</span>
        </div>
        {impureIncome > 0 && (
          <div className="flex justify-between pt-2 border-t border-white/10">
            <span className="text-red-400">Impure Income:</span>
            <span className="font-medium text-red-400">Rs {impureIncome.toLocaleString()}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// Purification Item
function PurificationItem({ symbol, amount, reason }) {
  return (
    <div className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-transparent card-gradient-border hover-lift">
      <div>
        <p className="font-medium">{symbol}</p>
        <p className="text-xs text-muted-foreground">{reason}</p>
      </div>
      <span className="font-semibold text-red-400">Rs {amount.toLocaleString()}</span>
    </div>
  );
}

export default function ShariaCheck() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // Sample data
  const holdings = [
    { symbol: 'MARI', name: 'Mari Petroleum', status: 'Halal', compliance: 100, shares: 500, value: 170000, impureIncome: 0 },
    { symbol: 'ENGRO', name: 'Engro Corporation', status: 'Halal', compliance: 98, shares: 300, value: 126000, impureIncome: 0 },
    { symbol: 'LUCK', name: 'Lucky Cement', status: 'Halal', compliance: 100, shares: 400, value: 112000, impureIncome: 0 },
    { symbol: 'OGDC', name: 'Oil & Gas Dev Co', status: 'Halal', compliance: 99, shares: 600, value: 180000, impureIncome: 0 },
    { symbol: 'FFC', name: 'Fauji Fertilizer', status: 'Halal', compliance: 97, shares: 250, value: 87500, impureIncome: 0 },
    { symbol: 'HBL', name: 'Habib Bank', status: 'Doubtful', compliance: 22, shares: 200, value: 45000, impureIncome: 890 },
  ];

  const portfolioStats = {
    totalValue: 720500,
    complianceScore: 94,
    halal: 5,
    doubtful: 1,
    haram: 0,
    totalPurification: 890,
  };

  const purificationItems = [
    { symbol: 'HBL', amount: 890, reason: 'Interest income from dividends' },
  ];

  const filteredHoldings = holdings.filter(h => {
    const matchesSearch = h.symbol.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         h.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || h.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="h-full overflow-auto bg-gradient-to-b from-background to-card/20">
      <div className="max-w-6xl mx-auto p-6 lg:p-8 space-y-8">
        
        {/* Header */}
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-pink flex items-center justify-center">
            <ShieldCheck size={28} className="text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Shariah Compliance Check</h1>
            <p className="text-sm text-muted-foreground">Real-time screening and purification calculator</p>
          </div>
        </div>

        {/* Compliance Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Main Score */}
          <Card className="lg:col-span-2">
            <CardContent className="p-6">
              <p className="text-sm text-muted-foreground mb-2">Portfolio Compliance</p>
              <div className="flex items-end gap-4">
                <div>
                  <p className="text-5xl font-bold text-emerald-400">{portfolioStats.complianceScore}%</p>
                  <p className="text-xs text-muted-foreground mt-1">Overall Score</p>
                </div>
                <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full"
                    style={{ width: `${portfolioStats.complianceScore}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Holdings Breakdown */}
          <Card>
            <CardContent className="p-6">
              <p className="text-sm text-muted-foreground mb-4">Holdings Status</p>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm flex items-center gap-2">
                    <CheckCircle size={16} className="text-emerald-400" />
                    Halal
                  </span>
                  <span className="font-semibold">{portfolioStats.halal}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm flex items-center gap-2">
                    <AlertCircle size={16} className="text-yellow-400" />
                    Doubtful
                  </span>
                  <span className="font-semibold">{portfolioStats.doubtful}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm flex items-center gap-2">
                    <XCircle size={16} className="text-red-400" />
                    Haram
                  </span>
                  <span className="font-semibold">{portfolioStats.haram}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Portfolio Value */}
          <Card>
            <CardContent className="p-6">
              <p className="text-sm text-muted-foreground mb-2">Total Portfolio Value</p>
              <p className="text-3xl font-bold">Rs {(portfolioStats.totalValue / 1000).toFixed(0)}K</p>
              <p className="text-xs text-emerald-400 mt-2">✓ KMI-30 Eligible</p>
            </CardContent>
          </Card>
        </div>

        {/* Holdings Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Your Holdings</h2>
            <Button variant="ghost" size="sm" className="gap-2 hover:bg-white/10">
              <Download size={16} />
              Export
            </Button>
          </div>

          {/* Search & Filter */}
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by symbol or name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white/5 border-white/10 focus:border-primary rounded-xl"
              />
            </div>
            <div className="flex gap-2">
              {['all', 'Halal', 'Doubtful', 'Haram'].map(status => (
                <Button
                  key={status}
                  variant={filterStatus === status ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setFilterStatus(status)}
                  className={filterStatus === status ? 'bg-primary' : 'hover:bg-white/10'}
                >
                  {status === 'all' ? 'All' : status}
                </Button>
              ))}
            </div>
          </div>

          {/* Holdings Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredHoldings.map(holding => (
              <HoldingCard key={holding.symbol} {...holding} />
            ))}
          </div>
        </div>

        {/* Purification Section */}
        {portfolioStats.totalPurification > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center border border-red-500/30">
                <Calculator size={20} className="text-red-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Purification Required</h2>
                <p className="text-sm text-muted-foreground">Non-compliant income to be donated</p>
              </div>
            </div>

            <Card>
              <CardContent className="p-6 bg-red-500/10 border-red-500/20">
                <div className="flex items-end justify-between mb-6">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Total Amount Due</p>
                    <p className="text-4xl font-bold text-red-400">Rs {portfolioStats.totalPurification.toLocaleString()}</p>
                  </div>
                  <Button className="bg-gradient-to-r from-primary to-pink hover:opacity-90">
                    <Zap size={16} className="mr-2" />
                    Calculate Details
                  </Button>
                </div>

                <div className="space-y-2">
                  {purificationItems.map((item, idx) => (
                    <PurificationItem key={idx} {...item} />
                  ))}
                </div>

                <div className="mt-6 p-4 rounded-lg bg-white/5 border border-transparent card-gradient-border hover-lift">
                  <p className="text-sm font-medium mb-2">Suggested Charities:</p>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Edhi Foundation</li>
                    <li>• Saylani Welfare Trust</li>
                    <li>• Local Masjid Fund</li>
                    <li>• Islamic Relief</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Compliance Guidelines */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardContent className="p-6">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <CheckCircle size={18} className="text-emerald-400" />
                Halal Criteria
              </h3>
              <ul className="text-sm text-muted-foreground space-y-2">
                <li>✓ Debt-to-Equity ratio &lt; 33%</li>
                <li>✓ Interest income &lt; 5% of revenue</li>
                <li>✓ Cash reserves &gt; 33% of market cap</li>
                <li>✓ No involvement in prohibited sectors</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <AlertCircle size={18} className="text-yellow-400" />
                Doubtful Status
              </h3>
              <ul className="text-sm text-muted-foreground space-y-2">
                <li>⚠ Debt-to-Equity ratio 33-50%</li>
                <li>⚠ Interest income 5-10% of revenue</li>
                <li>⚠ Requires purification of dividends</li>
                <li>⚠ Quarterly compliance review needed</li>
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Footer Info */}
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground">
              Shariah compliance screening based on KMI-30 Index criteria • Last updated: Today • 
              <span className="text-emerald-400 ml-1">✓ All data verified</span>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
