import { Link } from 'react-router-dom';
import { 
  Zap, TrendingUp, FileText, Layers, ArrowUpRight, 
  ArrowRight, Cpu, Coins, BarChart3, Bot, Sparkles, Activity
} from 'lucide-react';

const researchProjects = [
  {
    id: 'data-processing',
    label: 'AI, Data Processing and Cloud Computing',
    tag: 'Flagship Thesis · 4 Chapters',
    badge: 'Live SEC Sync Active',
    badgeColor: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
    icon: Cpu,
    gradient: 'from-indigo-600/25 via-sky-600/15 to-transparent',
    iconColor: 'text-sky-400',
  },
  {
    id: 'crypto-currencies',
    label: 'Crypto Currencies',
    tag: 'Digital Assets & Protocols',
    badge: 'Macro Cycle',
    badgeColor: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
    icon: Coins,
    gradient: 'from-amber-600/25 via-orange-600/15 to-transparent',
    iconColor: 'text-amber-400',
  },
  {
    id: 'mag7-nasdaq-sp500',
    label: 'The Magnificent 7, and the nasdaq 100 and S&P 500',
    tag: 'Mega-Cap Index Weightings',
    badge: 'Index Valuation',
    badgeColor: 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
    icon: BarChart3,
    gradient: 'from-cyan-600/25 via-blue-600/15 to-transparent',
    iconColor: 'text-cyan-400',
  },
  {
    id: 'fsd-vehicles-robotics',
    label: 'FSD Vehicles and Robotics',
    tag: 'Physical AI & Automation',
    badge: 'Autonomous Systems',
    badgeColor: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
    icon: Bot,
    gradient: 'from-emerald-600/25 via-teal-600/15 to-transparent',
    iconColor: 'text-emerald-400',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#0b0e14] text-[#f1f5f9] font-sans antialiased relative selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* GitHub-Style Ambient Space Glow behind Hero */}
      <div 
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.18),_rgba(168,85,247,0.06),_transparent_70%)]" 
        aria-hidden="true" 
      />

      {/* Top Header Navigation */}
      <header className="border-b border-white/[0.08] bg-[#0b0e14]/80 backdrop-blur sticky top-0 z-30">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.3)]">
              <Zap size={16} />
            </span>
            <div>
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                Institutional Workspace
              </span>
              <div className="text-sm font-mono text-[#94a3b8]">
                // SEC EDGAR v2.4 Active
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-mono font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Feed Sync
            </span>
            <span className="rounded-full border border-white/[0.08] bg-[#151922] px-3 py-1 text-xs font-mono font-medium text-[#94a3b8]">
              Vite 5 · Tailwind
            </span>
            <span className="rounded-full border border-white/[0.08] bg-[#151922] px-3 py-1 text-xs font-mono font-medium text-[#94a3b8]">
              React 18
            </span>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-6xl px-4 py-10 space-y-12">
        {/* ========================================================================= */}
        {/* HERO SECTION */}
        {/* ========================================================================= */}
        <section className="space-y-4">
          {/* Subtle Glowing Brand Pill */}
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/40 bg-indigo-500/10 px-3.5 py-1 text-xs font-mono font-semibold text-indigo-300 shadow-[0_0_24px_rgba(99,102,241,0.35)] backdrop-blur">
            <Sparkles size={13} className="text-indigo-400 animate-pulse" />
            <span>⚡ QUANTITATIVE RESEARCH HUB & BOT FOUNDRY</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#f1f5f9] sm:text-4xl lg:text-5xl text-balance">
              Investment Research & Thesis Workspace
            </h1>
            <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-[#94a3b8] font-medium">
              Institutional macroeconomic modeling, live SEC 10-K parsed disclosures, hyperscaler cloud capex risk analytics, and concentrated portfolio track records.
            </p>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* QUICK NAVIGATION WORKSPACES */}
        {/* ========================================================================= */}
        <section className="grid gap-4 md:grid-cols-3">
          {[
            { 
              title: 'Watchlist', 
              body: 'Real-time multi-ticker tracking, target price metrics, and fundamental key notes in one view.', 
              to: '/watchlist', 
              icon: TrendingUp,
              accent: 'text-emerald-400',
              hoverBorder: 'hover:border-emerald-500/40',
            },
            { 
              title: 'Documents', 
              body: 'Verified SEC 10-K filings, parsed MD&A sections, executive overviews, and collapsible audit records.', 
              to: '/documents', 
              icon: FileText,
              accent: 'text-sky-400',
              hoverBorder: 'hover:border-sky-500/40',
            },
            { 
              title: 'Scenarios', 
              body: 'Hyperscaler cloud capex sensitivity models, RPO contract runway estimates, and growth scenarios.', 
              to: '/scenarios', 
              icon: Layers,
              accent: 'text-purple-400',
              hoverBorder: 'hover:border-purple-500/40',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.title}
                to={card.to}
                className={`group rounded-2xl border border-white/[0.08] bg-[#151922] p-6 shadow-xl transition-all duration-200 hover:-translate-y-0.5 ${card.hoverBorder} hover:bg-[#1a1f2b] hover:shadow-[0_0_25px_rgba(99,102,241,0.15)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-[#0b0e14] shadow-inner">
                      <Icon size={18} className={card.accent} />
                    </span>
                    <h2 className="text-lg font-bold text-[#f1f5f9] group-hover:text-white transition">
                      {card.title}
                    </h2>
                  </div>
                  <ArrowUpRight size={17} className="text-[#94a3b8] group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
                </div>
                <p className="mt-3 text-xs sm:text-sm text-[#94a3b8] leading-relaxed">
                  {card.body}
                </p>
              </Link>
            );
          })}
        </section>

        {/* ========================================================================= */}
        {/* ELEVATED STEAM LIBRARY RESEARCH PROJECT TILES */}
        {/* ========================================================================= */}
        <section className="space-y-6" aria-labelledby="research-projects-heading">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
            <div>
              <h2
                id="research-projects-heading"
                className="text-xl font-bold tracking-tight text-[#f1f5f9] sm:text-2xl"
              >
                Thematic Research Projects
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-[#94a3b8]">
                Deep-dive institutional investment reports, silicon market allocations, and live valuation trackers.
              </p>
            </div>
            <span className="text-xs font-mono text-[#94a3b8]">
              4 Active Coverage Sectors
            </span>
          </div>

          <ul className="grid list-none grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 p-0">
            {researchProjects.map((project) => {
              const Icon = project.icon;
              return (
                <li key={project.id} className="min-w-0">
                  <Link
                    to={`/research/${project.id}`}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#151922] shadow-xl transition-all duration-200 hover:-translate-y-1 hover:border-indigo-500/40 hover:bg-[#1a1f2b] hover:shadow-[0_0_25px_rgba(99,102,241,0.18)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
                  >
                    {/* Steam Library Poster Frame */}
                    <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#0b0e14] border-b border-white/[0.08]">
                      {/* Ambient Gradient Mesh */}
                      <div
                        className={`absolute inset-0 bg-gradient-to-br ${project.gradient} opacity-70 group-hover:opacity-100 transition-opacity duration-300`}
                      />

                      {/* Geometric Grid Pattern */}
                      <div 
                        className="absolute inset-0 opacity-20 mix-blend-overlay"
                        style={{
                          backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.2) 1px, transparent 0)',
                          backgroundSize: '16px 16px'
                        }}
                        aria-hidden="true"
                      />

                      {/* Floating Thematic Icon */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#151922]/80 shadow-2xl backdrop-blur group-hover:scale-110 group-hover:border-indigo-500/40 transition duration-300">
                          <Icon size={30} className={`${project.iconColor} transition duration-300`} />
                        </div>
                      </div>

                      {/* Top Sector Badge */}
                      <div className="absolute top-3 left-3">
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-mono font-semibold ${project.badgeColor} backdrop-blur`}>
                          {project.badge}
                        </span>
                      </div>

                      {/* Steam/Discord Style Action Pill Button */}
                      <div className="absolute bottom-3 right-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#1e2430] px-3.5 py-1 text-xs font-mono font-medium text-[#f1f5f9] shadow-md backdrop-blur transition-all duration-200 group-hover:border-indigo-500/50 group-hover:bg-indigo-600 group-hover:text-white">
                          <span>Open Project</span>
                          <ArrowRight size={12} className="group-hover:translate-x-0.5 transition" />
                        </span>
                      </div>
                    </div>

                    {/* Card Body with Title & Tag */}
                    <div className="flex flex-1 flex-col justify-between p-4 space-y-2">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-[#94a3b8]">
                        {project.tag}
                      </div>
                      <h3 className="text-balance text-sm font-bold leading-snug text-[#f1f5f9] group-hover:text-indigo-200 sm:text-base transition">
                        {project.label}
                      </h3>
                      <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between text-[11px] font-mono text-[#94a3b8]">
                        <span>Institutional Grade</span>
                        <span className="text-indigo-400 group-hover:translate-x-0.5 transition font-semibold">
                          View Report →
                        </span>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
    </div>
  );
}
