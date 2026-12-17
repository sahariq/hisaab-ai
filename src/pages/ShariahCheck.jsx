import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck, CheckCircle, AlertCircle, XCircle, Calculator, Search, ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { PageLoader, ErrorState } from '@/components/StateViews';
import StockScreener from '@/components/StockScreener';
import { getPortfolios } from '@/api/portfolio';
import { portfolioCompliance } from '@/api/shariah';
import { calculate as calculatePurification, getCharities } from '@/api/purification';
import { formatPKR, toNumber } from '@/lib/format';

// API returns HALAL | DOUBTFUL | HARAM; show it as Halal | Doubtful | Haram.
const label = (status) => (status ? status.charAt(0) + status.slice(1).toLowerCase() : 'Unknown');

const STATUS_STYLE = {
  Halal: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  Doubtful: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  Haram: 'bg-red-500/20 text-red-400 border-red-500/30',
};

function HoldingCard({ holding }) {
  const status = label(holding.shariahStatus);
  return (
    <div className="p-4 rounded-xl bg-white/5 border border-transparent hover:border-primary/50 transition-all card-gradient-border hover-lift">
      <div className="flex items-start justify-between mb-3 gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-lg font-mono">{holding.symbol}</p>
          <p className="text-xs text-muted-foreground truncate">{holding.companyName}</p>
        </div>
        <span className={`px-3 py-1 rounded-lg text-xs font-medium border ${STATUS_STYLE[status] || ''}`}>{status}</span>
      </div>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Compliance score</span>
          <span className="font-medium">{toNumber(holding.complianceScore).toFixed(0)}%</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Shares</span>
          <span className="font-medium">{toNumber(holding.shares).toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Value</span>
          <span className="font-medium">{formatPKR(holding.currentValue)}</span>
        </div>
      </div>
    </div>
  );
}

export default function ShariahCheck() {
  const [state, setState] = useState({ loading: true, error: null, compliance: null, purification: null, charities: [] });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const { data: portfolios } = await getPortfolios();
      if (!portfolios.length) {
        setState({ loading: false, error: null, compliance: null, purification: null, charities: [] });
        return;
      }
      const id = portfolios[0].id;
      const [compliance, purification, charities] = await Promise.all([
        portfolioCompliance(id),
        calculatePurification(id),
        getCharities(),
      ]);
      setState({
        loading: false,
        error: null,
        compliance: compliance.data,
        purification: purification.data,
        charities: charities.data,
      });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: err.message }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const { compliance, purification, charities } = state;
  const holdings = useMemo(() => compliance?.holdings ?? [], [compliance]);

  const filteredHoldings = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return holdings.filter((h) => {
      const matchesSearch = h.symbol.toLowerCase().includes(term) || (h.companyName || '').toLowerCase().includes(term);
      return matchesSearch && (filterStatus === 'all' || label(h.shariahStatus) === filterStatus);
    });
  }, [holdings, searchTerm, filterStatus]);

  if (state.loading) return <PageLoader />;
  if (state.error) return <ErrorState message={state.error} onRetry={load} />;
  if (!compliance) return <ErrorState message="Add holdings to your portfolio to see a compliance report." />;

  const score = compliance.overallCompliancePercentage;
  const [scoreColor, barColor] =
    score >= 90 ? ['text-emerald-400', 'bg-emerald-500'] : score >= 70 ? ['text-yellow-400', 'bg-yellow-500'] : ['text-red-400', 'bg-red-500'];
  const toPurify = (purification?.breakdown ?? []).filter((b) => b.purificationAmount > 0);
  const divest = compliance.nonCompliantHoldings.filter((h) => h.action === 'divest');

  return (
    <div className="h-full overflow-auto bg-gradient-to-b from-background to-card/20">
      <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-pink flex items-center justify-center">
            <ShieldCheck size={28} className="text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Shariah Compliance Check</h1>
            <p className="text-sm text-muted-foreground">Business and financial screening based on KMI-30 criteria</p>
          </div>
        </div>

        {/* Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="lg:col-span-2">
            <CardContent className="p-6">
              <p className="text-sm text-muted-foreground mb-2">Portfolio compliance (by value)</p>
              <div className="flex items-end gap-4">
                <div>
                  <p className={`text-5xl font-bold ${scoreColor}`}>{score.toFixed(0)}%</p>
                  <p className="text-xs text-muted-foreground mt-1">of value in halal holdings</p>
                </div>
                <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${barColor}`} style={{ width: `${score}%` }} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <p className="text-sm text-muted-foreground mb-4">Holdings status</p>
              <div className="space-y-2">
                {[
                  ['Halal', compliance.halalHoldings, CheckCircle, 'text-emerald-400'],
                  ['Doubtful', compliance.doubtfulHoldings, AlertCircle, 'text-yellow-400'],
                  ['Haram', compliance.haramHoldings, XCircle, 'text-red-400'],
                ].map(([name, count, Icon, color]) => (
                  <div key={name} className="flex items-center justify-between">
                    <span className="text-sm flex items-center gap-2"><Icon size={16} className={color} /> {name}</span>
                    <span className="font-semibold">{count}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <p className="text-sm text-muted-foreground mb-2">Total portfolio value</p>
              <p className="text-3xl font-bold">{formatPKR(compliance.totalValue)}</p>
              {divest.length > 0 && (
                <p className="text-xs text-red-400 mt-2">{divest.length} holding(s) to divest</p>
              )}
            </CardContent>
          </Card>
        </div>

        <StockScreener />

        {/* Recommendations from the screening engine */}
        {compliance.recommendations?.length > 0 && (
          <Card>
            <CardContent className="p-6 space-y-2">
              <h2 className="font-semibold mb-2">Recommendations</h2>
              {compliance.recommendations.map((r) => (
                <p key={r.message} className="text-sm flex items-start gap-2">
                  <AlertCircle size={16} className={r.priority === 'critical' ? 'text-red-400 mt-0.5' : 'text-yellow-400 mt-0.5'} />
                  {r.message}
                </p>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Holdings */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Your holdings</h2>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by symbol or name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white/5 border-white/10 focus:border-primary rounded-xl"
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              {['all', 'Halal', 'Doubtful', 'Haram'].map((status) => (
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredHoldings.map((holding) => <HoldingCard key={holding.id} holding={holding} />)}
          </div>
        </div>

        {/* Purification */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center border border-red-500/30">
              <Calculator size={20} className="text-red-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Purification {purification?.year}</h2>
              <p className="text-sm text-muted-foreground">Impure share of dividends received, to be given to charity</p>
            </div>
          </div>

          <Card>
            <CardContent className="p-6 space-y-6">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total amount due</p>
                <p className="text-4xl font-bold text-red-400">{formatPKR(purification?.totalPurification)}</p>
              </div>

              {toPurify.length > 0 ? (
                <div className="space-y-2">
                  {toPurify.map((item) => (
                    <div key={item.holdingId} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                      <div>
                        <p className="font-medium font-mono">{item.symbol}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.calculationMethod === 'full_purification'
                            ? '100% of dividends (non-compliant company)'
                            : `${(item.nonCompliantIncomeRatio * 100).toFixed(1)}% non-compliant income share of dividends`}
                        </p>
                      </div>
                      <span className="font-semibold text-red-400">{formatPKR(item.purificationAmount)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No impure dividend income recorded this year.
                </p>
              )}

              {charities.length > 0 && (
                <div className="p-4 rounded-lg bg-white/5">
                  <p className="text-sm font-medium mb-2">Suggested charities</p>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    {charities.map((c) => (
                      <li key={c.id}>
                        <a href={c.website} target="_blank" rel="noreferrer" className="hover:text-primary inline-flex items-center gap-1">
                          {c.name} <ExternalLink size={12} />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Methodology */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardContent className="p-6">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <CheckCircle size={18} className="text-emerald-400" /> KMI screening criteria
              </h3>
              <ul className="text-sm text-muted-foreground space-y-2">
                <li>✓ Core business is permissible (no conventional banking, insurance, alcohol, tobacco, gambling)</li>
                <li>✓ Interest-bearing debt below 37% of total assets</li>
                <li>✓ Non-compliant investments below 33% of total assets</li>
                <li>✓ Non-compliant income below 5% of total revenue</li>
                <li>✓ Illiquid assets at least 25% of total assets</li>
                <li>✓ Share price at least equal to net liquid assets per share</li>
              </ul>
              <a
                href="https://www.psx.com.pk/psx/themes/psx/documents/BrochureKMI_Idx.pdf"
                target="_blank"
                rel="noreferrer"
                className="inline-block mt-3 text-xs text-primary hover:underline"
              >
                Source: PSX KMI index methodology
              </a>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <AlertCircle size={18} className="text-yellow-400" /> How purification works
              </h3>
              <ul className="text-sm text-muted-foreground space-y-2">
                <li>• Doubtful holdings: donate the interest-income share of each dividend</li>
                <li>• Haram holdings: donate all dividends received and divest the position</li>
                <li>• Record each donation with its receipt to keep a purification history</li>
              </ul>
            </CardContent>
          </Card>
        </div>

        <p className="text-xs text-muted-foreground text-center">
          Educational tool, not a fatwa. Ratios come from the app&apos;s screening data; consult a qualified Shariah advisor for investment decisions.
        </p>
      </div>
    </div>
  );
}
