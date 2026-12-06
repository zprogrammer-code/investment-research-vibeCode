import { useEffect, useId, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { searchTickers } from '../lib/tickers.js';

export default function TickerSearch({ tickers, loading, error, onSelect, initialQuery = '' }) {
  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const listId = useId();
  const boxRef = useRef(null);
  const suggestions = searchTickers(tickers, query);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    function onPointerDown(event) {
      if (!boxRef.current?.contains(event.target)) setOpen(false);
    }
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, []);

  function choose(row) {
    setQuery(row.ticker);
    setOpen(false);
    onSelect(row);
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => Math.min(index + 1, Math.max(suggestions.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const row = suggestions[activeIndex] || suggestions[0];
      if (row) choose(row);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div ref={boxRef} className="relative">
      <label htmlFor="ticker-search" className="sr-only">
        Search by ticker or company name
      </label>
      <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
      <input
        id="ticker-search"
        role="combobox"
        aria-expanded={open && suggestions.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        type="text"
        value={query}
        placeholder={loading ? 'Loading SEC ticker directory…' : 'Search ticker or company name'}
        disabled={loading || Boolean(error)}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className="w-full rounded-xl border border-white/[0.08] bg-[#0b0e14] py-3 pl-10 pr-3 font-mono text-sm text-[#f1f5f9] placeholder-[#94a3b8] shadow-inner focus:border-indigo-500 focus:outline-none disabled:opacity-60"
      />
      {error && <p className="mt-2 text-xs font-mono text-rose-400">{error}</p>}
      {open && query.trim() && !loading && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-2 max-h-80 w-full overflow-auto rounded-xl border border-white/[0.08] bg-[#151922] p-1 shadow-2xl"
        >
          {suggestions.length === 0 ? (
            <li className="px-3 py-2 text-sm text-[#94a3b8]">No SEC match for “{query.trim()}”.</li>
          ) : (
            suggestions.map((row, index) => (
              <li key={`${row.ticker}-${row.cik}`} role="option" aria-selected={index === activeIndex}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => choose(row)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left ${
                    index === activeIndex ? 'bg-[#1e2430]' : 'hover:bg-[#1a1f2b]'
                  }`}
                >
                  <span className="min-w-0">
                    <span className="font-mono text-sm font-bold text-[#f1f5f9]">{row.ticker}</span>
                    <span className="mt-0.5 block truncate text-xs text-[#94a3b8]">{row.name}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-[#94a3b8]">CIK {row.cik}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
