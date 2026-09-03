import { useState } from 'react';
import { 
  TrendingUp, ArrowUpRight, Award, DollarSign, 
  BarChart3, CheckCircle2, ShieldCheck, Zap, Layers 
} from 'lucide-react';

const PORTFOLIO_COMPONENTS = [
  {
    ticker: 'NVDA',
    name: 'NVIDIA Corp.',
    role: 'Compute Silicon Monopoly',
    weight: '30%',
    twoYearReturn: '+265%',
    conviction: 'Highest',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10 border-emerald-500/30',
  },
  {
    ticker: 'MSFT',
    name: 'Microsoft Corp.',
    role: 'Enterprise AI & Copilot Distribution',
    weight: '25%',
    twoYearReturn: '+74%',
    conviction: 'Core Anchor',
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10 border-cyan-500/30',
  },
  {
    ticker: 'GOOGL',
    name: 'Alphabet Inc.',
    role: 'Full-Stack Model & TPU Synergy',
    weight: '20%',
    twoYearReturn: '+88%',
    conviction: 'Core Anchor',
    color: 'text-sky-400',
    bg: 'bg-sky-500/10 border-sky-500/30',
  },
  {
    ticker: 'AMZN',
    name: 'Amazon.com, Inc.',
    role: 'Hyperscale Cloud & AWS Bedrock Moat',
    weight: '15%',
    twoYearReturn: '+92%',
    conviction: 'Strategic Overweight',
    color: 'text-amber-400',
    bg: 'bg-amber-500/10 border-amber-500/30',
  },
  {
    ticker: 'MU',
    name: 'Micron Technology',
    role: 'High-Bandwidth Memory (HBM3e) Enabler',
    weight: '10%',
    twoYearReturn: '+135%',
    conviction: 'Hardware Bottleneck',
    color: 'text-purple-400',
    bg: 'bg-purple-500/10 border-purple-500/30',
  },
];

// Historical 24-month normalized trajectory data (Base 100)
const TRAJECTORY_DATA = [
  { month: 'Sep 24', basket: 100, sp500: 100 },
  { month: 'Nov 24', basket: 114, sp500: 104 },
  { month: 'Jan 25', basket: 132, sp500: 107 },
  { month: 'Mar 25', basket: 145, sp500: 109 },
  { month: 'May 25', basket: 162, sp500: 113 },
  { month: 'Jul 25', basket: 178, sp500: 118 },
  { month: 'Sep 25', basket: 185, sp500: 120 },
  { month: 'Nov 25', basket: 198, sp500: 124 },
  { month: 'Jan 26', basket: 210, sp500: 128 },
  { month: 'Mar 26', basket: 204, sp500: 127 },
  { month: 'May 26', basket: 215, sp500: 131 },
  { month: 'Jul 26', basket: 228, sp500: 133 },
  { month: 'Sep 26', basket: 220, sp500: 134 }, // +120% vs +34%
];

