import { useState, useMemo } from 'react';
import { 
  BookOpen, Sparkles, PlusCircle, ArrowRight, Calculator, 
  Lightbulb, TrendingUp, Cpu, Compass, Info, Check, Copy, Share2, Layers
} from 'lucide-react';
import Navbar from '../components/Navbar.jsx';
import SubmitEquationModal from '../components/SubmitEquationModal.jsx';

export default function FamousEquationsPage() {
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [equationModalOpen, setEquationModalOpen] = useState(false);
  const [modalInitialName, setModalInitialName] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  // Mini-Calculator States
  // 1. Rule of 25 Calculator
  const [annualExpenses, setAnnualExpenses] = useState(100000);
  const [annualSavings, setAnnualSavings] = useState(30000);

  // 2. Kelly Criterion Calculator
  const [winProbPercent, setWinProbPercent] = useState(60); // 60%
  const [payoffRatio, setPayoffRatio] = useState(2.0); // 2:1 payoff

  // Calculated Rule of 25 values
  const rule25Target = useMemo(() => annualExpenses * 25, [annualExpenses]);
  const monthlySafeDistribution = useMemo(() => (rule25Target * 0.04) / 12, [rule25Target]);
  
  // Time to escape velocity estimation (approx compounding formula)
  const yearsBroadMarket = useMemo(() => {
    // 8% CAGR
    let current = 0;
    let years = 0;
    while (current < rule25Target && years < 60) {
      current = (current + annualSavings) * 1.08;
      years++;
    }
    return years;
  }, [rule25Target, annualSavings]);

  const yearsHyperscaler = useMemo(() => {
    // 15% CAGR concentrated basket
    let current = 0;
    let years = 0;
    while (current < rule25Target && years < 60) {
      current = (current + annualSavings) * 1.15;
      years++;
    }
    return years;
  }, [rule25Target, annualSavings]);

  // Calculated Kelly Criterion values
  const kellyFraction = useMemo(() => {
    const p = winProbPercent / 100;
    const q = 1 - p;
    const b = payoffRatio;
    if (b <= 0) return 0;
    const f = (b * p - q) / b;
    return Math.max(0, f);
  }, [winProbPercent, payoffRatio]);

  const halfKelly = useMemo(() => kellyFraction / 2, [kellyFraction]);

  const handleOpenCommentaryModal = (eqName) => {
    setModalInitialName(eqName);
    setEquationModalOpen(true);
  };

  const handleCopyFormula = (id, formulaText) => {
    navigator.clipboard.writeText(formulaText);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="min-h-screen bg-[#0b0e14] text-[#f1f5f9] font-sans antialiased relative selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Top Ambient Space Glow */}
      <div 
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.18),_rgba(168,85,247,0.06),_transparent_70%)]" 
        aria-hidden="true" 
      />

      {/* Global Navbar */}
      <Navbar contextBadge="// INTELLECTUAL TOOLKIT · FAMOUS EQUATIONS COMPENDIUM" />

      <main className="relative mx-auto max-w-6xl px-4 py-10 space-y-14">
        {/* ========================================================================= */}
        {/* HERO SECTION */}
        {/* ========================================================================= */}
        <section className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/40 bg-indigo-500/10 px-3.5 py-1 text-xs font-mono font-semibold text-indigo-300 shadow-[0_0_24px_rgba(99,102,241,0.35)] backdrop-blur">
            <Sparkles size={13} className="text-indigo-400 animate-pulse" />
            <span>⚡ QUANTITATIVE FOUNDATIONS & MATHEMATICAL COMPENDIUM</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#f1f5f9] sm:text-5xl lg:text-6xl text-balance">
              Famous Equations of Modern Capitalism & Computation
            </h1>
            <p className="max-w-3xl text-sm sm:text-base text-[#94a3b8] leading-relaxed font-medium">
              The fundamental mathematical laws governing compounding economic output, portfolio escape velocity, capital-labor substitution, and asymmetric decision theory in institutional asset allocation.
            </p>
          </div>

          {/* Quick Category Jump Bar */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {[
              { id: 'ALL', label: 'All Models' },
              { id: 'MACRO', label: 'Macro Production' },
              { id: 'PORTFOLIO', label: 'Portfolio Escape Velocity' },
              { id: 'SIZING', label: 'Optimal Sizing & Probability' },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-semibold transition ${
                  selectedCategory === cat.id
                    ? 'bg-[#1e2430] text-white border border-indigo-500/50 shadow-sm ring-1 ring-indigo-500/30'
                    : 'bg-[#151922] text-[#94a3b8] border border-white/[0.08] hover:text-[#f1f5f9] hover:bg-[#1e2430]/60'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </section>

        {/* ========================================================================= */}
        {/* EQUATION 1: COBB-DOUGLAS AGGREGATE PRODUCTION MODEL */}
        {/* ========================================================================= */}
        {(selectedCategory === 'ALL' || selectedCategory === 'MACRO') && (
          <section id="cobb-douglas" className="space-y-6 scroll-mt-20">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-mono font-bold">
                  01
                </span>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#f1f5f9] tracking-tight">
                    The Cobb-Douglas Aggregate Production Model
                  </h2>
                  <p className="text-xs font-mono text-[#94a3b8]">
                    Macroeconomic Output Elasticities & Labor-to-Capital Conversion
                  </p>
                </div>
              </div>

              <button
                onClick={() => handleCopyFormula('cobb-douglas', 'Y = A * K^alpha * L^beta * M^gamma')}
                className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#151922] px-3 py-1 text-xs font-mono text-[#94a3b8] hover:text-white hover:bg-[#1e2430] transition"
              >
                {copiedId === 'cobb-douglas' ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                <span>{copiedId === 'cobb-douglas' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Equation Container & Narrative */}
              <div className="lg:col-span-8 bg-[#151922] border border-white/[0.08] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
                {/* Modern Formula Display Box */}
                <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] p-5 text-center shadow-inner space-y-2">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-[#94a3b8]">
                    Tri-Factor Autonomous Production Formulation
                  </div>
                  <div className="font-mono text-xl sm:text-2xl text-emerald-300 font-bold tracking-wide">
                    Y = A · K<sup>&alpha;</sup> · L<sup>&beta;</sup> · M<sup>&gamma;</sup>
                  </div>
                  <div className="text-xs font-mono text-[#94a3b8]">
                    where &alpha; + &beta; + &gamma; &ge; 1 (Increasing Returns to Scale via Digital Replication)
                  </div>
                </div>

                <div className="space-y-4 text-sm text-[#f1f5f9] leading-relaxed">
                  <p>
                    Classical macroeconomics believed enterprise could scale output ($Y$) only through a linear combination of physical hardware/tools ($K$) and biological worker hours ($L$). This created natural diminishing returns and bound real GDP growth to demographic birth rates and linear hardware/tool accumulation.
                  </p>
                  <p>
                    The deployment of frontier neural weights represents a permanent phase shift: <strong className="text-white">Human Labor ($L$) is converting into Software Capital ($K$ and $M$)</strong>, the combination of physical capital and Cognitive capital which have recently been percieved as intangible assets. Software Capital has zero marginal replication cost, instant global distribution, and non-diminishing 24/7 productivity.
                  </p>
                </div>

                {/* Variable Glossary */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-[#94a3b8] flex items-center gap-2">
                    <Compass size={14} className="text-emerald-400" /> Mathematical Variable Glossary
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
                    <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] p-3 shadow-inner">
                      <span className="font-bold text-emerald-400">Y · Economic Output</span>
                      <p className="text-[11px] text-[#94a3b8] mt-1 font-sans">Total real goods, services, and digital GDP generated by the productive entity.</p>
                    </div>
                    <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] p-3 shadow-inner">
                      <span className="font-bold text-sky-400">A · Total Factor Productivity</span>
                      <p className="text-[11px] text-[#94a3b8] mt-1 font-sans">Efficiency multiplier driven by scientific breakthroughs, algorithms, and process design.</p>
                    </div>
                    <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] p-3 shadow-inner">
                      <span className="font-bold text-amber-400">K · Physical Capital</span>
                      <p className="text-[11px] text-[#94a3b8] mt-1 font-sans">Man-made, reusable physical assets: GPUs, datacenters, sub-stations, and fiber.</p>
                    </div>
                    <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] p-3 shadow-inner">
                      <span className="font-bold text-indigo-400">M · Cognitive Capital (AI)</span>
                      <p className="text-[11px] text-[#94a3b8] mt-1 font-sans">Encoded intelligence weights capable of autonomous reasoning and labor execution.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Interactive Commentary & Submission Card */}
              <div className="lg:col-span-4 space-y-4">
                {/* Institutional Takeaway Card */}
                <div className="rounded-2xl border border-white/[0.08] bg-[#151922] p-5 space-y-3 shadow-xl">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                    <Lightbulb size={14} /> Capitalist Substitution Thesis
                  </div>
                  <p className="text-xs text-[#94a3b8] leading-relaxed">
                    Under the Cobb-Douglas expansion, entities that own the cognitive weights ($M$) and datacenter power capacity ($K$) extract disproportionate economic rents compared to entities relying predominantly on wage-compensated biological labor ($L$).
                  </p>
                  <div className="pt-2 border-t border-white/[0.08] text-[11px] font-mono text-[#94a3b8]">
                    Source: Hillcrest Macro Synthesis · Q3 2026
                  </div>
                </div>

                {/* Submit Commentary Card */}
                <div className="rounded-2xl border border-dashed border-indigo-500/30 bg-indigo-950/15 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-indigo-300">
                    <PlusCircle size={14} /> Submit Model Commentary
                  </div>
                  <p className="text-xs text-[#94a3b8] leading-relaxed">
                    Have an empirical critique or mathematical extension to the Cobb-Douglas automation model? Submit commentary for peer indexing.
                  </p>
                  <button
                    onClick={() => handleOpenCommentaryModal('Cobb-Douglas Aggregate Production Model')}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 border border-indigo-500/50 py-2 text-xs font-mono font-bold text-white shadow-md hover:bg-indigo-500 transition"
                  >
                    <span>Submit Commentary</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ========================================================================= */}
        {/* EQUATION 2: THE RULE OF 25 & 4% SAFE WITHDRAWAL FRAMEWORK */}
        {/* ========================================================================= */}
        {(selectedCategory === 'ALL' || selectedCategory === 'PORTFOLIO') && (
          <section id="rule-of-25" className="space-y-6 scroll-mt-20">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400 text-xs font-mono font-bold">
                  02
                </span>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#f1f5f9] tracking-tight">
                    The Rule of 25 & 4% Safe Withdrawal Framework
                  </h2>
                  <p className="text-xs font-mono text-[#94a3b8]">
                    Portfolio Escape Velocity & Hyperscaler Compounding Acceleration
                  </p>
                </div>
              </div>

              <button
                onClick={() => handleCopyFormula('rule-25', 'W = 25 * AnnualExpenses <=> SWR = AnnualExpenses / W = 4%')}
                className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#151922] px-3 py-1 text-xs font-mono text-[#94a3b8] hover:text-white hover:bg-[#1e2430] transition"
              >
                {copiedId === 'rule-25' ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                <span>{copiedId === 'rule-25' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Equation Container & Narrative */}
              <div className="lg:col-span-8 bg-[#151922] border border-white/[0.08] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
                {/* Modern Formula Display Box */}
                <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] p-5 text-center shadow-inner space-y-2">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-[#94a3b8]">
                    Perpetual Capital Escape Velocity Equation
                  </div>
                  <div className="font-mono text-xl sm:text-2xl text-sky-300 font-bold tracking-wide">
                    Target Wealth (W) = 25 &times; Annual Living Expenses
                  </div>
                  <div className="text-xs font-mono text-emerald-400">
                    Safe Withdrawal Rate (SWR) = 1 &divide; 25 = 4.00% Sustainable Annual Yield
                  </div>
                </div>

                <div className="space-y-4 text-sm text-[#f1f5f9] leading-relaxed">
                  <p>
                    Originating from the landmark Trinity Study and Bengen historical safe withdrawal analytics, the <strong className="text-white">Rule of 25</strong> identifies the exact threshold where an asset portfolio achieves escape velocity: the passive yield and capital appreciation comfortably exceed lifetime distribution requirements with near-zero probability of ruin over a 30+ year horizon.
                  </p>
                  <p>
                    Under traditional 60/40 balanced indexation (compounding at 7–8% nominal CAGR), accumulating $25\times$ annual living expenses requires <strong className="text-white">32 to 36 years</strong> of consistent savings. However, institutional positioning in the hyperscaler infrastructure capex cycle (Alphabet, Microsoft, Nvidia, Amazon, TSMC) compounding at 14–16% CAGR collapses the accumulation horizon down to <strong className="text-emerald-400">~18 to 22 years</strong>, compressing time-to-independence by over a decade.
                  </p>
                </div>

                {/* Interactive Escape Velocity Sandbox */}
                <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] p-5 space-y-4 shadow-inner">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-sky-400 flex items-center gap-2">
                      <Calculator size={14} /> Interactive Escape Velocity Sandbox
                    </span>
                    <span className="text-[11px] font-mono text-[#94a3b8]">Dynamic SWR Model</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-mono uppercase text-[#94a3b8] mb-1">
                        Annual Living Expenses ($)
                      </label>
                      <input
                        type="number"
                        step={5000}
                        value={annualExpenses}
                        onChange={(e) => setAnnualExpenses(Math.max(10000, Number(e.target.value)))}
                        className="w-full rounded-xl border border-white/[0.08] bg-[#151922] px-3.5 py-2 font-mono text-sm text-white focus:outline-none focus:border-sky-500/50"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-mono uppercase text-[#94a3b8] mb-1">
                        Annual Portfolio Savings ($)
                      </label>
                      <input
                        type="number"
                        step={5000}
                        value={annualSavings}
                        onChange={(e) => setAnnualSavings(Math.max(1000, Number(e.target.value)))}
                        className="w-full rounded-xl border border-white/[0.08] bg-[#151922] px-3.5 py-2 font-mono text-sm text-white focus:outline-none focus:border-sky-500/50"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    <div className="rounded-xl border border-white/[0.08] bg-[#151922] p-3">
                      <div className="text-[10px] font-mono uppercase text-[#94a3b8]">Target 25x Portfolio</div>
                      <div className="text-base font-bold font-mono text-sky-400 mt-0.5">
                        ${(rule25Target / 1e6).toFixed(2)}M
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/[0.08] bg-[#151922] p-3">
                      <div className="text-[10px] font-mono uppercase text-[#94a3b8]">Monthly 4% Payout</div>
                      <div className="text-base font-bold font-mono text-emerald-400 mt-0.5">
                        ${Math.round(monthlySafeDistribution).toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/[0.08] bg-[#151922] p-3">
                      <div className="text-[10px] font-mono uppercase text-[#94a3b8]">Broad Index (8%)</div>
                      <div className="text-base font-bold font-mono text-slate-300 mt-0.5">
                        ~{yearsBroadMarket} Years
                      </div>
                    </div>
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3">
                      <div className="text-[10px] font-mono uppercase text-emerald-400">Hyperscalers (15%)</div>
                      <div className="text-base font-bold font-mono text-emerald-300 mt-0.5">
                        ~{yearsHyperscaler} Years
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Commentary & Submit Box */}
              <div className="lg:col-span-4 space-y-4">
                <div className="rounded-2xl border border-white/[0.08] bg-[#151922] p-5 space-y-3 shadow-xl">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-sky-400">
                    <TrendingUp size={14} /> Time Compression Alpha
                  </div>
                  <p className="text-xs text-[#94a3b8] leading-relaxed">
                    By shifting from passive market weighting to secular capex monopolies with zero-marginal-cost software revenue, institutional investors generate <strong className="text-white">~14 years of lifetime duration alpha</strong>.
                  </p>
                  <div className="pt-2 border-t border-white/[0.08] text-[11px] font-mono text-[#94a3b8]">
                    Rule: W = 25E · SWR = 4%
                  </div>
                </div>

                <div className="rounded-2xl border border-dashed border-sky-500/30 bg-sky-950/15 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-sky-300">
                    <PlusCircle size={14} /> Suggest Withdrawal Model
                  </div>
                  <p className="text-xs text-[#94a3b8] leading-relaxed">
                    Want to contribute dynamic guardrails models (e.g. Guyton-Klinger, VPW, or Cape-Adjusted SWR)? Submit your framework.
                  </p>
                  <button
                    onClick={() => handleOpenCommentaryModal('The Rule of 25 & 4% Safe Withdrawal Framework')}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-sky-600 border border-sky-500/50 py-2 text-xs font-mono font-bold text-white shadow-md hover:bg-sky-500 transition"
                  >
                    <span>Submit Commentary</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ========================================================================= */}
        {/* EQUATION 3: KELLY CRITERION */}
        {/* ========================================================================= */}
        {(selectedCategory === 'ALL' || selectedCategory === 'SIZING') && (
          <section id="kelly-criterion" className="space-y-6 scroll-mt-20">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400 text-xs font-mono font-bold">
                  03
                </span>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#f1f5f9] tracking-tight">
                    The Kelly Criterion
                  </h2>
                  <p className="text-xs font-mono text-[#94a3b8]">
                    Optimal Geometric Wealth Growth & Asymmetric Allocation Sizing
                  </p>
                </div>
              </div>

              <button
                onClick={() => handleCopyFormula('kelly', 'f* = (b*p - q) / b')}
                className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#151922] px-3 py-1 text-xs font-mono text-[#94a3b8] hover:text-white hover:bg-[#1e2430] transition"
              >
                {copiedId === 'kelly' ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                <span>{copiedId === 'kelly' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Equation Container & Narrative */}
              <div className="lg:col-span-8 bg-[#151922] border border-white/[0.08] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
                {/* Modern Formula Display Box */}
                <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] p-5 text-center shadow-inner space-y-2">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-[#94a3b8]">
                    Optimal Geometric Growth Formulation (John L. Kelly Jr., 1956)
                  </div>
                  <div className="font-mono text-xl sm:text-2xl text-amber-300 font-bold tracking-wide">
                    f<sup>*</sup> = (b &middot; p &minus; q) &divide; b = p &minus; (q &divide; b)
                  </div>
                  <div className="text-xs font-mono text-[#94a3b8]">
                    where p + q = 1, maximizing expected logarithmic rate of wealth growth: E[log(W_t)]
                  </div>
                </div>

                <div className="space-y-4 text-sm text-[#f1f5f9] leading-relaxed">
                  <p>
                    Developed by Bell Labs physicist John L. Kelly Jr. and famously utilized by Edward O. Thorp and Claude Shannon, the <strong className="text-white">Kelly Criterion</strong> answers the most critical question in quantitative finance: <em className="text-slate-300">"Once you have a structural edge, exactly how much capital should you risk?"</em>
                  </p>
                  <p>
                    Under-allocating causes slow sub-optimal compounding, while over-allocating inevitably drives the geometric mean return negative due to the mathematical certainty of gambler's ruin. In practice, institutional macro funds utilize <strong className="text-amber-300 font-mono">Half-Kelly (0.50 &middot; f*)</strong> to protect against parameter estimation error and black-swan tail risk while capturing ~75% of maximum theoretical growth rate with only 25% of the volatility.
                  </p>
                </div>

                {/* Interactive Kelly Calculator */}
                <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] p-5 space-y-4 shadow-inner">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
                      <Calculator size={14} /> Interactive Kelly Position Sizing Sandbox
                    </span>
                    <span className="text-[11px] font-mono text-[#94a3b8]">Logarithmic Growth</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-mono uppercase text-[#94a3b8]">
                          Estimated Win Probability (p)
                        </label>
                        <span className="text-xs font-mono font-bold text-white">{winProbPercent}%</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={90}
                        step={1}
                        value={winProbPercent}
                        onChange={(e) => setWinProbPercent(Number(e.target.value))}
                        className="w-full h-2 rounded-lg bg-[#151922] accent-amber-400 cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-mono uppercase text-[#94a3b8]">
                          Payoff Ratio (b : 1 Odds)
                        </label>
                        <span className="text-xs font-mono font-bold text-white">{payoffRatio.toFixed(1)}x</span>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={5.0}
                        step={0.1}
                        value={payoffRatio}
                        onChange={(e) => setPayoffRatio(Number(e.target.value))}
                        className="w-full h-2 rounded-lg bg-[#151922] accent-amber-400 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <div className="rounded-xl border border-white/[0.08] bg-[#151922] p-3">
                      <div className="text-[10px] font-mono uppercase text-[#94a3b8]">Full Kelly (Max Growth)</div>
                      <div className="text-lg font-bold font-mono text-amber-400 mt-0.5">
                        {(kellyFraction * 100).toFixed(1)}% of Bankroll
                      </div>
                    </div>
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3">
                      <div className="text-[10px] font-mono uppercase text-emerald-400 font-semibold">
                        Institutional Half-Kelly
                      </div>
                      <div className="text-lg font-bold font-mono text-emerald-300 mt-0.5">
                        {(halfKelly * 100).toFixed(1)}% Recommended
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/[0.08] bg-[#151922] p-3">
                      <div className="text-[10px] font-mono uppercase text-[#94a3b8]">Risk Assessment</div>
                      <div className="text-xs font-bold font-mono text-white mt-1">
                        {kellyFraction === 0 ? 'Negative Edge: No Trade' : kellyFraction > 0.4 ? 'Aggressive Asymmetry' : 'Standard Edge'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Commentary & Submit Box */}
              <div className="lg:col-span-4 space-y-4">
                <div className="rounded-2xl border border-white/[0.08] bg-[#151922] p-5 space-y-3 shadow-xl">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-amber-400">
                    <Info size={14} /> The Asymmetry Paradox
                  </div>
                  <p className="text-xs text-[#94a3b8] leading-relaxed">
                    Kelly sizing proves that even with a 90% win rate, bet sizes exceeding $f^*$ result in catastrophic drawdown over time. Sizing discipline dominates stock selection in high-beta AI cycles.
                  </p>
                  <div className="pt-2 border-t border-white/[0.08] text-[11px] font-mono text-[#94a3b8]">
                    Recommendation: Half-Kelly (50% scale)
                  </div>
                </div>

                <div className="rounded-2xl border border-dashed border-amber-500/30 bg-amber-950/15 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-amber-300">
                    <PlusCircle size={14} /> Suggest Sizing Framework
                  </div>
                  <p className="text-xs text-[#94a3b8] leading-relaxed">
                    Propose extensions for fractional Kelly under fat-tailed Student-t distributions or Black-Litterman multi-asset constraints.
                  </p>
                  <button
                    onClick={() => handleOpenCommentaryModal('The Kelly Criterion')}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-600 border border-amber-500/50 py-2 text-xs font-mono font-bold text-white shadow-md hover:bg-amber-500 transition"
                  >
                    <span>Submit Commentary</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ========================================================================= */}
        {/* GLOBAL BOTTOM SUGGESTION HERO CARD */}
        {/* ========================================================================= */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#151922] p-8 text-center space-y-4 shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 shadow-[0_0_20px_rgba(99,102,241,0.3)]">
            <BookOpen size={22} />
          </div>
          <div className="space-y-1.5 max-w-xl mx-auto">
            <h3 className="text-xl font-bold text-white tracking-tight">
              Have an Equation or Mathematical Model to Index?
            </h3>
            <p className="text-xs sm:text-sm text-[#94a3b8] leading-relaxed">
              We welcome submissions from quantitative researchers, economists, and systems engineers. Propose new mathematical formulations for evaluation by the Hillcrest Capital team.
            </p>
          </div>
          <div className="pt-2 flex justify-center">
            <button
              onClick={() => handleOpenCommentaryModal('General Equation Suggestion')}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 border border-indigo-500/50 px-5 py-2.5 text-xs font-mono font-bold text-white shadow-lg shadow-indigo-950/40 hover:bg-indigo-500 transition"
            >
              <PlusCircle size={15} />
              <span>Suggest an Equation for Review</span>
            </button>
          </div>
        </section>
      </main>

      {/* Submit Equation Modal */}
      <SubmitEquationModal
        isOpen={equationModalOpen}
        onClose={() => setEquationModalOpen(false)}
        initialEquationName={modalInitialName}
      />
    </div>
  );
}
