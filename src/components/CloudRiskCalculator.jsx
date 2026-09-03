import { useMemo, useState, useEffect } from 'react';

const DEFAULT_PROVIDERS = [
  {
    id: 'gcp',
    name: 'Google Cloud',
    shortName: 'GCP',
    ticker: 'GOOGL',
    accent: 'border-sky-500/30 bg-sky-950/20',
    metricAccent: 'text-sky-300',
    revenueRunRate: 80.1,
    rpo: 460.0,
    customSilicon: 24,
    ownedInfra: 75,
    baselineRisk: 1.2,
    latestCapex: 13.2,
    filingSource: '10-Q / 10-K Pipeline',
    highlights: 'TPU v5e/v6e scaling, Gemini infrastructure expansion, deep custom silicon vertical integration.',
    capexExcerpts: [],
  },
  {
    id: 'azure',
    name: 'Microsoft Azure',
    shortName: 'Azure',
    ticker: 'MSFT',
    accent: 'border-cyan-500/30 bg-cyan-950/20',
    metricAccent: 'text-cyan-300',
    revenueRunRate: 123.6,
    rpo: 392.0,
    customSilicon: 4,
    ownedInfra: 45,
    baselineRisk: 2.1,
    latestCapex: 19.0,
    filingSource: '10-K / 10-Q Pipeline',
    highlights: 'Aggressive AI datacenters expansion, OpenAI partner compute commitments, ramping Maia accelerator.',
    capexExcerpts: [],
  },
  {
    id: 'aws',
    name: 'Amazon Web Services',
    shortName: 'AWS',
    ticker: 'AMZN',
    accent: 'border-amber-500/30 bg-amber-950/20',
    metricAccent: 'text-amber-300',
    revenueRunRate: 150.4,
    rpo: 364.0,
    customSilicon: 14,
    ownedInfra: 55,
    baselineRisk: 2.6,
    latestCapex: 17.6,
    filingSource: '10-Q / 10-K Pipeline',
    highlights: 'Trainium2 and Inferentia2 enterprise rollouts, multi-gigawatt power commitments, Anthropic cloud backing.',
    capexExcerpts: [],
  },
];

const Q1_2026_LABEL = 'SEC Pipeline Baseline';


function formatRunwayYears(rpo, revenueRunRate) {
  if (!revenueRunRate) return '—';
  return `${(rpo / revenueRunRate).toFixed(2)} yrs`;
}

function formatRiskScore(score) {
  return score.toFixed(2);
}

function riskBand(score) {
  if (score < 2) return { label: 'Moderate', className: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30' };
  if (score < 3) return { label: 'Elevated', className: 'bg-amber-500/15 text-amber-200 ring-amber-500/30' };
  return { label: 'High', className: 'bg-rose-500/15 text-rose-200 ring-rose-500/30' };
}

function SliderControl({ id, label, hint, min, max, step, value, displayValue, onChange }) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] p-4 sm:p-5 shadow-inner">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <label htmlFor={id} className="text-sm font-semibold text-[#f1f5f9]">
            {label}
          </label>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#94a3b8]">{hint}</p>
        </div>
        <span className="shrink-0 rounded-lg border border-white/[0.08] bg-[#151922] px-3 py-1.5 font-mono text-sm font-bold tabular-nums text-emerald-400 shadow-sm">
          {displayValue}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-[#1e2430] accent-emerald-400 focus:outline-none"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
      />
      <div className="mt-1.5 flex justify-between font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">
        <span>{min === 1 ? '1.0× (Baseline)' : `${min}%`}</span>
        <span>{max === 2 ? '2.0× (Extreme)' : `${max}%`}</span>
      </div>
    </div>
  );
}

