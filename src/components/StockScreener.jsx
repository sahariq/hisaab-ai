import { useState } from 'react';
import { CheckCircle, XCircle, HelpCircle, Loader2, Search } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { checkSymbol } from '@/api/shariah';

const STATUS_STYLE = {
  HALAL: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  DOUBTFUL: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  HARAM: 'bg-red-500/15 text-red-400 border-red-500/30',
};

const RESULT_ICON = {
  pass: <CheckCircle size={16} className="text-emerald-400 shrink-0" />,
  fail: <XCircle size={16} className="text-red-400 shrink-0" />,
  missing: <HelpCircle size={16} className="text-muted-foreground shrink-0" />,
};

const EXAMPLES = ['LUCK', 'PSO', 'FFC', 'MEBL', 'HBL'];

/** Screen any PSX ticker and show the result of each KMI criterion. */
export default function StockScreener() {
  const [symbol, setSymbol] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const run = async (ticker) => {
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
  };

  return (
    <Card>
      <CardContent className="p-6 space-y-5">
        <div>
          <h2 className="text-xl font-bold">Screen a stock</h2>
          <p className="text-sm text-muted-foreground">Run any PSX ticker through the six KMI tests.</p>
        </div>

        <form className="flex gap-3" onSubmit={(e) => { e.preventDefault(); run(symbol); }}>
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Ticker symbol"
              placeholder="e.g. PSO"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className="pl-10 rounded-xl uppercase"
            />
          </div>
          <Button type="submit" disabled={loading || !symbol.trim()}>
            {loading ? <Loader2 size={16} className="animate-spin" /> : 'Screen'}
          </Button>
        </form>

        <div className="flex flex-wrap gap-2 text-xs">
          <span className="text-muted-foreground self-center">Try:</span>
          {EXAMPLES.map((t) => (
            <button key={t} type="button" onClick={() => run(t)} className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 font-mono">
              {t}
            </button>
          ))}
        </div>

        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}

        {result && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold font-mono text-lg">{result.symbol}</p>
                <p className="text-xs text-muted-foreground">{result.companyName} · {result.sector}</p>
              </div>
              <span className={`px-3 py-1 rounded-lg text-sm font-medium border ${STATUS_STYLE[result.status] || ''}`}>
                {result.status.charAt(0) + result.status.slice(1).toLowerCase()}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">{result.reason}</p>

            {result.checks?.length > 0 && (
              <ul className="divide-y divide-border rounded-xl border border-border">
                {result.checks.map((c) => (
                  <li key={c.criterion} className="flex items-center justify-between gap-3 p-3 text-sm">
                    <span className="flex items-center gap-2 min-w-0">
                      {RESULT_ICON[c.result]}
                      <span className="truncate">{c.criterion}</span>
                    </span>
                    <span className="font-mono text-xs text-right whitespace-nowrap">
                      {c.actual ?? 'no data'} <span className="text-muted-foreground">({c.limit})</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
