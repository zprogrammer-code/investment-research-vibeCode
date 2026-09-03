import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sliders, Layers, Zap, Sparkles } from 'lucide-react';
import TechnologyPyramidModel from '../components/TechnologyPyramidModel.jsx';
import CloudRiskCalculator from '../components/CloudRiskCalculator.jsx';

export default function ScenariosPage() {
  const [activeModel, setActiveModel] = useState('cloud-risk');

  return (
    <div className="min-h-screen bg-[#0b0e14] text-[#f1f5f9] font-sans antialiased relative selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Top Ambient Space Glow */}
      <div 
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.12),_transparent_70%)]" 
        aria-hidden="true" 
      />

      {/* Sticky Header */}
      <header className="border-b border-white/[0.08] bg-[#0b0e14]/80 px-4 py-4 backdrop-blur sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="rounded-lg border border-white/[0.08] bg-[#151922] px-3 py-1.5 text-sm font-medium text-[#f1f5f9] transition hover:border-indigo-500/40 hover:text-white"
            >
              ← Home
            </Link>
            <span className="hidden sm:inline-block text-xs font-mono text-[#94a3b8]">
              // QUANTITATIVE SCENARIO LAB & STRESS-TEST ENGINE
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-mono font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Real-time Simulation Active
            </span>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-7xl px-4 py-8 space-y-8">
        {/* Title Header */}
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/40 bg-indigo-500/10 px-3.5 py-1 text-xs font-mono font-semibold text-indigo-300 shadow-[0_0_24px_rgba(99,102,241,0.35)] backdrop-blur">
            <Sparkles size={13} className="text-indigo-400 animate-pulse" />
            <span>MACRO STRESS TESTING & VALUE STACK ANALYSIS</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[#f1f5f9] sm:text-4xl">
            Scenario Modeling & Sensitivity Lab
          </h1>
          <p className="max-w-3xl text-sm sm:text-base text-[#94a3b8] leading-relaxed font-medium">
            Model cases and assumptions over time — assess supply strain sensitivities across Google Cloud, Azure, and AWS, and explore hardware bottlenecks and policy responses in the structural technology stack.
          </p>
        </div>

        {/* Model Selection Tabs (Discord/Steam Style) */}
        <div className="flex flex-wrap items-center gap-3 bg-[#151922] p-1.5 rounded-2xl border border-white/[0.08] shadow-md w-fit">
          <button
            onClick={() => setActiveModel('cloud-risk')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-mono font-bold rounded-xl transition ${
              activeModel === 'cloud-risk'
                ? 'bg-[#1e2430] text-white border border-indigo-500/50 shadow-sm ring-1 ring-indigo-500/30'
                : 'text-[#94a3b8] hover:text-[#f1f5f9] hover:bg-[#1a1f2b]'
            }`}
          >
            <Sliders size={14} className={activeModel === 'cloud-risk' ? 'text-emerald-400' : 'text-[#94a3b8]'} />
            <span>Hyperscaler Cloud Risk Model</span>
          </button>
          <button
            onClick={() => setActiveModel('tech-pyramid')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-mono font-bold rounded-xl transition ${
              activeModel === 'tech-pyramid'
                ? 'bg-[#1e2430] text-white border border-indigo-500/50 shadow-sm ring-1 ring-indigo-500/30'
                : 'text-[#94a3b8] hover:text-[#f1f5f9] hover:bg-[#1a1f2b]'
            }`}
          >
            <Layers size={14} className={activeModel === 'tech-pyramid' ? 'text-sky-400' : 'text-[#94a3b8]'} />
            <span>Tech Value Stack Bottlenecks</span>
          </button>
        </div>

        {/* Active Scenario Component */}
        <div>
          {activeModel === 'cloud-risk' ? (
            <CloudRiskCalculator />
          ) : (
            <TechnologyPyramidModel />
          )}
        </div>
      </main>
    </div>
  );
}