function ProviderCard({ provider, metrics, isHighestRisk }) {
  const band = riskBand(metrics.dynamicRisk);

  return (
    <article
      className={`flex flex-col rounded-2xl border p-5 sm:p-6 shadow-xl transition-all duration-200 bg-[#151922] ${
        isHighestRisk ? 'border-emerald-500/50 ring-1 ring-emerald-500/30' : 'border-white/[0.08]'
      }`}
      aria-label={`${provider.shortName} risk metrics`}
    >
      <header className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-emerald-400">{provider.ticker || provider.shortName}</span>
            <span className="text-xs text-[#94a3b8] font-mono">· {provider.filingSource || Q1_2026_LABEL}</span>
          </div>
          <h3 className="mt-1 text-lg font-bold text-[#f1f5f9]">{provider.shortName}</h3>
          <p className="text-xs text-[#94a3b8]">{provider.name}</p>
        </div>
        {isHighestRisk && (
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-wide text-emerald-400 border border-emerald-500/30">
            Highest strain
          </span>
        )}
      </header>

      <dl className="mt-4 grid grid-cols-2 gap-2.5 text-sm">
        <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3 py-2.5 shadow-inner">
          <dt className="text-[10px] font-medium uppercase tracking-wider text-[#94a3b8]">Run-rate</dt>
          <dd className={`mt-0.5 font-mono font-bold tabular-nums ${provider.metricAccent}`}>
            ${provider.revenueRunRate}B
          </dd>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3 py-2.5 shadow-inner">
          <dt className="text-[10px] font-medium uppercase tracking-wider text-[#94a3b8]">RPO Backlog</dt>
          <dd className={`mt-0.5 font-mono font-bold tabular-nums ${provider.metricAccent}`}>
            ${provider.rpo}B
          </dd>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3 py-2.5 shadow-inner">
          <dt className="text-[10px] font-medium uppercase tracking-wider text-[#94a3b8]">Custom silicon</dt>
          <dd className="mt-0.5 font-mono font-bold tabular-nums text-white">{provider.customSilicon}%</dd>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3 py-2.5 shadow-inner">
          <dt className="text-[10px] font-medium uppercase tracking-wider text-[#94a3b8]">Owned infra</dt>
          <dd className="mt-0.5 font-mono font-bold tabular-nums text-white">{provider.ownedInfra}%</dd>
        </div>
      </dl>

      {provider.latestCapex && (
        <div className="mt-3 flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3 py-2 text-xs shadow-inner">
          <span className="text-[#94a3b8]">Quarterly Capex:</span>
          <span className="font-mono font-bold text-emerald-400">${provider.latestCapex}B</span>
        </div>
      )}

      <div className="mt-5 grid gap-3">
        <div
          className={`rounded-xl border border-white/[0.08] bg-[#0b0e14] px-4 py-3 shadow-inner ${
            isHighestRisk ? 'border-emerald-500/30' : ''
          }`}
        >
          <p className="text-[10px] font-medium uppercase tracking-wider text-[#94a3b8]">Backlog runway</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums tracking-tight text-[#f1f5f9]">
            {metrics.backlogRunway}
          </p>
          <p className="mt-0.5 text-xs text-[#94a3b8]">RPO ÷ revenue run-rate</p>
        </div>

        <div
          className={`rounded-xl border px-4 py-3 shadow-inner ${
            isHighestRisk ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-white/[0.08] bg-[#0b0e14]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] font-medium uppercase tracking-wider text-[#94a3b8]">Dynamic risk score</p>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ring-1 ${band.className}`}>
              {band.label}
            </span>
          </div>
          <p className="mt-1 font-mono text-3xl font-bold tabular-nums tracking-tight text-white">
            {formatRiskScore(metrics.dynamicRisk)}
          </p>
          <p className="mt-1 text-xs text-[#94a3b8]">
            Baseline {formatRiskScore(provider.baselineRisk)}
            {metrics.strainDelta > 0 || metrics.rentDelta > 0 ? (
              <>
                {' '}
                · +{formatRiskScore(metrics.strainDelta)} strain · +{formatRiskScore(metrics.rentDelta)} rent
              </>
            ) : (
              ' · scenario neutral'
            )}
          </p>
        </div>
      </div>

      {provider.highlights && (
        <p className="mt-4 text-[11px] leading-relaxed text-[#94a3b8] bg-[#0b0e14] p-2.5 rounded-xl border border-white/[0.08] shadow-inner">
          <span className="font-semibold text-slate-200">SEC / Infra Notes: </span>
          {provider.highlights}
        </p>
      )}

      {provider.capexExcerpts && provider.capexExcerpts.length > 0 && (
        <div className="mt-3 border-t border-white/[0.08] pt-2 text-[10px] text-[#94a3b8]">
          <span className="font-mono uppercase text-[#94a3b8] font-semibold block mb-1">Filings Excerpt:</span>
          <p className="italic text-[#94a3b8] line-clamp-3">"{provider.capexExcerpts[0]}"</p>
        </div>
      )}

      <p className="mt-3 text-[10px] leading-relaxed text-[#94a3b8]">
        Leased infra: {100 - provider.ownedInfra}% · Third-party silicon: {100 - provider.customSilicon}%
      </p>
    </article>
  );
}

export default function CloudRiskCalculator() {
  const [providers, setProviders] = useState(DEFAULT_PROVIDERS);
  const [pipelineMeta, setPipelineMeta] = useState(null);
  const [nvidiaMultiplier, setNvidiaMultiplier] = useState(1);
  const [rentInflationPercent, setRentInflationPercent] = useState(0);

  useEffect(() => {
    async function loadPipelineData() {
      try {
        const res = await fetch('/data/cloud_metrics.json');
        if (res.ok) {
          const data = await res.json();
          if (data && data.providers && data.providers.length > 0) {
            setPipelineMeta({
              lastUpdated: data.lastUpdated,
              baselinePeriod: data.baselinePeriod,
              summary: data.summary,
            });
            // Merge loaded data with client styles
            setProviders((prev) =>
              data.providers.map((p) => {
                const existing = prev.find((item) => item.id === p.id) || {};
                return { ...existing, ...p };
              })
            );
          }
        }
      } catch (err) {
        console.warn('Could not load /data/cloud_metrics.json, using baseline defaults', err);
      }
    }
    loadPipelineData();
  }, []);

  const providerMetrics = useMemo(() => {
    return providers.map((provider) => {
      const nvidiaStrainFactor = nvidiaMultiplier - 1;
      const rentInflationFactor = rentInflationPercent / 100;
      const thirdPartySiliconExposure = 100 - provider.customSilicon;
      const leasedInfraExposure = 100 - provider.ownedInfra;
      const strainDelta = (nvidiaStrainFactor * thirdPartySiliconExposure) / 100;
      const rentDelta = (rentInflationFactor * leasedInfraExposure) / 100;
      const dynamicRisk = provider.baselineRisk + strainDelta + rentDelta;

      return {
        id: provider.id,
        backlogRunway: formatRunwayYears(provider.rpo, provider.revenueRunRate),
        dynamicRisk,
        strainDelta,
        rentDelta,
      };
    });
  }, [providers, nvidiaMultiplier, rentInflationPercent]);

  const highestRiskId = useMemo(() => {
    return providerMetrics.reduce((max, current) =>
      current.dynamicRisk > max.dynamicRisk ? current : max
    ).id;
  }, [providerMetrics]);

  return (
    <section
      className="mt-12 rounded-2xl border border-white/[0.08] bg-[#151922] p-6 sm:p-8 shadow-xl"
      aria-labelledby="cloud-risk-calculator-heading"
    >
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 max-w-full border-b border-white/[0.08] pb-6">
        <div>
          <p className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-400">Scenario lab</p>
          <h2
            id="cloud-risk-calculator-heading"
            className="mt-1 text-2xl font-bold tracking-tight text-[#f1f5f9] sm:text-3xl"
          >
            Big Three Cloud Risk Calculator
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#94a3b8] max-w-3xl">
            Model backlog runway and dynamic risk for GCP, Azure, and AWS using real-time SEC pipeline outputs. Adjust supply
            and rent stressors to see disproportionate impact on providers with lower custom silicon share or higher
            leased infrastructure exposure.
          </p>
        </div>
        {pipelineMeta && (
          <div className="shrink-0 bg-[#0b0e14] border border-white/[0.08] px-4 py-2.5 rounded-xl text-right shadow-inner">
            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 flex items-center justify-end gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              SEC Pipeline Synced
            </span>
            <p className="text-xs font-mono text-[#94a3b8] mt-0.5">
              {new Date(pipelineMeta.lastUpdated).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
        )}
      </header>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <SliderControl
          id="nvidia-supply-strain"
          label="Nvidia supply strain"
          hint="Multiplier on third-party silicon dependency. Values above 1.0× weigh (100 − custom silicon %) more heavily—Azure and AWS move faster than GCP."
          min={1}
          max={2}
          step={0.05}
          value={nvidiaMultiplier}
          displayValue={`${nvidiaMultiplier.toFixed(2)}×`}
          onChange={setNvidiaMultiplier}
        />
        <SliderControl
          id="infra-rent-inflation"
          label="Infrastructure rent inflation"
          hint="Lease cost stress from 0% to 50%. Higher values add risk via (100 − owned infra %)—Azure (55% leased) and AWS (45% leased) are most sensitive."
          min={0}
          max={50}
          step={1}
          value={rentInflationPercent}
          displayValue={`${rentInflationPercent}%`}
          onChange={setRentInflationPercent}
        />
      </div>

      <div className="mt-6 rounded-xl border border-white/[0.08] bg-[#0b0e14] px-4 py-3 font-mono text-[11px] leading-relaxed text-[#94a3b8] shadow-inner sm:text-xs">
        <span className="text-[#f1f5f9] font-bold">Formula · </span>
        Backlog runway = RPO ÷ run-rate · Dynamic risk = baseline + (strain factor × (100 − custom silicon %)) +
        (rent factor × (100 − owned infra %)), where strain factor = multiplier − 1 and rent factor = inflation % ÷
        100; contributions scaled ÷ 100 for readable scores.
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {providers.map((provider) => {
          const metrics = providerMetrics.find((m) => m.id === provider.id);
          return (
            <ProviderCard
              key={provider.id}
              provider={provider}
              metrics={metrics}
              isHighestRisk={provider.id === highestRiskId}
            />
          );
        })}
      </div>
    </section>
  );
}

