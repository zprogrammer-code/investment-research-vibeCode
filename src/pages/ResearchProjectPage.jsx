import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { 
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend 
} from 'recharts';
import { 
  Cpu, Server, Zap, TrendingUp, Layers, Award, 
  ArrowRight, ShieldCheck, Database, DollarSign, 
  CheckCircle2, AlertCircle, BarChart3, ChevronRight,
  Sparkles, ExternalLink, Activity, Globe, Compass, BookOpen,
  PieChart as PieChartIcon, Microchip, Lightbulb
} from 'lucide-react';
import CloudRiskCalculator from '../components/CloudRiskCalculator.jsx';
import StarPortfolioTracker from '../components/StarPortfolioTracker.jsx';

const TITLES = {
  'data-processing': 'AI, Data Processing and Cloud Computing',
  'crypto-currencies': 'Crypto Currencies',
  'mag7-nasdaq-sp500': 'The Magnificent 7, and the nasdaq 100 and S&P 500',
  'fsd-vehicles-robotics': 'FSD Vehicles and Robotics',
};

const CHAPTERS = [
  { id: 'macro-engine', number: '01', title: 'The Macro Engine', subtitle: 'Automation as Capital' },
  { id: 'silicon-hierarchy', number: '02', title: 'The Silicon Hierarchy', subtitle: 'Compute Processors' },
  { id: 'cloud-titans', number: '03', title: 'The Cloud Titans', subtitle: 'Infrastructure & Moats' },
  { id: 'conviction-portfolio', number: '04', title: 'Conviction Profiles', subtitle: 'Star Portfolio Tracker' },
];

const SILICON_MARKET_DATA = [
  {
    name: 'GPUs & Accelerators',
    share: 35,
    revenue: '$280B',
    players: 'Nvidia, AMD',
    color: '#38bdf8', // Sky Blue
    roleSummary: 'Massive parallel matrix math for AI pre-training and foundation model fine-tuning.',
  },
  {
    name: 'HBM & Advanced Memory',
    share: 30,
    revenue: '$240B',
    players: 'Micron, SK Hynix',
    color: '#818cf8', // Indigo
    roleSummary: 'High-Bandwidth Memory (HBM3e) stacking and CoWoS packaging substrate yields.',
  },
  {
    name: 'Custom TPUs & ASICs',
    share: 20,
    revenue: '$160B',
    players: 'Broadcom, Google, Marvell',
    color: '#34d399', // Emerald
    roleSummary: 'Power-optimized custom silicon engineered for high-volume, low-latency inference.',
  },
  {
    name: 'CPUs & General Compute',
    share: 15,
    revenue: '$120B',
    players: 'Intel, AMD, Arm',
    color: '#94a3b8', // Slate
    roleSummary: 'Sequential logic generalist, control plane orchestration, and database branching.',
  },
];

// Custom Tooltip for Recharts Pie Chart
function CustomSiliconTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="rounded-2xl border border-slate-700 bg-slate-900/95 p-4 shadow-2xl backdrop-blur text-xs space-y-2 min-w-[220px]">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: data.color }} />
            <span className="font-bold text-white text-sm">{data.name}</span>
          </div>
          <span className="font-mono font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded text-[11px]">
            {data.share}%
          </span>
        </div>
        
        <div className="space-y-1 font-mono text-[11px]">
          <div className="flex justify-between text-slate-300">
            <span className="text-slate-500">Market Value:</span>
            <span className="font-bold text-white">{data.revenue}</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span className="text-slate-500">Top Players:</span>
            <span className="font-semibold text-slate-200">{data.players}</span>
          </div>
        </div>

        <div className="pt-1.5 border-t border-slate-800/80 text-[11px] text-slate-400 leading-snug">
          {data.roleSummary}
        </div>
      </div>
    );
  }
  return null;
}

