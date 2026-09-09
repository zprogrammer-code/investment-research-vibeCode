import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  X, Zap, Home, Cpu, FileText, Sliders, TrendingUp, 
  BookOpen, Video, PlusCircle, ExternalLink, Sparkles, 
  Layers, ArrowRight, ShieldCheck, ChevronRight
} from 'lucide-react';

export default function NavDrawer({ isOpen, onClose, onOpenEquationModal }) {
  const location = useLocation();

  // Close drawer on route change
  useEffect(() => {
    onClose();
  }, [location.pathname]);

  // Close on Escape key press
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop overlay */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-out Drawer Panel */}
      <div 
        className="relative z-50 flex flex-col w-full max-w-sm sm:max-w-md h-full bg-[#151922] border-l border-white/[0.08] shadow-2xl animate-in slide-in-from-right duration-250 text-[#f1f5f9] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] p-5 bg-[#0b0e14]">
          <Link to="/" onClick={onClose} className="flex items-center gap-3 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.3)] transition group-hover:border-indigo-500/60 group-hover:scale-105">
              <Zap size={18} />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-tight text-white font-sans">
                  Quantext
                </span>
                <span className="rounded bg-indigo-500/15 border border-indigo-500/30 px-1.5 py-0.2 text-[9px] font-mono font-semibold text-indigo-300">
                  PRO
                </span>
              </div>
              <span className="text-[10px] font-mono text-[#94a3b8] tracking-wider uppercase">
                by Hillcrest Capital
              </span>
            </div>
          </Link>

          <button
            onClick={onClose}
            className="flex items-center justify-center h-8 w-8 rounded-xl border border-white/[0.08] bg-[#151922] text-[#94a3b8] hover:text-white hover:bg-[#1e2430] transition shadow-sm"
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        </div>

        {/* Drawer Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* ========================================================================= */}
          {/* 1. ECOSYSTEM PORTALS */}
          {/* ========================================================================= */}
          <div className="space-y-2">
            <div className="px-2 text-[10px] font-mono font-bold uppercase tracking-widest text-[#94a3b8] flex items-center justify-between">
              <span>Ecosystem Portals</span>
              <span className="text-emerald-400 font-semibold">5 Active</span>
            </div>
            <div className="space-y-1">
              {[
                { label: 'Research Hub', to: '/', icon: Home, desc: 'Macro reports & conviction baskets', exact: true },
                { label: 'QuantVault (Bot Foundry)', to: '/#bot-foundry', icon: Cpu, badge: 'Foundry Active', badgeColor: 'text-indigo-300 border-indigo-500/30 bg-indigo-500/10' },
                { label: 'SEC Documents & Readers', to: '/documents', icon: FileText, desc: 'Parsed 10-K, 10-Q & 8-K executive summaries' },
                { label: 'Scenarios & Risk Models', to: '/scenarios', icon: Sliders, desc: 'Hyperscaler stress-testing & value stack' },
                { label: 'Watchlist Analytics', to: '/watchlist', icon: TrendingUp, desc: 'Live Polygon financial charts & multiples' },
              ].map((item) => {
                const Icon = item.icon;
                const isActive = item.exact 
                  ? location.pathname === item.to 
                  : location.pathname === item.to || (item.to !== '/' && location.pathname.startsWith(item.to));

                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={onClose}
                    className={`flex items-start gap-3 p-3 rounded-xl border transition-all duration-150 ${
                      isActive
                        ? 'bg-[#1e2430] border-indigo-500/40 shadow-sm text-white'
                        : 'border-transparent bg-transparent hover:bg-[#1e2430]/60 hover:border-white/[0.08] text-[#94a3b8] hover:text-[#f1f5f9]'
                    }`}
                  >
                    <span className={`p-1.5 rounded-lg border mt-0.5 ${
                      isActive 
                        ? 'bg-indigo-600/20 border-indigo-500/40 text-indigo-300' 
                        : 'bg-[#0b0e14] border-white/[0.08] text-[#94a3b8]'
                    }`}>
                      <Icon size={16} />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-white tracking-tight">{item.label}</span>
                        {item.badge && (
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${item.badgeColor}`}>
                            {item.badge}
                          </span>
                        )}
                      </div>
                      {item.desc && (
                        <p className="text-xs text-[#94a3b8] truncate mt-0.5">{item.desc}</p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* ========================================================================= */}
          {/* 2. INTELLECTUAL TOOLKIT */}
          {/* ========================================================================= */}
          <div className="space-y-2">
            <div className="px-2 text-[10px] font-mono font-bold uppercase tracking-widest text-[#94a3b8]">
              Intellectual Toolkit
            </div>
            <div className="space-y-1">
              <Link
                to="/equations"
                onClick={onClose}
                className={`flex items-start gap-3 p-3 rounded-xl border transition-all duration-150 ${
                  location.pathname === '/equations'
                    ? 'bg-[#1e2430] border-indigo-500/40 shadow-sm text-white'
                    : 'border-transparent bg-transparent hover:bg-[#1e2430]/60 hover:border-white/[0.08] text-[#94a3b8] hover:text-[#f1f5f9]'
                }`}
              >
                <span className="p-1.5 rounded-lg border bg-[#0b0e14] border-white/[0.08] text-amber-400 mt-0.5">
                  <BookOpen size={16} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white tracking-tight">Famous Equations</span>
                    <span className="text-[10px] font-mono font-bold text-amber-400 border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 rounded-full">
                      New
                    </span>
                  </div>
                  <p className="text-xs text-[#94a3b8] truncate mt-0.5">
                    Cobb-Douglas, Rule of 25, Kelly Criterion
                  </p>
                </div>
              </Link>

              {/* The Final Analysis (TFA) Desk */}
              <a
                href="https://www.youtube.com/@HillcrestCapital"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 p-3 rounded-xl border border-transparent bg-transparent hover:bg-[#1e2430]/60 hover:border-white/[0.08] text-[#94a3b8] hover:text-[#f1f5f9] transition"
              >
                <span className="p-1.5 rounded-lg border bg-[#0b0e14] border-white/[0.08] text-rose-400 mt-0.5">
                  <Video size={16} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white tracking-tight">The Final Analysis with Hillcrest Capital</span>
                    <ExternalLink size={13} className="text-[#94a3b8]" />
                  </div>
                  <p className="text-xs text-[#94a3b8] truncate mt-0.5">
                    Institutional video breakdowns & media notes
                  </p>
                </div>
              </a>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* 3. COMMUNITY & INTERACTIVE */}
          {/* ========================================================================= */}
          <div className="space-y-2">
            <div className="px-2 text-[10px] font-mono font-bold uppercase tracking-widest text-[#94a3b8]">
              Community & Interactive
            </div>
            <div className="space-y-1">
              <button
                onClick={() => {
                  onClose();
                  onOpenEquationModal();
                }}
                className="w-full text-left flex items-start gap-3 p-3 rounded-xl border border-dashed border-indigo-500/30 bg-indigo-950/15 hover:bg-indigo-950/30 hover:border-indigo-500/60 transition group"
              >
                <span className="p-1.5 rounded-lg border bg-indigo-900/40 border-indigo-500/40 text-indigo-300 mt-0.5 group-hover:scale-105 transition">
                  <PlusCircle size={16} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white tracking-tight">Submit an Equation</span>
                    <ArrowRight size={13} className="text-indigo-400 group-hover:translate-x-0.5 transition" />
                  </div>
                  <p className="text-xs text-indigo-300/80 truncate mt-0.5">
                    Propose mathematical frameworks for review
                  </p>
                </div>
              </button>

              <a
                href="#building-quantext"
                onClick={onClose}
                className="flex items-start gap-3 p-3 rounded-xl border border-transparent bg-transparent hover:bg-[#1e2430]/60 hover:border-white/[0.08] text-[#94a3b8] hover:text-[#f1f5f9] transition"
              >
                <span className="p-1.5 rounded-lg border bg-[#0b0e14] border-white/[0.08] text-emerald-400 mt-0.5">
                  <Sparkles size={16} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white tracking-tight">"Building Quantext" Index</span>
                    <ChevronRight size={14} className="text-[#94a3b8]" />
                  </div>
                  <p className="text-xs text-[#94a3b8] truncate mt-0.5">
                    Behind the scenes development changelogs
                  </p>
                </div>
              </a>
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="border-t border-white/[0.08] p-4 bg-[#0b0e14] text-xs font-mono text-[#94a3b8] flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <ShieldCheck size={14} /> SEC EDGAR Sync v2.4
            </span>
            <span className="text-slate-500">Node // 5173</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            Hillcrest Capital Quantitative Foundry © 2026
          </div>
        </div>
      </div>
    </div>
  );
}
