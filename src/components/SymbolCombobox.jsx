import { useId, useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import StatusBadge from '@/components/StatusBadge';
import useQuotes from '@/hooks/useQuotes';
import { formatPrice } from '@/lib/format';

/**
 * Ticker input with suggestions from the market feed. Matches symbol, company or sector;
 * arrow keys move, Enter or click picks, Escape closes. Free text is still allowed.
 */
export default function SymbolCombobox({ id, value, onChange, onPick, onBlur, ...inputProps }) {
  const { quotes } = useQuotes();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();

  const matches = useMemo(() => {
    const term = value.trim().toLowerCase();
    const scored = quotes
      .map((q) => {
        const s = q.symbol.toLowerCase();
        const score = !term ? 3
          : s.startsWith(term) ? 0
            : s.includes(term) ? 1
              : q.name.toLowerCase().includes(term) || q.sector.toLowerCase().includes(term) ? 2
                : -1;
        return { q, score };
      })
      .filter((x) => x.score >= 0)
      .sort((a, b) => a.score - b.score || a.q.symbol.localeCompare(b.q.symbol));
    return scored.slice(0, 6).map((x) => x.q);
  }, [quotes, value]);

  const show = open && matches.length > 0;

  const pick = (q) => {
    onPick(q);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (!show) {
      if (e.key === 'ArrowDown') setOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => (i + 1) % matches.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (i - 1 + matches.length) % matches.length); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(matches[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false); }
  };

  return (
    <div className="relative">
      <Input
        id={id}
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={show ? `${listId}-${active}` : undefined}
        autoComplete="off"
        value={value}
        onChange={(e) => { onChange(e); setOpen(true); setActive(0); }}
        onFocus={() => setOpen(true)}
        onBlur={(e) => { setOpen(false); onBlur?.(e); }}
        onKeyDown={onKeyDown}
        {...inputProps}
        className="uppercase placeholder:normal-case"
      />
      {show && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-50 mt-1.5 overflow-hidden rounded-2xl border border-border bg-popover p-1 shadow-xl"
        >
          {matches.map((q, i) => (
            <li
              key={q.symbol}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); pick(q); }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 ${i === active ? 'bg-muted' : ''}`}
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-frame text-[10px] font-semibold text-white">{q.symbol.slice(0, 2)}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{q.symbol}</p>
                <p className="truncate text-xs text-muted-foreground">{q.name}</p>
              </div>
              <div className="flex flex-col items-end gap-0.5">
                <span className="text-sm">Rs {formatPrice(q.price)}</span>
                <StatusBadge status={q.shariahStatus} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
