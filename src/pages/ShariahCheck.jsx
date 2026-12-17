import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CircleAlert, CircleCheck, ExternalLink, Search } from 'lucide-react';
import { PageLoader, ErrorState } from '@/components/StateViews';
import { SegmentedBar } from '@/components/charts';
import StatusBadge from '@/components/StatusBadge';
import CountUp from '@/components/CountUp';
import StockScreener from '@/components/StockScreener';
import { getPortfolios } from '@/api/portfolio';
import { portfolioCompliance } from '@/api/shariah';
import { calculate as calculatePurification, getCharities } from '@/api/purification';
import { formatPKR, toNumber } from '@/lib/format';
import { STATUS, statusKey } from '@/lib/status';

// API returns HALAL | DOUBTFUL | HARAM; show it as Halal | Doubtful | Haram.
const label = (status) => (status ? status.charAt(0) + status.slice(1).toLowerCase() : 'Unknown');

// Lighter steps of the status colours for the navy panel.
const ON_DARK = { halal: '#3CCB8C', doubtful: '#F2B43D', haram: '#FF7380' };

const CRITERIA = [
  'Core business is permissible: no conventional banking, insurance, alcohol, tobacco or gambling',
  'Interest-bearing debt below 37% of total assets',
  'Non-compliant investments below 33% of total assets',
  'Non-compliant income below 5% of total revenue',
  'Illiquid assets at least 25% of total assets',
  'Share price at least equal to net liquid assets per share',
];

