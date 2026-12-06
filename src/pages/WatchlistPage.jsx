import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import TickerSearch from '../components/TickerSearch.jsx';
import CompanyFundamentals from '../components/CompanyFundamentals.jsx';
import { buildFundamentals } from '../lib/fundamentals.js';
import { fetchCompanyFacts, fetchCompanyTickers, fetchQuote, fetchSplits, fetchYearEndCloses } from '../lib/secClient.js';
import { applySplitAdjustments } from '../lib/splits.js';
import { buildValuationHistory, fiscalYearEnds } from '../lib/valuationHistory.js';

const QUICK_PICKS = ['MSFT', 'GOOGL', 'MU', 'HSAI'];

export default function WatchlistPage() {
  const { ticker: tickerParam } = useParams();
  const navigate = useNavigate();
  const [tickers, setTickers] = useState([]);
  const [directoryError, setDirectoryError] = useState('');
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [model, setModel] = useState(null);
  const [quote, setQuote] = useState(null);
  const [quoteState, setQuoteState] = useState('idle');
  const [companyError, setCompanyError] = useState('');
  const [companyLoading, setCompanyLoading] = useState(false);
  const [history, setHistory] = useState(null);
  const [historyState, setHistoryState] = useState('idle');

  useEffect(() => {
    let cancelled = false;
    fetchCompanyTickers()
      .then((rows) => {
        if (!cancelled) setTickers(rows);
      })
      .catch((error) => {
        if (!cancelled) setDirectoryError(error.message || 'Could not load the SEC ticker list');
      })
      .finally(() => {
        if (!cancelled) setDirectoryLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!tickerParam) {
      setModel(null);
      setQuote(null);
      setQuoteState('idle');
      setCompanyError('');
      setCompanyLoading(false);
      setHistory(null);
      setHistoryState('idle');
      return undefined;
    }
    if (directoryLoading) return undefined;

    const match = tickers.find((row) => row.ticker === tickerParam.toUpperCase());
    if (!match) {
      setModel(null);
      setQuote(null);
      setQuoteState('idle');
      setCompanyLoading(false);
      setHistory(null);
      setHistoryState('idle');
      setCompanyError(directoryError ? '' : `No SEC company for ${tickerParam.toUpperCase()}.`);
      return undefined;
    }

    let cancelled = false;
    setCompanyLoading(true);
    setCompanyError('');
    setQuote(null);
    setQuoteState('loading');
    setHistory(null);
    setHistoryState('loading');
    fetchQuote(match.ticker)
      .then((nextQuote) => {
        if (cancelled) return;
        setQuote(nextQuote);
        setQuoteState('ready');
      })
      .catch(() => {
        if (cancelled) return;
        setQuote(null);
        setQuoteState('unavailable');
      });
    fetchCompanyFacts(match.cik)
      .then(async (facts) => {
        if (cancelled) return;
        let next = buildFundamentals(facts, match);
        try {
          const splits = await fetchSplits(match.ticker);
          if (cancelled) return;
          next = applySplitAdjustments(next, splits);
        } catch {
          if (cancelled) return;
          next = {
            ...next,
            splitWarning: 'Split history unavailable. EPS and share counts are shown as filed.',
          };
        }
        if (cancelled) return;
        setModel(next);
        setCompanyLoading(false);

        if (next.currency && next.currency !== 'USD') {
          setHistory(buildValuationHistory(next, { closes: [] }));
          setHistoryState('ready');
          return;
        }
        const ends = fiscalYearEnds(next);
        if (!ends.length) {
          setHistory(buildValuationHistory(next, { closes: [] }));
          setHistoryState('ready');
          return;
        }
        try {
          const closes = await fetchYearEndCloses(match.ticker, ends);
          if (cancelled) return;
          setHistory(buildValuationHistory(next, closes));
          setHistoryState('ready');
        } catch {
          if (cancelled) return;
          setHistory(null);
          setHistoryState('unavailable');
        }
      })
      .catch((error) => {
        if (cancelled) return;
        setModel(null);
        setHistory(null);
        setHistoryState('idle');
        setCompanyError(error.message || 'Could not load company facts');
      })
      .finally(() => {
        if (!cancelled) setCompanyLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tickerParam, tickers, directoryLoading, directoryError]);

  return (
    <div className="min-h-screen bg-[#0b0e14] text-[#f1f5f9] font-sans antialiased relative selection:bg-indigo-500/30 selection:text-indigo-200">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.12),_transparent_70%)]"
        aria-hidden="true"
      />

      <Navbar backTo="/" contextBadge="// FINANCIAL CORE ENGINE v2.0 · SEC COMPANY FACTS" />

      <main className="relative mx-auto w-full max-w-7xl px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight text-[#f1f5f9]">Watchlist Fundamentals</h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#94a3b8]">
            Search any SEC registrant for annual fundamentals, a trailing twelve months column, a previous close, and year-end valuation.
          </p>
        </div>

        <section className="mb-6 rounded-2xl border border-white/[0.08] bg-[#151922] p-4 shadow-xl">
          <TickerSearch
            tickers={tickers}
            loading={directoryLoading}
            error={directoryError}
            initialQuery={tickerParam || ''}
            onSelect={(row) => navigate(`/watchlist/${row.ticker}`)}
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">Try</span>
            {QUICK_PICKS.map((symbol) => (
              <button
                key={symbol}
                type="button"
                onClick={() => navigate(`/watchlist/${symbol}`)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-xs transition ${
                  tickerParam?.toUpperCase() === symbol
                    ? 'border-indigo-500/50 bg-[#1e2430] text-white'
                    : 'border-white/[0.08] text-[#94a3b8] hover:border-white/[0.16] hover:text-[#f1f5f9]'
                }`}
              >
                {symbol}
              </button>
            ))}
          </div>
        </section>

        {companyLoading && (
          <div className="rounded-2xl border border-white/[0.08] bg-[#151922] px-6 py-16 text-center font-mono text-sm text-[#94a3b8] animate-pulse">
            Loading annual facts for {tickerParam?.toUpperCase()}…
          </div>
        )}

        {!companyLoading && companyError && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 px-6 py-10 text-center font-mono text-sm text-rose-300">
            {companyError}
          </div>
        )}

        {!companyLoading && !companyError && model && (
          <CompanyFundamentals
            model={model}
            quote={quote}
            quoteState={quoteState}
            history={history}
            historyState={historyState}
          />
        )}

        {!tickerParam && !companyLoading && !directoryLoading && (
          <div className="rounded-2xl border border-white/[0.08] bg-[#151922] px-6 py-12 text-center text-sm text-[#94a3b8]">
            Pick a company to open its 10-year annual dashboard.
          </div>
        )}
      </main>
    </div>
  );
}
