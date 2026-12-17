import { useCallback, useEffect, useState } from 'react';
import { CircleCheck, CircleHelp, CircleX, Loader2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import StatusBadge from '@/components/StatusBadge';
import { checkSymbol } from '@/api/shariah';

const RESULT = {
  pass: { icon: CircleCheck, className: 'text-halal', label: 'Pass' },
  fail: { icon: CircleX, className: 'text-haram', label: 'Fail' },
  missing: { icon: CircleHelp, className: 'text-muted-foreground', label: 'No data' },
};

const EXAMPLES = ['LUCK', 'PSO', 'FFC', 'MEBL', 'HBL'];

/** Screen any PSX ticker and show the result of each KMI criterion. */
export default function StockScreener({ initialSymbol = '' }) {
  const [symbol, setSymbol] = useState(initialSymbol);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(Boolean(initialSymbol));

  const run = useCallback(async (ticker) => {
    const value = ticker.trim().toUpperCase();
    if (!value) return;
    setSymbol(value);
    setLoading(true);
    setError('');
    try {
      const { data } = await checkSymbol(value);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Screen the ticker passed in the URL (?symbol=) on mount; the parent re-keys us when it changes.
  useEffect(() => {
    if (!initialSymbol) return undefined;
    let alive = true;
    checkSymbol(initialSymbol.trim().toUpperCase()).then(
      ({ data }) => alive && setResult(data),
      (err) => alive && setError(err.message)
    ).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [initialSymbol]);

  const passed = result?.checks?.filter((c) => c.result === 'pass').length ?? 0;

  return (
    <section className="panel p-5 sm:p-6" aria-labelledby="screener-title">
      <h2 id="screener-title" className="font-display text-lg font-medium">Screen a stock</h2>
      <p className="mt-1 text-sm text-muted-foreground">Run any PSX ticker through the six KMI tests.</p>

      <form className="mt-5 flex gap-2" onSubmit={(e) => { e.preventDefault(); run(symbol); }}>
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            aria-label="Ticker symbol"
            placeholder="e.g. PSO"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            className="h-10 w-full rounded-full bg-muted pl-9 pr-4 text-sm uppercase placeholder:normal-case placeholder:text-muted-foreground focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring/40"
          />
        </div>
        <Button type="submit" disabled={loading || !symbol.trim()} className="w-24">
          {loading ? <Loader2 className="animate-spin" /> : 'Screen'}
        </Button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
        <span className="mr-1 text-muted-foreground">Try</span>
        {EXAMPLES.map((t) => (
          <button key={t} type="button" onClick={() => run(t)} className="rounded-full border border-border px-2.5 py-1 font-medium hover:bg-muted">
            {t}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mt-4 text-sm text-loss">{error}</p>}

      {result && (
        <div className="mt-6" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-frame text-xs font-semibold text-white">{result.symbol.slice(0, 2)}</span>
              <div>
                <p className="font-medium">{result.symbol}</p>
                <p className="text-xs text-muted-foreground">{result.companyName}, {result.sector}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {result.checks?.length > 0 && <span className="text-xs text-muted-foreground">{passed} of {result.checks.length} tests passed</span>}
              <StatusBadge status={result.status} className="text-sm px-3 py-1" />
            </div>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{result.reason}</p>

          {result.checks?.length > 0 && (
            <ul key={result.symbol} className="mt-4 divide-y divide-border rounded-2xl border border-border">
              {result.checks.map((c, i) => {
                const r = RESULT[c.result] ?? RESULT.missing;
                return (
                  <li key={c.criterion} className="check-in flex items-center justify-between gap-3 px-4 py-3 text-sm" style={{ '--i': i }}>
                    <span className="flex min-w-0 items-center gap-2.5">
                      <r.icon size={16} className={`stamp shrink-0 ${r.className}`} aria-label={r.label} />
                      <span className="truncate">{c.criterion}</span>
                    </span>
                    <span className="whitespace-nowrap text-right text-xs">
                      <span className="font-medium">{c.actual ?? 'no data'}</span>
                      <span className="ml-1.5 text-muted-foreground">limit {c.limit}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
