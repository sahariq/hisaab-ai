import { useEffect, useState } from 'react';
import { getKMI30, getKSE100 } from '@/api/market';
import useQuotes from '@/hooks/useQuotes';
import { formatPct, formatPrice } from '@/lib/format';

function Tick({ label, value, changePercent }) {
  const up = changePercent >= 0;
  return (
    <span className="inline-flex items-center gap-2 px-4 text-xs whitespace-nowrap">
      <span className="font-medium text-foreground">{label}</span>
      <span className="text-muted-foreground">{value}</span>
      <span className={up ? 'text-gain' : 'text-loss'}>
        {up ? '▲' : '▼'} {formatPct(changePercent)}
      </span>
    </span>
  );
}

/** Scrolling strip of index levels and PSX quotes. Pauses on hover; static under reduced motion. */
export default function TickerTape() {
  const { quotes } = useQuotes();
  const [indices, setIndices] = useState([]);

  useEffect(() => {
    Promise.allSettled([getKSE100(), getKMI30()]).then((results) =>
      setIndices(results.filter((r) => r.status === 'fulfilled').map((r) => r.value.data))
    );
  }, []);

  const items = [
    ...indices.map((i) => ({ id: i.name, label: i.name, value: i.value.toLocaleString('en-PK', { maximumFractionDigits: 0 }), changePercent: i.changePercent })),
    ...quotes.map((q) => ({ id: q.symbol, label: q.symbol, value: formatPrice(q.price), changePercent: q.changePercent })),
  ];
  if (!items.length) return <div className="h-9 border-y border-border" />;

  return (
    <div className="ticker h-9 overflow-hidden border-y border-border bg-muted/50 no-scrollbar" aria-label="PSX prices">
      <div className="ticker-track flex w-max items-center h-full">
        <div className="flex items-center">
          {items.map((it) => <Tick key={it.id} label={it.label} value={it.value} changePercent={it.changePercent} />)}
        </div>
        <div className="flex items-center" aria-hidden="true">
          {items.map((it) => <Tick key={it.id} label={it.label} value={it.value} changePercent={it.changePercent} />)}
        </div>
      </div>
    </div>
  );
}