export default function ShariahCheck() {
  const [params] = useSearchParams();
  const symbolParam = (params.get('symbol') || '').toUpperCase();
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
  const toPurify = (purification?.breakdown ?? []).filter((b) => b.purificationAmount > 0);
  const divest = compliance.nonCompliantHoldings.filter((h) => h.action === 'divest');
  const counts = { halal: compliance.halalHoldings, doubtful: compliance.doubtfulHoldings, haram: compliance.haramHoldings };
  const valueByStatus = { halal: 0, doubtful: 0, haram: 0 };
  for (const h of holdings) valueByStatus[statusKey(label(h.shariahStatus))] += toNumber(h.currentValue);
  const parts = ['halal', 'doubtful', 'haram'].map((key) => ({ key, label: STATUS[key].label, value: valueByStatus[key], color: ON_DARK[key] }));

  return (
    <div className="mx-auto max-w-[1500px] space-y-4 p-4 sm:p-6 lg:px-8">
      <div className="grid gap-4 lg:grid-cols-12">
        <section className="panel-dark flex flex-col p-5 sm:p-6 lg:col-span-5" aria-labelledby="compliance-title">
          <h2 id="compliance-title" className="font-display text-lg font-medium">Portfolio compliance</h2>
          <p className="mt-1 text-sm text-white/60">Share of portfolio value held in stocks that pass KMI screening</p>
          <p className="figure mt-8 text-7xl font-medium leading-none"><CountUp value={score} format={(v) => v.toFixed(0)} duration={1300} /><span className="text-4xl text-white/60">%</span></p>
          <SegmentedBar className="mt-8" parts={parts} formatValue={formatPKR} label="Portfolio value by Shariah status" />
          <ul className="mt-5 grid grid-cols-3 gap-3">
            {parts.map((p) => {
              const Icon = STATUS[p.key].icon;
              return (
                <li key={p.key}>
                  <p className="flex items-center gap-1.5 text-sm text-white/70">
                    <Icon size={14} style={{ color: p.color }} aria-hidden="true" /> {p.label}
                  </p>
                  <p className="figure mt-1 text-2xl font-medium">{counts[p.key]}</p>
                  <p className="text-xs text-white/50">{formatPKR(p.value)}</p>
                </li>
              );
            })}
          </ul>
          <div className="mt-auto pt-8">
            <div className="flex items-center justify-between rounded-2xl bg-white/[0.07] px-4 py-3 text-sm">
              <span className="text-white/70">Total value</span>
              <span className="font-medium">{formatPKR(compliance.totalValue)}</span>
            </div>
            {divest.length > 0 && (
              <p className="mt-3 text-sm text-[#FF7380]">
                {divest.length} {divest.length === 1 ? 'holding fails' : 'holdings fail'} the business screen and should be sold.
              </p>
            )}
          </div>
        </section>

        <div className="lg:col-span-7">
          <StockScreener key={symbolParam} initialSymbol={symbolParam} />
        </div>
      </div>

      {compliance.recommendations?.length > 0 && (
        <section className="panel p-5 sm:p-6" aria-labelledby="recs-title">
          <h2 id="recs-title" className="font-display text-lg font-medium">What to do next</h2>
          <ul className="mt-4 space-y-2.5">
            {compliance.recommendations.map((r) => (
              <li key={r.message} className="flex items-start gap-2.5 text-sm">
                <CircleAlert size={16} className={`mt-0.5 shrink-0 ${r.priority === 'critical' ? 'text-haram' : 'text-doubtful'}`} aria-hidden="true" />
                {r.message}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-4 xl:grid-cols-12">
        <section className="panel min-w-0 xl:col-span-7" aria-labelledby="your-holdings-title">
          <div className="flex flex-col gap-3 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <h2 id="your-holdings-title" className="font-display text-lg font-medium">Your holdings</h2>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="pill-group bg-muted" role="group" aria-label="Filter by status">
                {['all', 'Halal', 'Doubtful', 'Haram'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={filterStatus === status}
                    onClick={() => setFilterStatus(status)}
                    className={`pill ${filterStatus === status ? 'bg-frame text-white' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    {status === 'all' ? 'All' : status}
                  </button>
                ))}
              </div>
              <div className="relative">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input
                  placeholder="Search holdings"
                  aria-label="Search holdings"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="h-9 w-full rounded-full bg-muted pl-9 pr-4 text-sm placeholder:text-muted-foreground focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring/40 sm:w-48"
                />
              </div>
            </div>
          </div>
          <ul className="divide-y divide-border border-t border-border">
            {filteredHoldings.map((h) => (
              <li key={h.id} className="flex items-center gap-3 px-5 py-3 sm:px-6">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-frame text-[11px] font-semibold text-white">{h.symbol.slice(0, 2)}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{h.symbol}</p>
                  <p className="truncate text-xs text-muted-foreground">{h.companyName}</p>
                </div>
                <div className="hidden text-right text-xs text-muted-foreground sm:block">
                  <p>Score {toNumber(h.complianceScore).toFixed(0)}%</p>
                  <p>{toNumber(h.shares).toLocaleString()} shares</p>
                </div>
                <p className="w-24 text-right text-sm font-medium">{formatPKR(h.currentValue)}</p>
                <StatusBadge status={label(h.shariahStatus)} className="w-[5.5rem] justify-center" />
              </li>
            ))}
            {filteredHoldings.length === 0 && (
              <li className="px-6 py-10 text-center text-sm text-muted-foreground">No holdings match this filter.</li>
            )}
          </ul>
        </section>

        <section className="panel p-5 sm:p-6 xl:col-span-5" aria-labelledby="purify-title">
          <h2 id="purify-title" className="font-display text-lg font-medium">Purification for {purification?.year}</h2>
          <p className="mt-1 text-sm text-muted-foreground">The impure share of dividends you received, to give to charity</p>
          <p className="figure mt-6 text-5xl font-medium"><CountUp value={purification?.totalPurification} format={formatPKR} /></p>

          {toPurify.length > 0 ? (
            <ul className="mt-6 divide-y divide-border rounded-2xl border border-border">
              {toPurify.map((item) => (
                <li key={item.holdingId} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{item.symbol}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.calculationMethod === 'full_purification'
                        ? 'All dividends (company fails the business screen)'
                        : `${(item.nonCompliantIncomeRatio * 100).toFixed(1)}% of dividends, its non-compliant income share`}
                    </p>
                  </div>
                  <span className="text-sm font-medium">{formatPKR(item.purificationAmount)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-sm text-muted-foreground">No impure dividend income recorded this year.</p>
          )}

          {charities.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-medium">Where to give</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {charities.map((c) => (
                  <li key={c.id}>
                    <a href={c.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted">
                      {c.name} <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="panel p-5 sm:p-6" aria-labelledby="criteria-title">
          <h2 id="criteria-title" className="font-display text-lg font-medium">KMI screening criteria</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            {CRITERIA.map((c) => (
              <li key={c} className="flex gap-2.5">
                <CircleCheck size={16} className="mt-0.5 shrink-0 text-halal" aria-hidden="true" /> {c}
              </li>
            ))}
          </ul>
          <a
            href="https://www.psx.com.pk/psx/themes/psx/documents/BrochureKMI_Idx.pdf"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-crimson hover:underline"
          >
            PSX KMI index methodology <ExternalLink size={11} aria-hidden="true" />
          </a>
        </section>
        <section className="panel p-5 sm:p-6" aria-labelledby="how-title">
          <h2 id="how-title" className="font-display text-lg font-medium">How purification works</h2>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li><span className="font-medium text-doubtful">Doubtful holdings:</span> donate the non-compliant income share of each dividend.</li>
            <li><span className="font-medium text-haram">Haram holdings:</span> donate every dividend received and sell the position.</li>
            <li><span className="font-medium text-foreground">Keep receipts:</span> record each donation to build a purification history.</li>
          </ul>
          <p className="mt-6 text-xs text-muted-foreground">
            Educational tool, not a fatwa. Ratios come from the app&apos;s screening data; consult a qualified Shariah advisor before investing.
          </p>
        </section>
      </div>
    </div>
  );
}
