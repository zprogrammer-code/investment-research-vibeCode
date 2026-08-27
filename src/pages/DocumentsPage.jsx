import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Calendar, Layers, Search } from 'lucide-react';

export default function DocumentsPage() {
  const [data, setData] = useState(null);
  const [selectedTicker, setSelectedTicker] = useState('MSFT');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function loadDocuments() {
      try {
        const res = await fetch('/data/filings_summary.json');
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.warn('Could not load filings_summary.json', err);
      }
    }
    loadDocuments();
  }, []);

  const tickers = data?.tickers ? Object.keys(data.tickers) : ['MSFT', 'GOOG', 'AMZN'];
  const filingsForTicker = (data?.tickers && data.tickers[selectedTicker]) || [];

  const filteredFilings = filingsForTicker.filter((f) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      f.form.toLowerCase().includes(q) ||
      f.date.includes(q) ||
      Object.keys(f.sections || {}).some((s) => s.toLowerCase().includes(q))
    );
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased">
      <header className="border-b border-slate-900 bg-slate-900/80 px-4 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link
            to="/"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:border-emerald-500/50 hover:text-white"
          >
            ← Home
          </Link>
          <div className="text-xs text-slate-500 font-mono">
            SEC RESEARCH REPOSITORY // AUTOMATED PIPELINE FEED
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">SEC Documents & Parsed Sections</h1>
            <p className="mt-2 text-sm text-slate-400">
              Institutional EDGAR raw and section-parsed filings extracted via Python pipeline.
            </p>
          </div>
          {data?.lastUpdated && (
            <div className="text-right bg-slate-900/60 border border-slate-800 px-3.5 py-2 rounded-xl">
              <span className="text-[10px] font-mono uppercase text-emerald-400 block">Repository Synced</span>
              <span className="text-xs font-mono text-slate-400">
                {new Date(data.lastUpdated).toLocaleString()}
              </span>
            </div>
          )}
        </div>

        {/* Ticker Selector & Search */}
        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
          <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 gap-1">
            {tickers.map((t) => (
              <button
                key={t}
                onClick={() => setSelectedTicker(t)}
                className={`px-4 py-2 text-sm font-mono font-bold rounded-lg transition ${
                  selectedTicker === t
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="relative min-w-[240px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search forms, sections, dates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Filings List */}
        <div className="mt-8 space-y-6">
          {filteredFilings.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-10 text-center text-slate-500 font-mono text-sm">
              No parsed documents found for {selectedTicker}.
            </div>
          ) : (
            filteredFilings.map((filing, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 shadow-xl space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
                  <div className="flex items-center gap-3">
                    <span className="rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 font-mono font-bold text-emerald-300 text-sm">
                      {filing.form}
                    </span>
                    <span className="font-mono text-lg font-semibold text-white">{filing.ticker}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                    <Calendar size={14} className="text-slate-500" />
                    <span>Filing Date: {filing.date}</span>
                    <span className="text-slate-600">·</span>
                    <Layers size={14} className="text-slate-500" />
                    <span>{filing.files?.length || 0} files parsed</span>
                  </div>
                </div>

                {/* Parsed Sections Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                  {Object.entries(filing.sections || {}).map(([secName, secInfo]) => (
                    <div
                      key={secName}
                      className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FileText size={14} className="text-emerald-400" />
                          <span className="font-mono text-xs font-bold uppercase text-slate-200">
                            Section: {secName}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500">
                          {secInfo.length ? `${(secInfo.length / 1000).toFixed(1)}k chars` : ''}
                        </span>
                      </div>
                      {secInfo.preview && (
                        <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                          {secInfo.preview}...
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}