export default function ResearchProjectPage() {
  const { projectId } = useParams();
  const title = TITLES[projectId] ?? 'Research project';
  const [activeSegmentIndex, setActiveSegmentIndex] = useState(null);

  if (projectId !== 'data-processing') {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased">
        <header className="border-b border-slate-800 bg-slate-900/80 px-4 py-4 backdrop-blur sticky top-0 z-20">
          <div className="mx-auto flex max-w-6xl items-center gap-4">
            <Link
              to="/"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:border-emerald-500/50 hover:text-white"
            >
              ← Home
            </Link>
            <span className="text-xs font-mono text-slate-500">
              // INSTITUTIONAL RESEARCH REPOSITORY
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-16 text-center">
          <div className="mx-auto max-w-xl rounded-3xl border border-slate-800 bg-slate-900/40 p-10 shadow-2xl">
            <h1 className="text-3xl font-bold tracking-tight text-white">{title}</h1>
            <p className="mt-4 text-sm text-slate-400 leading-relaxed">
              This institutional research module is currently being compiled. Add specialized valuation models, custom SEC pipelines, or market scenario calculators here.
            </p>
            <div className="mt-8 flex justify-center">
              <Link
                to="/research/data-processing"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-4 py-2 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/30"
              >
                View Active Report: AI & Cloud Computing →
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0e14] text-[#f1f5f9] font-sans antialiased relative selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* GitHub-Style Ambient Space Glow behind Hero */}
      <div 
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.18),_rgba(168,85,247,0.06),_transparent_70%)]" 
        aria-hidden="true" 
      />

      {/* Sticky Header */}
      <header className="border-b border-white/[0.08] bg-[#0b0e14]/80 px-4 py-4 backdrop-blur sticky top-0 z-30">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="rounded-lg border border-white/[0.08] bg-[#151922] px-3 py-1.5 text-sm font-medium text-[#f1f5f9] transition hover:border-indigo-500/40 hover:text-white"
            >
              ← Home
            </Link>
            <span className="hidden sm:inline-block text-xs font-mono text-[#94a3b8]">
              // INSTITUTIONAL THESIS REPORT · SERIES 04
            </span>
          </div>

          {/* Quick Chapter Anchors */}
          <nav className="hidden lg:flex items-center gap-2 text-xs font-mono">
            {CHAPTERS.map((ch) => (
              <a
                key={ch.id}
                href={`#${ch.id}`}
                className="rounded-lg px-2.5 py-1 text-[#94a3b8] hover:text-[#f1f5f9] hover:bg-[#151922] transition"
              >
                <span className="text-emerald-400 font-bold mr-1">{ch.number}</span>
                {ch.title}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-xs font-mono text-emerald-400 font-semibold">
              Live SEC Sync Active
            </span>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-6xl px-4 py-10 space-y-16">
        {/* ========================================================================= */}
        {/* 1. REPORT TITLE & METADATA SECTION */}
        {/* ========================================================================= */}
        <section className="relative border-b border-white/[0.08] pb-10 space-y-6">
          {/* Subtle Glowing Brand Badge floating above the main headline */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/40 bg-indigo-500/10 px-3.5 py-1 text-xs font-mono font-semibold text-indigo-300 shadow-[0_0_24px_rgba(99,102,241,0.35)] backdrop-blur">
              <Sparkles size={13} className="text-indigo-400 animate-pulse" />
              <span>DEEP-DIVE RESEARCH SERIES</span>
            </div>
            <span className="rounded-full bg-[#151922] px-3 py-1 text-xs font-mono font-medium text-sky-400 border border-white/[0.08]">
              Updated September 2026
            </span>
            <span className="rounded-full bg-[#151922] px-3 py-1 text-xs font-mono font-medium text-[#94a3b8] border border-white/[0.08]">
              Institutional Grade · 4 Chapters
            </span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#f1f5f9] sm:text-5xl lg:text-6xl text-balance">
              {title}
            </h1>
            <p className="text-base sm:text-lg text-[#94a3b8] max-w-3xl leading-relaxed font-medium">
              An institutional macroeconomic and micro-architectural analysis dissecting the secular transition from human labor to software capital, the silicon processor hierarchy, hyperscaler capex runways, and high-conviction equity allocations.
            </p>
          </div>

          {/* Chapter Overview Cards with Steam/Discord Elevated Surfaces */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4">
            {CHAPTERS.map((ch) => (
              <a
                key={ch.id}
                href={`#${ch.id}`}
                className="group rounded-2xl border border-white/[0.08] bg-[#151922] p-4 transition hover:border-indigo-500/40 hover:bg-[#1a1f2b] hover:shadow-lg hover:shadow-indigo-950/20"
              >
                <div className="flex items-center justify-between text-xs font-mono text-[#94a3b8] group-hover:text-indigo-400">
                  <span>CHAPTER {ch.number}</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition" />
                </div>
                <div className="text-base font-bold text-[#f1f5f9] mt-1 group-hover:text-indigo-200 transition">
                  {ch.title}
                </div>
                <div className="text-xs text-[#94a3b8] mt-0.5">
                  {ch.subtitle}
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* ========================================================================= */}
        {/* CHAPTER 1: THE MACRO ENGINE (AUTOMATION AS CAPITAL) */}
        {/* ========================================================================= */}
        <section id="macro-engine" className="space-y-8 scroll-mt-20">
          <div className="border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 uppercase tracking-widest font-semibold">
              <Compass size={14} /> Chapter 01 · Macroeconomic Foundation
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#f1f5f9] mt-1">
              The Macro Engine: Automation as Capital
            </h2>
            <p className="text-sm text-[#94a3b8] mt-1">
              The transition from Human labor (L) to Software Capital(K)
            </p>
          </div>

          {/* Macro Reader Narrative with Steam/Discord Layered Surfaces */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Elevated Reader Card */}
            <div className="lg:col-span-7 bg-[#151922] border border-white/[0.08] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
              <p className="text-sm leading-relaxed text-[#f1f5f9]">
                In classical economic growth accounting (the Cobb-Douglas model), production is governed by the economic production function:
              </p>

              {/* Formula 1: Cobb-Douglas Inset Container */}
              <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] p-4 text-center shadow-inner">
                <div className="font-mono text-base sm:text-lg text-emerald-300 font-bold tracking-wide">
                  Economic Output (Y) = A × K<sup>α</sup> × L<sup>β</sup>
                </div>
              </div>

              {/* Variable Legend with Interactive Lightbulb Comment Bubble */}
              <div className="relative group">
                {/* Lightbulb trigger in top-right corner */}
                <div className="absolute top-3 right-3 z-20">
                  <div 
                    className="flex items-center justify-center h-6 w-6 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 hover:bg-amber-500/30 hover:text-amber-300 transition-all duration-150 cursor-pointer shadow-sm"
                    title="Hover for Classical Factor Criteria"
                  >
                    <Lightbulb size={13} className="animate-pulse" />
                  </div>

                  {/* Cartoon-style Comment Bubble Tooltip */}
                  <div className="absolute right-0 top-8 sm:right-8 sm:top-0 opacity-0 scale-95 pointer-events-none group-hover:opacity-100 group-hover:scale-100 group-hover:pointer-events-auto transition-all duration-200 ease-out z-30 w-72 sm:w-80">
                    <div className="relative rounded-2xl border border-amber-500/40 bg-[#151922] p-3.5 shadow-2xl backdrop-blur text-xs text-[#f1f5f9] space-y-2 font-sans">
                      {/* Speech Bubble Pointer Arrow */}
                      <div className="hidden sm:block absolute -right-1.5 top-2.5 w-3 h-3 bg-[#151922] border-t border-r border-amber-500/40 rotate-45 transform"></div>
                      
                      <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300 border-b border-amber-500/20 pb-1.5">
                        <Lightbulb size={12} className="text-amber-400 shrink-0" /> Classical Factor Criteria
                      </div>
                      <ul className="space-y-2 text-[11px] leading-relaxed">
                        <li className="flex items-start gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0"></span>
                          <span><strong className="text-amber-300 font-mono">Capital (K):</strong> Must be man-made, reusable, and must only be used by one entity at a time, such as hardware.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 mt-1.5 shrink-0"></span>
                          <span><strong className="text-indigo-300 font-mono">Human labor (L):</strong> must be measured in Time e.g., # of labor hours.</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>

                <ul className="space-y-1.5 rounded-xl border border-white/[0.08] bg-[#0b0e14] p-3.5 pr-12 text-xs font-mono text-[#f1f5f9]">
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-emerald-400 bg-[#151922] px-1.5 py-0.5 rounded border border-white/[0.08] shrink-0">Y</span>
                    <span><strong className="text-white">Total Output</strong> <span className="text-[#94a3b8]">(Economic Growth)</span></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-sky-400 bg-[#151922] px-1.5 py-0.5 rounded border border-white/[0.08] shrink-0">A</span>
                    <span><strong className="text-white">Total Factor Productivity</strong> <span className="text-[#94a3b8]">(TFP / Technology constant)</span></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-amber-400 bg-[#151922] px-1.5 py-0.5 rounded border border-white/[0.08] shrink-0">K</span>
                    <span><strong className="text-white">Capital</strong> <span className="text-[#94a3b8]">(Hardware, servers, infrastructure)</span></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-indigo-400 bg-[#151922] px-1.5 py-0.5 rounded border border-white/[0.08] shrink-0">L</span>
                    <span><strong className="text-white">Labor</strong> <span className="text-[#94a3b8]">(Human workers; increasingly AI cognitive labor)</span></span>
                  </li>
                  <li className="flex items-start gap-2 pt-1 border-t border-white/[0.08] text-[#94a3b8]">
                    <span className="font-bold text-purple-400 bg-[#151922] px-1.5 py-0.5 rounded border border-white/[0.08] shrink-0">α and β</span>
                    <span><strong className="text-[#f1f5f9]">Output elasticities</strong> <span className="text-[#94a3b8]">(0 &lt; α, β &lt; 1)</span></span>
                  </li>
                </ul>
              </div>

              <p className="text-sm leading-relaxed text-[#f1f5f9]">
                For the AI singularity to achieve truly explosive, non-diminishing growth, AI automation must automate Human Labor (L) and accelerate the design, deployment, and optimization of its own hardware and energy infrastructure (K). Furthermore, as AI begins conducting its own scientific R&D, the technology factor (A) ceases to be a static 1–2% annual constant—it compounds exponentially, laying the groundwork for full-scale sovereign automation.
              </p>

              <p className="text-sm leading-relaxed text-[#f1f5f9]">
                The deployment of frontier neural weights represents a profound paradigm shift: <strong className="text-white">Labor is converting into Capital (K).</strong> When cognitive capabilities are encoded into algorithmic weights, intelligence takes on the economic characteristics of capital goods: zero marginal replication cost, instant global distribution, and constant 24/7 productivity. In order for the factors in Cobb's equation to hold true to their parameters, a third factor should be introduced: <strong className="text-white">Cognitive Capital / Machine Intelligence</strong> (<em className="font-mono text-sky-300">M</em> or <em className="font-mono text-sky-300">C<sub>k</sub></em>).
              </p>

              <p className="text-sm leading-relaxed text-[#f1f5f9]">
                Instead of <code className="text-emerald-300 font-mono">Y = A × K<sup>α</sup> × L<sup>β</sup></code>, the modern function splits inputs into three distinct forces:
              </p>

              {/* Formula 2: Modern Tri-Factor Inset Container */}
              <div className="rounded-xl border border-sky-500/30 bg-[#0b0e14] p-4 text-center shadow-inner ring-1 ring-sky-500/20">
                <div className="font-mono text-base sm:text-lg text-sky-300 font-bold tracking-wide">
                  Y = A × K<sup>α</sup> × L<sup>β</sup> × M<sup>γ</sup>
                </div>
              </div>
            </div>

            {/* KLEMS Framework Callout Box on Elevated #151922 Surface */}
            <div className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#151922] p-6 sm:p-7 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                  <BookOpen size={14} /> Modern KLEMS Growth Framework
                </span>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                  Macro Model
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <span className="font-mono font-bold text-emerald-400 bg-[#0b0e14] px-2 py-0.5 rounded border border-white/[0.08]">K</span>
                  <div>
                    <strong className="text-white">Capital (Compute & Weights):</strong> <span className="text-[#94a3b8]">GPU/TPU accelerator clusters, sub-exascale datacenters, and trained foundation model checkpoints.</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="font-mono font-bold text-slate-400 bg-[#0b0e14] px-2 py-0.5 rounded border border-white/[0.08]">L</span>
                  <div>
                    <strong className="text-white">Labor (Cognitive Shift):</strong> <span className="text-[#94a3b8]">Human roles contract from primary execution to supervisory prompt engineering, evaluation, and edge compliance.</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="font-mono font-bold text-amber-400 bg-[#0b0e14] px-2 py-0.5 rounded border border-white/[0.08]">E</span>
                  <div>
                    <strong className="text-white">Energy (Primary Physical Bottleneck):</strong> <span className="text-[#94a3b8]">GW-scale power grids, dedicated nuclear PPAs (SMRs), and high-efficiency liquid cooling loops.</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="font-mono font-bold text-sky-400 bg-[#0b0e14] px-2 py-0.5 rounded border border-white/[0.08]">M</span>
                  <div>
                    <strong className="text-white">Materials (Critical Hardware):</strong> <span className="text-[#94a3b8]">Monolithic silicon wafers, High-Bandwidth Memory (HBM3e), advanced packaging substrates (CoWoS), and optical transceivers.</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="font-mono font-bold text-purple-400 bg-[#0b0e14] px-2 py-0.5 rounded border border-white/[0.08]">S</span>
                  <div>
                    <strong className="text-white">Services (Platform Ecosystem):</strong> <span className="text-[#94a3b8]">Hyperscaler cloud orchestration, fine-tuning APIs, data ingestion pipelines, and cybersecurity moats.</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-white/[0.08] text-[11px] text-emerald-200/90 leading-normal">
                💡 <strong className="text-white">Key Takeaway:</strong> In the automation supercycle, margins in traditional <em className="font-mono">L</em> face secular deflation, while economic rents flow directly into <em className="font-mono">K</em> and <em className="font-mono">E</em>.
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* CHAPTER 2: THE SILICON HIERARCHY (COMPUTE PROCESSORS) */}
        {/* ========================================================================= */}
        <section id="silicon-hierarchy" className="space-y-8 scroll-mt-20">
          <div className="border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-2 text-xs font-mono text-sky-400 uppercase tracking-widest font-semibold">
              <Cpu size={14} /> Chapter 02 · Hardware Architecture
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#f1f5f9] mt-1">
              The Silicon Hierarchy: Compute Processors
            </h2>
            <p className="text-sm text-[#94a3b8] mt-1">
              Architectural segmentation across CPUs, GPUs, custom ASICs/TPUs, and high-bandwidth memory forming the $800B data center compute market.
            </p>
          </div>

          {/* Interactive Silicon Income Breakdown Pie Chart Section */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#151922] p-6 sm:p-8 space-y-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
              <div>
                <span className="text-xs font-mono uppercase text-sky-400 flex items-center gap-1.5 font-semibold">
                  <BarChart3 size={15} /> Global Data Center Compute Market
                </span>
                <h3 className="text-xl font-bold text-[#f1f5f9] mt-0.5">
                  Silicon Income Breakdown ($800B Market)
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30 px-3 py-1 rounded-full">
                  $800B Annualized Run-Rate
                </span>
              </div>
            </div>

            {/* Grid: Pie Chart (Left) + Breakdown Cards (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Recharts Donut Pie Chart */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center relative">
                <div className="h-72 w-full max-w-[320px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={SILICON_MARKET_DATA}
                        cx="50%"
                        cy="50%"
                        innerRadius={68}
                        outerRadius={108}
                        paddingAngle={4}
                        dataKey="share"
                        onMouseEnter={(_, index) => setActiveSegmentIndex(index)}
                        onMouseLeave={() => setActiveSegmentIndex(null)}
                      >
                        {SILICON_MARKET_DATA.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.color} 
                            stroke="#151922" 
                            strokeWidth={activeSegmentIndex === index ? 3 : 2}
                            className="transition-all duration-200 cursor-pointer"
                          />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomSiliconTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Donut Center Stat Overlay */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
                  <div className="text-2xl font-mono font-extrabold text-white">$800B</div>
                  <div className="text-[10px] font-mono text-[#94a3b8] uppercase tracking-wider">Total Market</div>
                </div>

                <div className="text-center text-[11px] font-mono text-[#94a3b8] mt-2">
                  Hover slices to inspect segment value and key players
                </div>
              </div>

              {/* Segment Breakdown Rows */}
              <div className="lg:col-span-7 space-y-3">
                {SILICON_MARKET_DATA.map((item, idx) => {
                  const isHovered = activeSegmentIndex === idx;
                  return (
                    <div
                      key={item.name}
                      onMouseEnter={() => setActiveSegmentIndex(idx)}
                      onMouseLeave={() => setActiveSegmentIndex(null)}
                      className={`p-4 rounded-xl border transition-all duration-150 cursor-pointer ${
                        isHovered 
                          ? 'border-sky-500/50 bg-[#1a1f2b] shadow-md ring-1 ring-sky-500/20' 
                          : 'border-white/[0.08] bg-[#0b0e14] hover:bg-[#10141d] hover:border-white/[0.14]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                          <span className="font-bold text-[#f1f5f9] text-sm">{item.name}</span>
                          <span className="text-[11px] font-mono text-[#94a3b8]">({item.players})</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono self-start sm:self-auto">
                          <span className="text-sm font-bold text-[#f1f5f9]">{item.revenue}</span>
                          <span 
                            className="px-2 py-0.5 rounded text-xs font-bold font-mono"
                            style={{ backgroundColor: `${item.color}20`, color: item.color }}
                          >
                            {item.share}%
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-[#94a3b8] mt-1.5 leading-relaxed">
                        {item.roleSummary}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Four Explanatory Cards for Hardware Roles */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#94a3b8] flex items-center gap-1.5">
                <Microchip size={14} className="text-sky-400" /> Architectural Specialization & Core Hardware Roles
              </span>
              <span className="text-xs font-mono text-[#94a3b8]">
                Instruction Sets · Memory Topologies
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Central Processing Unit (CPU) */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#151922] p-5 space-y-3 shadow-xl hover:border-white/[0.16] transition flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 border-b border-white/[0.08] pb-2.5">
                    <Server size={17} className="text-slate-400" />
                    <h3 className="font-bold text-[#f1f5f9] text-sm">Central Processing Unit (CPU)</h3>
                  </div>
                  <div className="text-xs font-mono font-semibold text-slate-400">
                    The sequential logic generalist.
                  </div>
                  <p className="text-xs text-[#f1f5f9] leading-relaxed">
                    Engineered with deep instruction pipelines, branch predictors, and large caches to execute complex, serial computing instructions with ultra-low latency. Handles operating system control, host orchestration, and data ingestion.
                  </p>
                </div>
                <div className="pt-2 border-t border-white/[0.08] text-[11px] font-mono text-[#94a3b8]">
                  <strong className="text-white">Key Vendors:</strong> Intel (Xeon), AMD (EPYC), Arm architecture
                </div>
              </div>

              {/* Graphics Processing Unit (GPU) */}
              <div className="rounded-2xl border border-sky-500/30 bg-[#151922] p-5 space-y-3 shadow-xl hover:border-sky-500/60 transition ring-1 ring-sky-500/20 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 border-b border-sky-500/25 pb-2.5">
                    <Cpu size={17} className="text-sky-400" />
                    <h3 className="font-bold text-[#f1f5f9] text-sm">Graphics Processing Unit (GPU)</h3>
                  </div>
                  <div className="text-xs font-mono font-semibold text-sky-300">
                    Massive parallel matrix math for AI training.
                  </div>
                  <p className="text-xs text-[#f1f5f9] leading-relaxed">
                    Features tens of thousands of lightweight SIMD vector cores designed to execute simultaneous FP16, FP8, and FP4 matrix multiplications across HBM3e. The definitive industry standard for frontier model pre-training.
                  </p>
                </div>
                <div className="pt-2 border-t border-sky-500/25 text-[11px] font-mono text-sky-300/90">
                  <strong className="text-white">Key Vendors:</strong> Nvidia (Hopper H100, Blackwell B200), AMD (MI300X)
                </div>
              </div>

              {/* Tensor Processing Unit / ASIC (TPU) */}
              <div className="rounded-2xl border border-emerald-500/30 bg-[#151922] p-5 space-y-3 shadow-xl hover:border-emerald-500/60 transition ring-1 ring-emerald-500/20 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 border-b border-emerald-500/25 pb-2.5">
                    <Zap size={17} className="text-emerald-400" />
                    <h3 className="font-bold text-[#f1f5f9] text-sm">Tensor Processing Unit (TPU)</h3>
                  </div>
                  <div className="text-xs font-mono font-semibold text-emerald-300">
                    Power-optimized custom silicon for high-volume inference.
                  </div>
                  <p className="text-xs text-[#f1f5f9] leading-relaxed">
                    Hardwired systolic arrays stripped of legacy graphics rendering hardware. Maximizes token throughput per watt, reducing inference and enterprise serving operating costs by 35–50% compared to merchant GPUs.
                  </p>
                </div>
                <div className="pt-2 border-t border-emerald-500/25 text-[11px] font-mono text-emerald-300/90">
                  <strong className="text-white">Key Vendors:</strong> Google (TPU v5e/v6e), Broadcom, Marvell, AWS, MSFT
                </div>
              </div>

              {/* High-Bandwidth Memory (HBM) */}
              <div className="rounded-2xl border border-indigo-500/30 bg-[#151922] p-5 space-y-3 shadow-xl hover:border-indigo-500/60 transition ring-1 ring-indigo-500/20 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 border-b border-indigo-500/25 pb-2.5">
                    <Database size={17} className="text-indigo-400" />
                    <h3 className="font-bold text-[#f1f5f9] text-sm">High-Bandwidth Memory (HBM)</h3>
                  </div>
                  <div className="text-xs font-mono font-semibold text-indigo-300">
                    The critical data highway preventing compute starvation.
                  </div>
                  <p className="text-xs text-[#f1f5f9] leading-relaxed">
                    Vertically stacked 3D DRAM connected via Through-Silicon Vias (TSVs) on a 2.5D silicon interposer adjacent to compute dies. A true structural bottleneck capping total accelerator throughput and cluster efficiency.
                  </p>
                </div>
                <div className="pt-2 border-t border-indigo-500/25 text-[11px] font-mono text-indigo-300/90">
                  <strong className="text-white">Key Vendors:</strong> Micron Technology (HBM3e), SK Hynix, Samsung
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* CHAPTER 3: THE CLOUD TITANS & INFRASTRUCTURE */}
        {/* ========================================================================= */}
        <section id="cloud-titans" className="space-y-8 scroll-mt-20">
          <div className="border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 uppercase tracking-widest font-semibold">
              <Globe size={14} /> Chapter 03 · Infrastructure Economics
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#f1f5f9] mt-1">
              The Cloud Titans: Infrastructure & Rental Moats
            </h2>
            <p className="text-sm text-[#94a3b8] mt-1">
              How multi-gigawatt energy contracts, optical interconnects, and foundry priority secure unassailable rental moats for the Big Three.
            </p>
          </div>

          {/* Theoretical Connection on Elevated #151922 Surface */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#151922] p-6 space-y-3 text-sm text-[#f1f5f9] leading-relaxed shadow-xl">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck size={16} className="text-emerald-400" />
              The Hyperscaler Capital Expenditure Moat
            </h3>
            <p className="text-[#f1f5f9]">
              As frontier AI model training clusters scale beyond 100,000 unified GPUs, the primary operational bottleneck shifts from chip architecture to physical infrastructure: electrical interconnect queues, substations, water-free cooling systems, and multi-gigawatt power availability.
            </p>
            <p className="text-[#f1f5f9]">
              Individual enterprises and startup foundation model labs cannot finance or construct proprietary $20B+ gigawatt datacenters. As a consequence, <strong className="text-white">Microsoft Azure, Google Cloud (GCP), and Amazon Web Services (AWS)</strong> function as the toll booths of the cognitive economy, capturing high-margin rents by leasing compute capacity and API access under multi-year committed contracts (Remaining Performance Obligations).
            </p>
          </div>

          {/* Interactive Cloud Risk & Backlog Calculator */}
          <div className="pt-2">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-[#94a3b8] font-bold flex items-center gap-2">
                <Activity size={14} className="text-emerald-400" /> Scenario Lab: Big Three Cloud Risk & Runway Calculator
              </span>
              <span className="text-xs font-mono text-[#94a3b8]">
                Interactive Model · Dynamic SEC Data
              </span>
            </div>
            <CloudRiskCalculator />
          </div>
        </section>

        {/* ========================================================================= */}
        {/* CHAPTER 4: CONVICTION PROFILES & STAR PORTFOLIO TRACKER */}
        {/* ========================================================================= */}
        <section id="conviction-portfolio" className="space-y-8 scroll-mt-20">
          <div className="border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-2 text-xs font-mono text-purple-400 uppercase tracking-widest font-semibold">
              <Award size={14} /> Chapter 04 · Portfolio Construction
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#f1f5f9] mt-1">
              Conviction Profiles & Star Portfolio Tracker
            </h2>
            <p className="text-sm text-[#94a3b8] mt-1">
              Concentrated institutional allocation strategy across the primary value-capture vectors of the generative AI and cloud revolution.
            </p>
          </div>

          {/* Conviction Company Profiles Cards on Elevated #151922 Surfaces */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* NVDA */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#151922] p-6 space-y-3 shadow-xl hover:border-emerald-500/40 transition">
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold font-mono text-white">NVDA</span>
                <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full font-bold">
                  Tier 1 Monopoly
                </span>
              </div>
              <div className="text-xs font-bold text-emerald-400">NVIDIA Corporation</div>
              <p className="text-xs text-[#f1f5f9] leading-relaxed">
                Controls the full-stack AI computing platform via CUDA software lock-in, NVLink high-speed networking, and custom CoWoS packaging priority at TSMC.
              </p>
              <div className="pt-2 border-t border-white/[0.08] text-[11px] font-mono text-[#94a3b8]">
                Moat: Unassailable developer mindshare and CUDA software ecosystem gravity.
              </div>
            </div>

            {/* MSFT */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#151922] p-6 space-y-3 shadow-xl hover:border-cyan-500/40 transition">
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold font-mono text-white">MSFT</span>
                <span className="text-[10px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 px-2 py-0.5 rounded-full font-bold">
                  Enterprise Anchor
                </span>
              </div>
              <div className="text-xs font-bold text-cyan-400">Microsoft Corporation</div>
              <p className="text-xs text-[#f1f5f9] leading-relaxed">
                Commercializes the OpenAI frontier stack into 400M+ enterprise seats via Copilot while expanding Azure cloud infrastructure at record $19B/qtr capex run-rates.
              </p>
              <div className="pt-2 border-t border-white/[0.08] text-[11px] font-mono text-[#94a3b8]">
                Moat: Dominant enterprise B2B sales footprint and Office 365 workflow integration.
              </div>
            </div>

            {/* GOOGL */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#151922] p-6 space-y-3 shadow-xl hover:border-sky-500/40 transition">
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold font-mono text-white">GOOGL</span>
                <span className="text-[10px] font-mono bg-sky-500/20 text-sky-300 border border-sky-500/40 px-2 py-0.5 rounded-full font-bold">
                  Full-Stack Synergy
                </span>
              </div>
              <div className="text-xs font-bold text-sky-400">Alphabet Inc.</div>
              <p className="text-xs text-[#f1f5f9] leading-relaxed">
                Vertically integrated from 7th-gen TPU custom silicon to Gemini multimodal models, monetizing across Google Cloud Platform and the global Search ecosystem.
              </p>
              <div className="pt-2 border-t border-white/[0.08] text-[11px] font-mono text-[#94a3b8]">
                Moat: 2B+ user platforms, massive proprietary synthetic data streams, and TPU cost advantage.
              </div>
            </div>
          </div>

          {/* Star Portfolio Tracker Interactive Component */}
          <div className="pt-4">
            <StarPortfolioTracker />
          </div>
        </section>
      </main>
    </div>
  );
}
