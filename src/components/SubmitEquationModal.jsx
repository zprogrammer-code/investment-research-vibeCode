import { useState } from 'react';
import { X, Check, Send, Sparkles, BookOpen, AlertCircle } from 'lucide-react';

export default function SubmitEquationModal({ isOpen, onClose, initialEquationName = '' }) {
  const [equationName, setEquationName] = useState(initialEquationName);
  const [formula, setFormula] = useState('');
  const [domain, setDomain] = useState('Quantitative Portfolio Construction');
  const [thesis, setThesis] = useState('');
  const [author, setAuthor] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!equationName || !formula) return;
    
    // Save to local storage for persistence
    const saved = JSON.parse(localStorage.getItem('quantext_suggested_equations') || '[]');
    saved.push({
      equationName,
      formula,
      domain,
      thesis,
      author: author || 'Anonymous Institutional Contributor',
      date: new Date().toISOString()
    });
    localStorage.setItem('quantext_suggested_equations', JSON.stringify(saved));
    
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setEquationName('');
      setFormula('');
      setThesis('');
      setAuthor('');
      onClose();
    }, 2200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-xl bg-[#151922] border border-white/[0.08] rounded-2xl shadow-2xl overflow-hidden text-[#f1f5f9]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] p-5 bg-[#0b0e14]">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.3)]">
              <Sparkles size={16} />
            </span>
            <div>
              <h3 className="text-base font-bold text-white font-sans">
                Submit Mathematical Framework
              </h3>
              <p className="text-xs font-mono text-[#94a3b8]">
                Quantext Compendium // Hillcrest Capital Peer Review
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl border border-white/[0.08] bg-[#151922] text-[#94a3b8] hover:text-white hover:bg-[#1e2430] transition"
            aria-label="Close modal"
          >
            <X size={17} />
          </button>
        </div>

        {/* Content */}
        {submitted ? (
          <div className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Check size={28} />
            </div>
            <h4 className="text-xl font-bold text-white font-sans">Equation Submitted!</h4>
            <p className="text-xs sm:text-sm text-[#94a3b8] max-w-md mx-auto leading-relaxed">
              Your mathematical formulation has been queued for institutional review by the Hillcrest Capital research team. Approved models are indexed directly into the Quantext compendium.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-[#94a3b8] mb-1.5">
                Equation / Framework Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Shannon Entropy in Portfolio Diversification"
                value={equationName}
                onChange={(e) => setEquationName(e.target.value)}
                className="w-full rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3.5 py-2 text-sm text-[#f1f5f9] placeholder-[#94a3b8]/60 focus:border-indigo-500/60 focus:outline-none shadow-inner"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-[#94a3b8] mb-1.5">
                  Mathematical Expression <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. H(X) = -Σ P(x) log2 P(x)"
                  value={formula}
                  onChange={(e) => setFormula(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3.5 py-2 font-mono text-sm text-emerald-300 placeholder-[#94a3b8]/60 focus:border-indigo-500/60 focus:outline-none shadow-inner"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-[#94a3b8] mb-1.5">
                  Domain / Category
                </label>
                <select
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3 py-2 text-sm text-[#f1f5f9] focus:border-indigo-500/60 focus:outline-none shadow-inner cursor-pointer"
                >
                  <option value="Quantitative Portfolio Construction">Quantitative Portfolio Construction</option>
                  <option value="Macroeconomic Production Models">Macroeconomic Production Models</option>
                  <option value="Information Theory & Machine Intelligence">Information Theory & Machine Intelligence</option>
                  <option value="Derivatives Pricing & Volatility">Derivatives Pricing & Volatility</option>
                  <option value="Risk & Drawdown Thermodynamics">Risk & Drawdown Thermodynamics</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-[#94a3b8] mb-1.5">
                Institutional Thesis & Commentary
              </label>
              <textarea
                rows={3}
                placeholder="Explain the practical application, boundary conditions, or how this framework uncovers structural edge..."
                value={thesis}
                onChange={(e) => setThesis(e.target.value)}
                className="w-full rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3.5 py-2 text-xs sm:text-sm text-[#f1f5f9] placeholder-[#94a3b8]/60 focus:border-indigo-500/60 focus:outline-none shadow-inner leading-relaxed resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-[#94a3b8] mb-1.5">
                Submitter Handle or Affiliation (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. @quant_researcher or Stanford AI Lab"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3.5 py-2 text-xs text-[#f1f5f9] placeholder-[#94a3b8]/60 focus:border-indigo-500/60 focus:outline-none shadow-inner"
              />
            </div>

            {/* Footer buttons */}
            <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between">
              <span className="text-[11px] font-mono text-[#94a3b8] flex items-center gap-1.5">
                <AlertCircle size={13} className="text-indigo-400" />
                Reviewed before public indexing
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-1.5 rounded-xl border border-white/[0.08] bg-[#151922] text-xs font-mono text-[#94a3b8] hover:text-white transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-xl bg-indigo-600 border border-indigo-500/50 px-4 py-1.5 text-xs font-mono font-bold text-white shadow-lg shadow-indigo-950/40 hover:bg-indigo-500 transition"
                >
                  <Send size={13} />
                  <span>Submit for Review</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
