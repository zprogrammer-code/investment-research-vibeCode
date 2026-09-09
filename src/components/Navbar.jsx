import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Zap, Menu, BookOpen } from 'lucide-react';
import NavDrawer from './NavDrawer.jsx';
import SubmitEquationModal from './SubmitEquationModal.jsx';

export default function Navbar({ backTo = null, contextBadge = null }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [equationModalOpen, setEquationModalOpen] = useState(false);

  return (
    <>
      <header className="border-b border-white/[0.08] bg-[#0b0e14]/80 px-4 py-3.5 backdrop-blur sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          {/* Left Brand Mark / Back Link */}
          <div className="flex items-center gap-4">
            {backTo ? (
              <Link
                to={backTo}
                className="rounded-xl border border-white/[0.08] bg-[#151922] px-3 py-1.5 text-xs sm:text-sm font-mono font-medium text-[#f1f5f9] transition hover:border-indigo-500/40 hover:text-white shadow-sm"
              >
                ← Home
              </Link>
            ) : null}

            <Link to="/" className="flex items-center gap-2.5 sm:gap-3 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.3)] transition group-hover:border-indigo-500/60 group-hover:scale-105">
                <Zap size={18} />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-base sm:text-lg font-extrabold tracking-tight text-white font-sans">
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
          </div>

          {/* Center / Context Tag (Desktop) */}
          <div className="hidden md:flex items-center gap-3">
            {contextBadge ? (
              <span className="text-xs font-mono text-[#94a3b8]">
                {contextBadge}
              </span>
            ) : (
              <span className="text-xs font-mono text-[#94a3b8]">
                // SEC EDGAR v2.4 · LIVE MARKET INTELLIGENCE
              </span>
            )}
          </div>

          {/* Right Action Cluster: Quick Links & Hamburger Drawer Button */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              to="/equations"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#151922] px-3 py-1.5 text-xs font-mono font-medium text-[#94a3b8] hover:text-[#f1f5f9] hover:border-white/[0.16] hover:bg-[#1e2430] transition shadow-sm"
            >
              <BookOpen size={13} className="text-amber-400" />
              <span>Equations</span>
            </Link>

            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-mono font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Sync
            </span>

            {/* Sleek Hamburger Menu Button */}
            <button
              onClick={() => setDrawerOpen(true)}
              className="flex items-center justify-center h-9 w-9 rounded-xl border border-white/[0.08] bg-[#151922] text-[#f1f5f9] hover:bg-[#1e2430] hover:border-white/[0.16] hover:text-white transition shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/40"
              aria-label="Open Navigation Drawer"
            >
              <Menu size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Persistent Navigation Drawer */}
      <NavDrawer 
        isOpen={drawerOpen} 
        onClose={() => setDrawerOpen(false)} 
        onOpenEquationModal={() => setEquationModalOpen(true)} 
      />

      {/* Global Submit Equation Modal */}
      <SubmitEquationModal 
        isOpen={equationModalOpen} 
        onClose={() => setEquationModalOpen(false)} 
      />
    </>
  );
}