export default function StarPortfolioTracker() {
  const [selectedHolding, setSelectedHolding] = useState('NVDA');

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#151922] p-6 sm:p-8 shadow-xl">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-0.5 text-xs font-mono font-semibold text-emerald-400 border border-emerald-500/30">
              <Award size={13} /> STAR BASKET PERFORMANCE
            </span>
            <span className="text-xs font-mono text-[#94a3b8]">
              24-Month Audit (Sep 2024 – Sep 2026)
            </span>
          </div>
          <h3 className="mt-2 text-2xl font-bold text-[#f1f5f9] tracking-tight">
            AI Infrastructure & Cloud Conviction Basket
          </h3>
          <p className="mt-1 text-sm text-[#94a3b8] max-w-2xl">
            Concentrated institutional benchmark targeting the primary economic rent extractors of the generative AI and cloud capex supercycle.
          </p>
        </div>

        {/* Aggregate KPI */}
        <div className="flex items-center gap-4 bg-[#0b0e14] border border-emerald-500/30 px-5 py-3 rounded-xl shadow-inner">
          <div>
            <div className="text-[11px] font-mono uppercase text-[#94a3b8]">Cumulative Return</div>
            <div className="text-3xl font-bold font-mono text-emerald-400 flex items-center gap-1">
              +120.4%
              <ArrowUpRight size={24} className="text-emerald-400" />
            </div>
          </div>
          <div className="border-l border-white/[0.08] pl-4">
            <div className="text-[11px] font-mono uppercase text-[#94a3b8]">Excess Alpha</div>
            <div className="text-lg font-bold font-mono text-sky-400">+86.4%</div>
            <div className="text-[10px] font-mono text-[#94a3b8]">vs S&P 500 (+34.0%)</div>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] p-4 shadow-inner">
          <div className="text-xs font-mono text-[#94a3b8]">Annualized CAGR</div>
          <div className="mt-1 text-xl font-bold font-mono text-white">48.5%</div>
          <div className="text-[11px] text-emerald-400 mt-0.5">High Growth Band</div>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] p-4 shadow-inner">
          <div className="text-xs font-mono text-[#94a3b8]">Sharpe Ratio</div>
          <div className="mt-1 text-xl font-bold font-mono text-emerald-300">2.18</div>
          <div className="text-[11px] text-[#94a3b8] mt-0.5">Risk-adjusted return</div>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] p-4 shadow-inner">
          <div className="text-xs font-mono text-[#94a3b8]">Max Drawdown</div>
          <div className="mt-1 text-xl font-bold font-mono text-rose-400">-14.2%</div>
          <div className="text-[11px] text-[#94a3b8] mt-0.5">April 2026 consolidation</div>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] p-4 shadow-inner">
          <div className="text-xs font-mono text-[#94a3b8]">Portfolio Beta</div>
          <div className="mt-1 text-xl font-bold font-mono text-cyan-300">1.28</div>
          <div className="text-[11px] text-[#94a3b8] mt-0.5">Relative to SPX</div>
        </div>
      </div>

      {/* Visual Chart: 24-Month Return Trajectory */}
      <div className="mt-8 rounded-xl border border-white/[0.08] bg-[#0b0e14] p-5 shadow-inner">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 mb-4">
          <div className="flex items-center gap-2">
            <BarChart3 size={15} className="text-emerald-400" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">
              Normalized 2-Year Total Return Trajectory (Base 100)
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
              <span className="h-2 w-2 rounded-full bg-emerald-400"></span> Star Basket (+120%)
            </span>
            <span className="flex items-center gap-1.5 text-[#94a3b8]">
              <span className="h-2 w-2 rounded-full bg-slate-500"></span> S&P 500 (+34%)
            </span>
          </div>
        </div>

        {/* SVG Sparkline Container */}
        <div className="relative h-44 w-full">
          <svg viewBox="0 0 600 170" className="h-full w-full overflow-visible">
            <defs>
              <linearGradient id="basketGlow" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Grid lines */}
            <line x1="0" y1="160" x2="600" y2="160" stroke="#222734" strokeDasharray="4 4" />
            <line x1="0" y1="115" x2="600" y2="115" stroke="#222734" strokeDasharray="4 4" />
            <line x1="0" y1="65" x2="600" y2="65" stroke="#222734" strokeDasharray="4 4" />
            <line x1="0" y1="15" x2="600" y2="15" stroke="#222734" strokeDasharray="4 4" />

            {/* SP500 Trajectory Line */}
            <path
              d="M 0,160 L 50,155 L 100,147 L 150,140 L 200,132 L 250,126 L 300,128 L 350,122 L 400,119 L 450,124 L 500,120 L 550,116 L 600,115"
              fill="none"
              stroke="#64748b"
              strokeWidth="2"
              strokeDasharray="3 3"
            />

            {/* Star Basket Area Gradient */}
            <path
              d="M 0,160 L 50,141 L 100,117 L 150,100 L 200,78 L 250,57 L 300,48 L 350,31 L 400,15 L 450,23 L 500,9 L 550,-8 L 600,3 L 600,160 Z"
              fill="url(#basketGlow)"
            />

            {/* Star Basket Trajectory Line */}
            <path
              d="M 0,160 L 50,141 L 100,117 L 150,100 L 200,78 L 250,57 L 300,48 L 350,31 L 400,15 L 450,23 L 500,9 L 550,-8 L 600,3"
              fill="none"
              stroke="#10b981"
              strokeWidth="3"
            />

            {/* Highlight End Points */}
            <circle cx="600" cy="3" r="5" fill="#10b981" />
            <circle cx="600" cy="115" r="4" fill="#64748b" />
          </svg>

          {/* Month Axis Labels */}
          <div className="mt-2 flex justify-between text-[10px] font-mono text-[#94a3b8]">
            <span>Sep 2024</span>
            <span>Mar 2025</span>
            <span>Sep 2025</span>
            <span>Mar 2026</span>
            <span className="text-emerald-400 font-bold">Sep 2026</span>
          </div>
        </div>
      </div>

      {/* Conviction Basket Holdings Breakdown */}
      <div className="mt-8 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#94a3b8] flex items-center gap-1.5">
            <Layers size={14} className="text-sky-400" /> Core Basket Allocation & 2-Year Trailing Returns
          </span>
          <span className="text-[11px] font-mono text-[#94a3b8]">
            Rebalanced quarterly based on datacenter capex run-rate
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {PORTFOLIO_COMPONENTS.map((item) => {
            const isSelected = selectedHolding === item.ticker;
            return (
              <div
                key={item.ticker}
                onClick={() => setSelectedHolding(item.ticker)}
                className={`rounded-xl border p-4 transition-all duration-150 cursor-pointer text-left ${
                  isSelected
                    ? 'border-emerald-500/60 bg-[#1a1f2b] shadow-lg shadow-emerald-950/20 ring-1 ring-emerald-500/30'
                    : 'border-white/[0.08] bg-[#0b0e14] hover:border-white/[0.16] hover:bg-[#10141d]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-bold font-mono text-white">{item.ticker}</span>
                  <span className="text-xs font-mono font-bold text-[#94a3b8]">{item.weight}</span>
                </div>
                <div className="text-xs font-medium text-slate-300 mt-1 truncate">{item.name}</div>
                <div className="text-[11px] text-[#94a3b8] mt-0.5 line-clamp-1">{item.role}</div>

                <div className="mt-3 pt-2.5 border-t border-white/[0.08] flex items-center justify-between text-xs font-mono">
                  <span className="text-[#94a3b8]">2Y Return:</span>
                  <span className={`font-bold ${item.color}`}>{item.twoYearReturn}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Holding Deep Dive Box */}
      <div className="mt-6 rounded-xl border border-white/[0.08] bg-[#0b0e14] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#f1f5f9]">
        <div className="flex items-center gap-2.5">
          <Zap size={16} className="text-emerald-400 shrink-0" />
          <span>
            Active Deep-Dive Thesis for <strong className="text-white font-mono">{selectedHolding}</strong>: Primary beneficiary of the compounding cloud datacenter capex cycle with superior pricing power and defensive operating moats.
          </span>
        </div>
        <div className="shrink-0 font-mono text-[11px] text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2.5 py-1 rounded-lg">
          Allocation Locked: 100% Core Focus
        </div>
      </div>
    </div>
  );
}
