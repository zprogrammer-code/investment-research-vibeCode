import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  FileText, Calendar, Layers, Search, Copy, Check, X, 
  BookOpen, Sparkles, Filter, ExternalLink, Activity, 
  TrendingUp, ShieldAlert, DollarSign, Clock, ArrowRight,
  Maximize2, ChevronDown, ChevronUp, Cpu, BarChart3, 
  Building2, Shield, AlertTriangle, Lightbulb, PieChart
} from 'lucide-react';

const TICKER_NAMES = {
  MSFT: 'Microsoft Corporation',
  GOOG: 'Alphabet Inc. (Google)',
  AMZN: 'Amazon.com, Inc.'
};

function getSectionIcon(rawKey) {
  switch (rawKey) {
    case 'financials':
      return <DollarSign size={16} className="text-emerald-400 shrink-0" />;
    case 'mdna':
      return <TrendingUp size={16} className="text-sky-400 shrink-0" />;
    case 'risk_factors':
      return <ShieldAlert size={16} className="text-rose-400 shrink-0" />;
    case 'earnings':
      return <Activity size={16} className="text-amber-400 shrink-0" />;
    case 'business':
      return <BookOpen size={16} className="text-indigo-400 shrink-0" />;
    case 'other_events':
      return <Sparkles size={16} className="text-purple-400 shrink-0" />;
    default:
      return <FileText size={16} className="text-slate-400 shrink-0" />;
  }
}

function getBadgeStyles(badgeColor) {
  switch (badgeColor) {
    case 'emerald':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'sky':
      return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    case 'amber':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case 'purple':
      return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
    case 'indigo':
      return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
    case 'blue':
      return 'bg-blue-500/15 text-blue-300 border-blue-500/30';
    default:
      return 'bg-slate-800 text-slate-300 border-slate-700';
  }
}

export default function DocumentsPage() {
  const [data, setData] = useState(null);
  const [selectedTicker, setSelectedTicker] = useState('MSFT');
  const [formFilter, setFormFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Section Reader Modal State
  const [activeModal, setActiveModal] = useState(null); // { filing, sectionKey, section }
  const [showRawText, setShowRawText] = useState(false); // Collapsible raw text accordion (default closed)
  const [copied, setCopied] = useState(false);
  const [readerFontMono, setReaderFontMono] = useState(false);
  const [modalSearch, setModalSearch] = useState('');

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

  // Keyboard shortcut (Esc) to close modal
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && activeModal) {
        setActiveModal(null);
        setShowRawText(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModal]);

  const handleOpenModal = (filing, sectionKey, section) => {
    setActiveModal({ filing, sectionKey, section });
    setShowRawText(false); // Reset accordion to closed when opening a new section
    setModalSearch('');
  };

  const handleCopyText = (text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const tickers = data?.tickers ? Object.keys(data.tickers) : ['MSFT', 'GOOG', 'AMZN'];
  const filingsForTicker = (data?.tickers && data.tickers[selectedTicker]) || [];

  // Filter filings by form & search query and exclude empty or controls-only filings
  const filteredFilings = filingsForTicker.filter((f) => {
    // Exclude controls from sections
    const visibleSections = Object.entries(f.sections || {}).filter(([key]) => key !== 'controls');
    if (visibleSections.length === 0) return false;

    if (formFilter !== 'ALL' && f.form !== formFilter) {
      return false;
    }
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      f.form.toLowerCase().includes(q) ||
      f.date.includes(q) ||
      (f.title && f.title.toLowerCase().includes(q)) ||
      (f.badge && f.badge.toLowerCase().includes(q)) ||
      visibleSections.some(
        ([key, sec]) =>
          key.toLowerCase().includes(q) ||
          (sec.name && sec.name.toLowerCase().includes(q)) ||
          (sec.preview && sec.preview.toLowerCase().includes(q))
      )
    );
  });

  return (
    <div className="min-h-screen bg-[#0b0e14] text-[#f1f5f9] font-sans antialiased relative selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Top Ambient Space Glow */}
      <div 
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.12),_transparent_70%)]" 
        aria-hidden="true" 
      />

      {/* Header */}
      <header className="border-b border-white/[0.08] bg-[#0b0e14]/80 px-4 py-4 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="rounded-lg border border-white/[0.08] bg-[#151922] px-3 py-1.5 text-sm font-medium text-[#f1f5f9] transition hover:border-indigo-500/40 hover:text-white"
            >
              ← Home
            </Link>
            <span className="hidden sm:inline-block text-xs font-mono text-[#94a3b8]">
              // INSTITUTIONAL EDGAR PARSER & RESEARCH REPOSITORY
            </span>
          </div>
          {data?.lastUpdated && (
            <div className="flex items-center gap-2 text-right">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-xs font-mono text-[#94a3b8]">
                Pipeline Synced: {new Date(data.lastUpdated).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
            </div>
          )}
        </div>
      </header>

      <main className="relative mx-auto max-w-7xl px-4 py-8">
        {/* Title Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div>
            <span className="text-xs font-semibold font-mono uppercase tracking-widest text-emerald-400">
              SEC Intelligence Base
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-[#f1f5f9] mt-1">
              Filing Documents & Institutional Summaries
            </h1>
            <p className="mt-1.5 text-sm text-[#94a3b8] max-w-2xl leading-relaxed">
              Digestible executive summaries, segment breakdowns, and risk factors extracted from 10-K, 10-Q, and 8-K filings with raw SEC text backup.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="bg-[#151922] border border-white/[0.08] rounded-xl px-4 py-2 text-right shadow-md">
              <div className="text-xs text-[#94a3b8] font-mono">Cataloged Sections</div>
              <div className="text-lg font-mono font-bold text-emerald-400">
                {data?.totalSectionsCount || 0}
              </div>
            </div>
          </div>
        </div>

        {/* Ticker Selector Tabs */}
        <div className="mt-6 flex flex-wrap gap-3">
          {tickers.map((t) => {
            const count = data?.tickers ? (data.tickers[t] || []).length : 0;
            const isSelected = selectedTicker === t;
            return (
              <button
                key={t}
                onClick={() => setSelectedTicker(t)}
                className={`flex items-center gap-3 px-5 py-3 rounded-2xl border transition text-left ${
                  isSelected
                    ? 'bg-[#1a1f2b] border-indigo-500/50 shadow-lg shadow-indigo-950/20 ring-1 ring-indigo-500/30'
                    : 'bg-[#151922] border-white/[0.08] hover:border-white/[0.14] hover:bg-[#1a1f2b] text-[#94a3b8]'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`font-mono font-bold text-base ${isSelected ? 'text-white' : 'text-[#f1f5f9]'}`}>
                      {t}
                    </span>
                    <span className="text-xs font-mono bg-[#0b0e14] text-emerald-400 px-2 py-0.5 rounded-full border border-white/[0.08]">
                      {count} filings
                    </span>
                  </div>
                  <div className="text-xs text-[#94a3b8] mt-0.5">
                    {TICKER_NAMES[t] || t}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Form Filter Chips & Search Bar */}
        <div className="mt-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-[#151922] p-3 rounded-2xl border border-white/[0.08] shadow-md">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#94a3b8] font-mono uppercase px-2 flex items-center gap-1.5">
              <Filter size={13} /> Filter:
            </span>
            {[
              { id: 'ALL', label: 'All Filings' },
              { id: '10-K', label: '10-K (Annual)' },
              { id: '10-Q', label: '10-Q (Quarterly)' },
              { id: '8-K', label: '8-K (Events & Earnings)' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFormFilter(f.id)}
                className={`px-3 py-1.5 text-xs font-mono rounded-lg transition ${
                  formFilter === f.id
                    ? 'bg-[#1e2430] text-white font-bold border border-indigo-500/50 shadow-sm'
                    : 'text-[#94a3b8] hover:text-[#f1f5f9]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[280px]">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
            <input
              type="text"
              placeholder="Search sections, keywords, items..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#0b0e14] border border-white/[0.08] rounded-xl pl-10 pr-3 py-1.5 text-sm text-[#f1f5f9] placeholder-[#94a3b8] focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Filings List Cards */}
        <div className="mt-8 space-y-6">
          {filteredFilings.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#151922] p-12 text-center text-[#94a3b8] font-mono text-sm">
              No filings match your current filter or search criteria for {selectedTicker}.
            </div>
          ) : (
            filteredFilings.map((filing, fIdx) => {
              const badgeClass = getBadgeStyles(filing.badgeColor);
              // Filter out controls section from cards
              const visibleSections = Object.entries(filing.sections || {}).filter(([key]) => key !== 'controls');

              return (
                <article
                  key={`${filing.date}_${filing.form}_${fIdx}`}
                  className="rounded-2xl border border-white/[0.08] bg-[#151922] p-6 shadow-xl space-y-5 transition hover:border-white/[0.14]"
                >
                  {/* Filing Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className={`px-3 py-1 text-xs font-mono font-bold rounded-lg border uppercase tracking-wider ${badgeClass}`}>
                        {filing.badge || filing.form}
                      </span>
                      <h2 className="text-lg font-bold text-[#f1f5f9] font-sans">
                        {filing.title}
                      </h2>
                    </div>

                    <div className="flex items-center gap-3 text-xs font-mono text-[#94a3b8]">
                      <div className="flex items-center gap-1.5 bg-[#0b0e14] px-2.5 py-1 rounded-lg border border-white/[0.08]">
                        <Calendar size={13} className="text-[#94a3b8]" />
                        <span>Filed: {filing.date}</span>
                      </div>
                      <div className="flex items-center gap-1.5 bg-[#0b0e14] px-2.5 py-1 rounded-lg border border-white/[0.08]">
                        <Layers size={13} className="text-[#94a3b8]" />
                        <span>{visibleSections.length} {visibleSections.length === 1 ? 'section' : 'sections'} parsed</span>
                      </div>
                    </div>
                  </div>

                  {/* Section Cards Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {visibleSections.map(([secKey, sec]) => {
                      const hasCapex = sec.capexHighlights && sec.capexHighlights.length > 0;
                      const isBusiness = secKey === 'business';
                      const isRisk = secKey === 'risk_factors';

                      let cardAccent = 'border-white/[0.08] bg-[#0b0e14] hover:border-indigo-500/40 hover:bg-[#10141d]';
                      if (isBusiness) {
                        cardAccent = 'border-indigo-500/30 bg-indigo-950/20 hover:border-indigo-400/60 hover:bg-indigo-950/35';
                      } else if (isRisk) {
                        cardAccent = 'border-rose-500/30 bg-rose-950/20 hover:border-rose-400/60 hover:bg-rose-950/35';
                      }

                      return (
                        <div
                          key={secKey}
                          onClick={() => handleOpenModal(filing, secKey, sec)}
                          className={`group relative flex flex-col justify-between rounded-xl border p-4 transition-all duration-200 cursor-pointer shadow-md hover:shadow-[0_0_20px_rgba(99,102,241,0.12)] ${cardAccent}`}
                        >
                          <div className="space-y-2.5">
                            {/* Card Top Title & Icon */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2">
                                {getSectionIcon(secKey)}
                                <span className="font-mono text-xs font-bold uppercase text-[#f1f5f9] group-hover:text-indigo-300 transition">
                                  {sec.name}
                                </span>
                              </div>
                              <Maximize2 size={13} className="text-[#94a3b8] group-hover:text-indigo-400 transition shrink-0" />
                            </div>

                            {/* Section item tag and metrics */}
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#94a3b8]">
                              {sec.itemTag && (
                                <span className="text-[10px] bg-[#151922] text-[#f1f5f9] px-1.5 py-0.5 rounded border border-white/[0.08] font-semibold">
                                  {sec.itemTag}
                                </span>
                              )}
                              <span>{(sec.length / 1000).toFixed(1)}k chars</span>
                              <span>·</span>
                              <span>{sec.wordCount?.toLocaleString() || 0} words</span>
                              {hasCapex && (
                                <>
                                  <span>·</span>
                                  <span className="text-emerald-400 flex items-center gap-1 font-semibold">
                                    <Sparkles size={10} /> Capex
                                  </span>
                                </>
                              )}
                            </div>

                            {/* Clean Text or Summary Preview */}
                            <div className="text-xs text-[#94a3b8] leading-relaxed line-clamp-3 whitespace-pre-line">
                              {sec.preview || 'Clean section extracted. Click to inspect executive takeaways.'}
                            </div>
                          </div>

                          {/* Card Footer action hint */}
                          <div className="mt-4 pt-2.5 border-t border-white/[0.08] flex items-center justify-between text-[11px] font-mono text-[#94a3b8] group-hover:text-indigo-400 transition">
                            <span>Read Executive Summary</span>
                            <ArrowRight size={13} className="group-hover:translate-x-1 transition" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </main>

      {/* ========================================================================= */}
      {/* SECTION READER MODAL (Executive Takeaways & Raw Text) */}
      {/* ========================================================================= */}
      {activeModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0b0e14]/85 backdrop-blur-md"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="relative flex flex-col w-full max-w-5xl max-h-[92vh] bg-[#151922] border border-white/[0.08] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] p-5 bg-[#0b0e14]">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="px-2.5 py-0.5 text-xs font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 rounded-md">
                    {activeModal.filing.ticker}
                  </span>
                  <span className="px-2.5 py-0.5 text-xs font-mono bg-[#151922] text-[#f1f5f9] border border-white/[0.08] rounded-md">
                    {activeModal.filing.form}
                  </span>
                  {activeModal.section.itemTag && (
                    <span className="px-2 py-0.5 text-[11px] font-mono bg-[#151922] text-[#94a3b8] border border-white/[0.08] rounded-md">
                      {activeModal.section.itemTag}
                    </span>
                  )}
                  <span className="text-xs font-mono text-[#94a3b8] flex items-center gap-1">
                    <Calendar size={12} className="text-[#94a3b8]" />
                    {activeModal.filing.date}
                  </span>
                  <span className="text-xs text-slate-600">·</span>
                  <span className="text-xs text-[#94a3b8] font-mono">
                    {activeModal.filing.title}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-[#f1f5f9] flex items-center gap-2">
                  {getSectionIcon(activeModal.sectionKey)}
                  {activeModal.section.name}
                </h3>
              </div>

              {/* Close Button */}
              <div className="flex items-center gap-2 self-end sm:self-center">
                <button
                  onClick={() => setActiveModal(null)}
                  className="p-2 rounded-xl bg-[#151922] border border-white/[0.08] text-[#94a3b8] hover:text-white hover:bg-[#1e2430] transition"
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Modal Body: Executive Takeaways View */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* TOP FINANCIAL & OPERATIONAL SCALE METRICS GRID */}
              {activeModal.section.structuredSummary?.metrics && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {Object.entries(activeModal.section.structuredSummary.metrics).map(([mKey, mVal]) => (
                    <div key={mKey} className="bg-[#0b0e14] p-3 rounded-xl border border-white/[0.08] shadow-inner">
                      <div className="text-[11px] font-mono text-[#94a3b8]">{mKey}</div>
                      <div className="text-base font-bold font-mono text-[#f1f5f9] mt-1">{mVal}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* ========================================================================= */}
              {/* 1. BUSINESS OVERVIEW SECTION TAKEAWAYS */}
              {/* ========================================================================= */}
              {activeModal.sectionKey === 'business' && activeModal.section.structuredSummary && (
                <div className="space-y-6">
                  {/* Core Business Model & Mission */}
                  <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e14] p-5 space-y-3 shadow-inner">
                    <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-indigo-300">
                      <Building2 size={15} /> Core Business Model & Mission
                    </div>
                    <ul className="space-y-2 text-sm text-[#94a3b8] leading-relaxed">
                      {activeModal.section.structuredSummary.businessModel?.map((point, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 mt-2 shrink-0"></span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Primary Operating Segments */}
                  {activeModal.section.structuredSummary.segments && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
                        <PieChart size={15} className="text-indigo-400" /> Revenue & Operating Segments
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {activeModal.section.structuredSummary.segments.map((seg, sIdx) => (
                          <div key={sIdx} className="bg-[#0b0e14] p-4 rounded-xl border border-white/[0.08] space-y-2 shadow-inner">
                            <div className="text-sm font-bold text-indigo-200">{seg.name}</div>
                            <p className="text-xs text-[#94a3b8] leading-relaxed">{seg.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Strategic Priorities & Competitive Moats */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Priorities */}
                    <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e14] p-5 space-y-3 shadow-inner">
                      <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                        <Lightbulb size={15} /> Strategic Priorities
                      </div>
                      <ul className="space-y-2 text-xs text-[#94a3b8] leading-relaxed">
                        {activeModal.section.structuredSummary.strategicPriorities?.map((item, pIdx) => (
                          <li key={pIdx} className="flex items-start gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0"></span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Competitive Moats */}
                    <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e14] p-5 space-y-3 shadow-inner">
                      <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-sky-400">
                        <Shield size={15} /> Competitive Moats & Ecosystem
                      </div>
                      <ul className="space-y-2 text-xs text-[#94a3b8] leading-relaxed">
                        {activeModal.section.structuredSummary.competitiveMoats?.map((item, mIdx) => (
                          <li key={mIdx} className="flex items-start gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-sky-400 mt-1.5 shrink-0"></span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* ========================================================================= */}
              {/* 2. RISK FACTORS SECTION TAKEAWAYS */}
              {/* ========================================================================= */}
              {activeModal.sectionKey === 'risk_factors' && activeModal.section.structuredSummary && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-rose-400">
                    <ShieldAlert size={15} /> Material Risk Factors & Vulnerability Analysis
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activeModal.section.structuredSummary.riskCategories?.map((rc, rIdx) => (
                      <div key={rIdx} className="bg-[#0b0e14] p-4 rounded-xl border border-rose-500/20 space-y-2 shadow-inner">
                        <div className="text-sm font-bold text-rose-300 flex items-center gap-2">
                          <span className="text-xs font-mono text-rose-400/80">0{rIdx + 1}.</span>
                          {rc.category}
                        </div>
                        <p className="text-xs text-[#94a3b8] leading-relaxed">{rc.details}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ========================================================================= */}
              {/* 3. MD&A SECTION TAKEAWAYS */}
              {/* ========================================================================= */}
              {activeModal.sectionKey === 'mdna' && activeModal.section.structuredSummary && (
                <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e14] p-5 space-y-3 shadow-inner">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-sky-300">
                    <TrendingUp size={15} /> Management's Discussion & Operational Highlights
                  </div>
                  <ul className="space-y-2.5 text-sm text-[#94a3b8] leading-relaxed">
                    {activeModal.section.structuredSummary.keyDiscussionPoints?.map((pt, pIdx) => (
                      <li key={pIdx} className="flex items-start gap-2.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-sky-400 mt-2 shrink-0"></span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* ========================================================================= */}
              {/* 4. FINANCIAL STATEMENTS SECTION TAKEAWAYS */}
              {/* ========================================================================= */}
              {activeModal.sectionKey === 'financials' && activeModal.section.structuredSummary && (
                <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e14] p-5 space-y-3 shadow-inner">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-emerald-300">
                    <DollarSign size={15} /> Financial Position & Balance Sheet Health
                  </div>
                  <ul className="space-y-2.5 text-sm text-[#94a3b8] leading-relaxed">
                    {activeModal.section.structuredSummary.financialHighlights?.map((pt, pIdx) => (
                      <li key={pIdx} className="flex items-start gap-2.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 mt-2 shrink-0"></span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* ========================================================================= */}
              {/* 5. DEFAULT EXECUTIVE BULLETS (EARNINGS, 8-K, OTHER) */}
              {/* ========================================================================= */}
              {['earnings', 'other_events'].includes(activeModal.sectionKey) && activeModal.section.executiveBullets && (
                <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e14] p-5 space-y-3 shadow-inner">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-amber-400">
                    <Sparkles size={15} /> Key Disclosures & Earnings Takeaways
                  </div>
                  <ul className="space-y-2.5 text-sm text-slate-200 leading-relaxed">
                    {activeModal.section.executiveBullets.map((bullet, bIdx) => (
                      <li key={bIdx} className="flex items-start gap-2.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400 mt-2 shrink-0"></span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* CAPEX EXCERPTS CALLOUT IF AVAILABLE */}
              {activeModal.section.capexHighlights && activeModal.section.capexHighlights.length > 0 && (
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-emerald-300">
                    <Sparkles size={14} /> Key Capex & Infrastructure Highlights Extracted:
                  </div>
                  <div className="space-y-2 pl-4 border-l-2 border-emerald-500/40">
                    {activeModal.section.capexHighlights.map((snippet, sIdx) => (
                      <p key={sIdx} className="text-xs text-emerald-100/90 leading-relaxed italic">
                        "{snippet}"
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* ========================================================================= */}
              {/* COLLAPSIBLE RAW SEC TEXT ACCORDION (Default Closed) */}
              {/* ========================================================================= */}
              <div className="pt-2 border-t border-white/[0.08]">
                <button
                  onClick={() => setShowRawText(!showRawText)}
                  className="w-full flex items-center justify-between p-4 rounded-xl bg-[#0b0e14] border border-white/[0.08] hover:border-white/[0.14] hover:bg-[#1a1f2b] transition text-left shadow-inner"
                >
                  <div className="flex items-center gap-3">
                    <FileText size={16} className="text-[#94a3b8]" />
                    <div>
                      <div className="text-xs font-mono font-bold text-[#f1f5f9] uppercase">
                        {showRawText ? 'Hide Raw SEC Filing Text' : 'View Raw SEC Filing Text'}
                      </div>
                      <div className="text-[11px] font-mono text-[#94a3b8]">
                        {activeModal.section.length.toLocaleString()} characters · {activeModal.section.wordCount?.toLocaleString() || 0} words
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono text-[#94a3b8]">
                    <span>{showRawText ? 'Collapse' : 'Expand'}</span>
                    {showRawText ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </div>
                </button>

                {showRawText && (
                  <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#0b0e14] p-5 space-y-4 shadow-inner">
                    {/* Controls Bar inside Accordion */}
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-[#94a3b8] bg-[#151922] p-3 rounded-xl border border-white/[0.08]">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setReaderFontMono(!readerFontMono)}
                          className={`px-3 py-1 rounded-lg border transition ${
                            readerFontMono
                              ? 'bg-[#1e2430] text-emerald-400 border-emerald-500/40'
                              : 'bg-[#0b0e14] text-[#94a3b8] border-white/[0.08] hover:text-white'
                          }`}
                        >
                          {readerFontMono ? 'Mono: ON' : 'Mono: OFF'}
                        </button>
                        <button
                          onClick={() => handleCopyText(activeModal.section.content)}
                          className="flex items-center gap-1.5 bg-[#0b0e14] hover:bg-[#1e2430] text-[#f1f5f9] border border-white/[0.08] px-3 py-1 rounded-lg transition"
                        >
                          {copied ? (
                            <>
                              <Check size={13} className="text-emerald-400" />
                              <span className="text-emerald-400">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy size={13} className="text-[#94a3b8]" />
                              <span>Copy Text</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <Search size={13} className="text-[#94a3b8]" />
                        <input
                          type="text"
                          placeholder="Find in section..."
                          value={modalSearch}
                          onChange={(e) => setModalSearch(e.target.value)}
                          className="bg-[#0b0e14] border border-white/[0.08] rounded px-2.5 py-0.5 text-xs text-[#f1f5f9] placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    {/* Clean Raw Content */}
                    <div
                      className={`text-sm leading-relaxed whitespace-pre-wrap max-h-[500px] overflow-y-auto p-4 bg-[#0b0e14] rounded-xl border border-white/[0.08] ${
                        readerFontMono ? 'font-mono text-xs text-slate-300' : 'font-sans text-slate-200'
                      }`}
                    >
                      {activeModal.section.content || activeModal.section.preview || 'No text content available.'}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="border-t border-white/[0.08] px-6 py-3 bg-[#0b0e14] flex items-center justify-between text-xs font-mono text-[#94a3b8]">
              <span>Press <kbd className="bg-[#151922] px-1.5 py-0.5 rounded border border-white/[0.08] text-[#f1f5f9]">ESC</kbd> to close</span>
              <span>Institutional SEC Filing Intelligence ({activeModal.filing.date})</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
