import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import AnalystForecast from './AnalystForecast.jsx';
import InfoTooltip from './InfoTooltip.jsx';
import { buildValuation } from '../lib/ttm.js';
import { versusAverage } from '../lib/valuationHistory.js';

const NA = 'n/a';

function sameName(left, right) {
  const normalize = (value) => String(value || '').replace(/\s+/g, ' ').trim().toLowerCase();
  return normalize(left) === normalize(right);
}

function formatCompact(value, currency) {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  let scaled = abs;
  let suffix = '';
  if (abs >= 1e12) {
    scaled = abs / 1e12;
    suffix = 'T';
  } else if (abs >= 1e9) {
    scaled = abs / 1e9;
    suffix = 'B';
  } else if (abs >= 1e6) {
    scaled = abs / 1e6;
    suffix = 'M';
  } else if (abs >= 1e3) {
    scaled = abs / 1e3;
    suffix = 'K';
  }
  const digits = scaled >= 100 ? 1 : 2;
  const num = scaled.toFixed(digits);
  if (currency === 'USD') return `${sign}$${num}${suffix}`;
  if (!currency) return `${sign}${num}${suffix}`;
  return `${sign}${num}${suffix} ${currency}`;
}

export function formatMetric(value, kind, currency) {
  if (value == null || Number.isNaN(value)) return NA;
  if (kind === 'percent') return `${(value * 100).toFixed(1)}%`;
  if (kind === 'perShare') {
    const amount = Math.abs(value).toFixed(2);
    const sign = value < 0 ? '-' : '';
    if (currency === 'USD') return `${sign}$${amount}`;
    return currency ? `${sign}${amount} ${currency}` : `${sign}${amount}`;
  }
  if (kind === 'shares') return formatCompact(value, null);
  return formatCompact(value, currency);
}

function formatMultiple(value) {
  if (value == null || Number.isNaN(value)) return NA;
  return `${value.toFixed(1)}x`;
}

function formatVs(value) {
  if (value == null || Number.isNaN(value)) return NA;
  const pct = value * 100;
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(1)}%`;
}

function formatValuationValue(value, kind) {
  if (kind === 'multiple' && Number.isFinite(value) && value < 0) return 'n/m';
  if (kind === 'percent') return formatMetric(value, 'percent');
  return formatMultiple(value);
}

function versusTone(versus, kind) {
  if (versus == null || !Number.isFinite(versus) || versus === 0) return 'text-[#94a3b8]';
  const cheaper = kind === 'percent' ? versus > 0 : versus < 0;
  return cheaper ? 'text-emerald-400' : 'text-rose-400';
}

function priceStatusLabel(row) {
  if (row.price != null) {
    const traded = row.tradedOn && row.tradedOn !== row.end ? ` ${formatPeriodEnd(row.tradedOn)}` : '';
    return `$${row.price.toFixed(2)}${traded}`;
  }
  if (row.priceStatus === 'plan') return 'outside plan';
  if (row.priceStatus === 'empty') return 'no close';
  return NA;
}

function formatAsOf(iso) {
  if (!iso) return NA;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(iso));
}

function formatPeriodEnd(iso) {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function exactTitle(value, kind) {
  if (value == null || Number.isNaN(value)) return NA;
  if (kind === 'percent') return `${(value * 100).toFixed(4)}%`;
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value);
}

function MetricCell({ value, kind, currency, year }) {
  return (
    <td className="px-3 py-3 text-right align-top font-mono text-sm text-[#f1f5f9]" title={exactTitle(value, kind)}>
      <div>{formatMetric(value, kind, currency)}</div>
      {year ? <div className="text-[10px] text-[#94a3b8]">FY{year}</div> : null}
    </td>
  );
}

function MetricChart({ metric }) {
  const data = metric.chart.map((point) => ({ year: point.year, value: point.value }));
  return (
    <article className="rounded-2xl border border-white/[0.08] bg-[#151922] p-4 shadow-xl">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-[#f1f5f9]">{metric.label}</h3>
        <span className="font-mono text-xs text-indigo-300">
          {formatMetric(metric.latest, metric.kind, metric.currency)}
        </span>
      </div>
      <p className="mb-3 truncate font-mono text-[10px] text-[#94a3b8]" title={metric.source || 'n/a'}>
        {metric.source || 'No annual fact'}
      </p>
      {data.length === 0 ? (
        <div className="flex h-36 items-center justify-center font-mono text-xs text-[#94a3b8]">n/a</div>
      ) : (
        <div className="h-36">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#222734" strokeDasharray="4 4" vertical={false} />
              <XAxis
                dataKey="year"
                tick={{ fill: '#94a3b8', fontSize: 10, fontFamily: 'ui-monospace, monospace' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(value) => formatMetric(value, metric.kind, metric.currency)}
                tick={{ fill: '#94a3b8', fontSize: 10, fontFamily: 'ui-monospace, monospace' }}
                axisLine={false}
                tickLine={false}
                width={72}
              />
              <Tooltip
                contentStyle={{
                  background: '#151922',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 12,
                  fontFamily: 'ui-monospace, monospace',
                  fontSize: 12,
                }}
                labelStyle={{ color: '#94a3b8' }}
                formatter={(value) => [formatMetric(value, metric.kind, metric.currency), metric.label]}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#818cf8"
                strokeWidth={2}
                dot={data.length < 3}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </article>
  );
}

function PriceBlock({ quote, quoteState }) {
  if (quoteState === 'loading' || quoteState === 'idle') {
    return <p className="font-mono text-sm text-[#94a3b8]">Loading price…</p>;
  }
  if (quoteState === 'unavailable' || !quote) {
    return <p className="font-mono text-sm text-[#94a3b8]">price unavailable</p>;
  }
  const up = quote.change != null && quote.change >= 0;
  return (
    <div className="text-left sm:text-right">
      <p className="font-mono text-2xl font-bold text-[#f1f5f9]">${quote.price.toFixed(2)}</p>
      {quote.change == null ? (
        <p className="font-mono text-xs text-[#94a3b8]">change unavailable</p>
      ) : (
        <p className={`font-mono text-sm ${up ? 'text-emerald-400' : 'text-rose-400'}`}>
          {up ? '+' : ''}
          {quote.change.toFixed(2)} ({up ? '+' : ''}
          {(quote.changePercent * 100).toFixed(2)}%)
        </p>
      )}
      <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">
        Previous close {formatAsOf(quote.asOf)}
      </p>
    </div>
  );
}

function HistoryLines({ current, stats, kind, historyState, compareMedian = false }) {
  const pending = historyState === 'loading' || historyState === 'idle';
  const fiveCount = stats?.five?.count ?? 0;
  const tenCount = stats?.ten?.count ?? 0;
  const fiveBase = compareMedian ? stats?.five?.median : stats?.five?.mean;
  const fiveNeeded = 5;
  const tenNeeded = 10;
  const fiveMinimum = compareMedian ? 4 : fiveNeeded;
  const tenMinimum = compareMedian ? 8 : tenNeeded;
  const fiveReady = !pending && fiveCount >= fiveMinimum && Number.isFinite(fiveBase);
  const tenMedian = stats?.ten?.median;
  const tenReady = !pending && tenCount >= tenMinimum && Number.isFinite(tenMedian);
  const versus = fiveReady ? versusAverage(current, fiveBase) : null;
  const fiveLabel = compareMedian ? '5-yr median' : '5-yr avg';
  const versusLabel = compareMedian ? 'vs 5-yr median' : 'vs 5-yr avg';
  const windowParts = (ready, count, needed, value) => {
    if (pending) return { text: '…', note: '' };
    if (!ready) return { text: `${NA} (${count} yrs)`, note: '' };
    return {
      text: formatValuationValue(value, kind),
      note: count < needed ? `${count} of ${needed} yrs` : '',
    };
  };
  const fiveParts = windowParts(fiveReady, fiveCount, fiveNeeded, fiveBase);
  const tenParts = windowParts(tenReady, tenCount, tenNeeded, tenMedian);
  const countLabel = (count) => (pending ? '…' : count > 0 ? `avg of ${count} yrs` : NA);
  return (
    <div className="group/stats relative mt-2" tabIndex={0}>
      <div className="cursor-help space-y-0.5 font-mono text-[10px] leading-relaxed text-[#94a3b8]">
        <div className="flex justify-between gap-3">
          <span>{fiveLabel}</span>
          <span className="text-right">
            {fiveParts.text}
            {fiveParts.note ? <span className="mt-0.5 block text-[#64748b]">{fiveParts.note}</span> : null}
          </span>
        </div>
        <div className="flex justify-between gap-3">
          <span>{versusLabel}</span>
          <span className={pending ? undefined : versusTone(versus, kind)}>{pending ? '…' : formatVs(versus)}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span>10-yr median</span>
          <span className="text-right">
            {tenParts.text}
            {tenParts.note ? <span className="mt-0.5 block text-[#64748b]">{tenParts.note}</span> : null}
          </span>
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-full left-0 z-20 mb-1 hidden w-max rounded-lg border border-white/[0.08] bg-[#151922] px-2.5 py-2 font-mono text-[10px] leading-relaxed text-[#94a3b8] shadow-xl group-hover/stats:block group-focus-within/stats:block">
        <div className="flex justify-between gap-4">
          <span>5-yr mean</span>
          <span>{pending ? '…' : formatValuationValue(stats?.five?.mean, kind)}</span>
        </div>
        <div>{countLabel(fiveCount)}</div>
        <div className="mt-1 flex justify-between gap-4">
          <span>10-yr mean</span>
          <span>{pending ? '…' : formatValuationValue(stats?.ten?.mean, kind)}</span>
        </div>
        <div>{countLabel(tenCount)}</div>
      </div>
    </div>
  );
}

function Fold({ title, children, className = '' }) {
  return (
    <details className={`group/fold rounded-xl border border-white/[0.08] bg-[#0b0e14] ${className}`}>
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-xs font-medium text-[#cbd5e1] [&::-webkit-details-marker]:hidden">
        <span className="text-[10px] text-[#94a3b8] transition-transform group-open/fold:rotate-90" aria-hidden="true">
          ▶
        </span>
        {title}
      </summary>
      <div className="px-3 pb-3">{children}</div>
    </details>
  );
}

const EXCLUDED_LABEL = { pe: 'P/E', pfcf: 'P/FCF', evEbit: 'EV/EBIT' };

function sourceNotes(row) {
  const notes = [];
  if (row.sharesImplied) notes.push('Implied diluted shares');
  if (row.excluded?.length) {
    notes.push(`Excluded ${row.excluded.map((key) => EXCLUDED_LABEL[key] || key).join(', ')}`);
  }
  return notes.join('; ') || '—';
}

function historyCaption(history) {
  if (!history) return 'Year-end prices unavailable.';
  if (history.status === 'mismatch') return history.reason;
  const priced = (history.rows || []).filter((row) => row.price != null);
  const span = priced.length
    ? `${priced.length} of ${history.rows.length} fiscal years have a close (FY${priced[0].year}–FY${priced.at(-1).year}).`
    : 'None of these fiscal years have a close.';
  const from = history.historyFrom ? formatPeriodEnd(history.historyFrom) : null;
  const to = history.historyTo ? formatPeriodEnd(history.historyTo) : null;
  const window = from && to ? `Tiingo daily closes from ${from} through ${to}. ` : '';
  return `${window}${span} Closes are the unadjusted last trade on or before each fiscal year end, scaled by our split factors.`;
}

const TILE_HELP = {
  'Market cap': {
    label: 'What is market cap?',
    text: "The total value of all the company's shares: share price x shares outstanding. It shows how big the company is in the stock market.",
  },
  'P/E': {
    label: 'What is P/E?',
    text: 'Share price divided by earnings per share over the last 12 months. It shows how much investors pay for each $1 of profit. The 5-yr comparison uses the median.',
  },
  'P/FCF': {
    label: 'What is P/FCF?',
    text: 'Share price divided by free cash flow per share over the last 12 months. It shows how much investors pay for each $1 of cash the business generates after its investments. The 5-yr comparison uses the median.',
  },
  'P/S': {
    label: 'What is P/S?',
    text: 'Share price divided by revenue per share over the last 12 months. It shows how much investors pay for each $1 of sales, and is useful when profits are small or negative. The 5-yr comparison uses the 5-yr average.',
  },
  'EV/EBIT': {
    label: 'What is EV/EBIT?',
    text: 'Enterprise value (market cap + debt - cash) divided by operating profit (EBIT) over the last 12 months. It compares the whole company, including its debt, with its operating profit. The 5-yr comparison uses the median.',
  },
  'FCF yield': {
    label: 'What is FCF yield?',
    text: 'Free cash flow over the last 12 months divided by market cap, shown as a percentage. It is the cash return the business generates relative to its market value; higher is generally cheaper. The 5-yr comparison uses the 5-yr average.',
  },
};

const HISTORY_COLUMNS = [
  ['pe', 'P/E', 'multiple'],
  ['pfcf', 'P/FCF', 'multiple'],
  ['ps', 'P/S', 'multiple'],
  ['evEbit', 'EV/EBIT', 'multiple'],
  ['fcfYield', 'FCF yield', 'percent'],
];

function ValuationTabs({ tab, onChange }) {
  const tabs = [
    ['valuation', 'Current valuation'],
    ['analyst', 'Analyst forecast'],
  ];
  function onKeyDown(event) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const next = tab === 'valuation' ? 'analyst' : 'valuation';
    onChange(next);
    document.getElementById(`${next}-tab`)?.focus();
  }
  return (
    <div role="tablist" aria-label="Valuation views" className="flex items-end gap-1 px-2" onKeyDown={onKeyDown}>
      {tabs.map(([id, label]) => {
        const selected = tab === id;
        return (
          <button
            key={id}
            id={`${id}-tab`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`${id}-panel`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(id)}
            className={`relative rounded-t-xl border px-3 py-2 text-sm ${
              selected
                ? 'z-10 -mb-px border-white/[0.08] border-b-[#151922] bg-[#151922] font-semibold text-[#f1f5f9]'
                : 'border-transparent text-[#94a3b8] hover:text-[#f1f5f9]'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

function ValuationPanel({ model, quote, quoteState, history, historyState }) {
  const [tab, setTab] = useState('valuation');
  useEffect(() => {
    setTab('valuation');
  }, [model.ticker]);
  if (quoteState === 'loading') return null;
  const valuation = quoteState === 'ready' ? buildValuation(model, quote) : { status: 'unavailable' };
  const cards = [
    ['Market cap', 'marketCap', valuation.marketCap, 'money'],
    ['P/E', 'pe', valuation.pe, 'multiple'],
    ['P/FCF', 'pfcf', valuation.pfcf, 'multiple'],
    ['P/S', 'ps', valuation.ps, 'multiple'],
    ['EV/EBIT', 'evEbit', valuation.evEbit, 'multiple'],
    ['FCF yield', 'fcfYield', valuation.fcfYield, 'percent'],
  ];
  const showHistory = historyState === 'ready' && history?.status === 'ok';
  return (
    <section>
      <ValuationTabs tab={tab} onChange={setTab} />
      <div
        role="tabpanel"
        id={`${tab}-panel`}
        aria-labelledby={`${tab}-tab`}
        className="rounded-2xl border border-white/[0.08] bg-[#151922] p-5 shadow-xl"
      >
      {tab === 'analyst' ? (
        <AnalystForecast ticker={model.ticker} price={quote?.price} priceAsOf={quote?.asOf} lastTradeDate={history?.lastTradeDate} />
      ) : (
      <>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-[#f1f5f9]">Current valuation</h3>
        <p className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">
          {model.ttmEnd ? `TTM ended ${formatPeriodEnd(model.ttmEnd)}` : 'TTM unavailable'}
        </p>
      </div>
      {valuation.status === 'mismatch' && (
        <p className="mt-3 text-sm text-[#94a3b8]">{valuation.reason}</p>
      )}
      {valuation.status === 'unavailable' && (
        <p className="mt-3 text-sm text-[#94a3b8]">price unavailable</p>
      )}
      {valuation.status === 'ok' && (
        <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map(([label, key, value, kind]) => (
            <div key={label} className="relative rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3 py-3 pr-8">
              <InfoTooltip label={TILE_HELP[label].label} text={TILE_HELP[label].text} />
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">{label}</dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-[#f1f5f9]">
                {kind === 'money' ? formatMetric(value, 'money', 'USD') : formatValuationValue(value, kind)}
              </dd>
              {kind !== 'money' && (
                <HistoryLines
                  current={value}
                  stats={history?.averages?.[key]}
                  kind={kind}
                  historyState={history?.status === 'mismatch' ? 'ready' : historyState}
                  compareMedian={key === 'pe' || key === 'pfcf' || key === 'evEbit'}
                />
              )}
            </div>
          ))}
        </dl>
      )}
      {valuation.status === 'ok' && (
        <div className="mt-5">
          {history?.splitWarning ? (
            <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-950/20 px-3 py-2 text-xs text-amber-200">
              {history.splitWarning}
            </p>
          ) : null}
          {model.shareFlags?.length ? (
            <div className="mt-3 space-y-1">
              {model.shareFlags.map((flag) => (
                <p
                  key={`${flag.year}-${flag.neighborYear}`}
                  className="rounded-xl border border-amber-500/30 bg-amber-950/20 px-3 py-2 text-xs text-amber-200"
                >
                  FY{flag.year} implied diluted shares differ from FY{flag.neighborYear} by{' '}
                  {(flag.change * 100).toFixed(1)}%.
                </p>
              ))}
            </div>
          ) : null}
          {showHistory && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[11px] font-mono uppercase tracking-wider text-[#94a3b8]">
                    <th className="px-2 py-2 font-medium">Fiscal year</th>
                    <th className="px-2 py-2 text-right font-medium">Close</th>
                    {HISTORY_COLUMNS.map(([, label]) => (
                      <th key={label} className="px-2 py-2 text-right font-medium">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {history.rows.map((row) => (
                    <tr key={row.year} className="border-b border-white/[0.06] last:border-0">
                      <th className="px-2 py-2 text-left font-mono text-xs font-medium text-[#f1f5f9]" scope="row">
                        FY{row.year}
                        {row.sharesImplied ? ' implied' : ''}
                        <div className="font-normal text-[10px] text-[#94a3b8]">{formatPeriodEnd(row.end)}</div>
                      </th>
                      <td className="px-2 py-2 text-right font-mono text-xs text-[#f1f5f9]">{priceStatusLabel(row)}</td>
                      {HISTORY_COLUMNS.map(([key, label, kind]) => (
                        <td key={label} className="px-2 py-2 text-right font-mono text-xs text-[#f1f5f9]">
                          {formatValuationValue(row[key], kind)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {showHistory && (
            <Fold title="Data sources" className="mt-3">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[10px] font-mono uppercase tracking-wider text-[#94a3b8]">
                      <th className="py-1.5 pr-3 font-medium">Year</th>
                      <th className="py-1.5 pr-3 text-right font-medium">Total debt</th>
                      <th className="py-1.5 pr-3 font-medium">Debt tags</th>
                      <th className="py-1.5 pr-3 text-right font-medium">Cash</th>
                      <th className="py-1.5 pr-3 font-medium">Cash tag</th>
                      <th className="py-1.5 font-medium">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.rows.map((row) => (
                      <tr key={`tags-${row.year}`} className="border-b border-white/[0.06] last:border-0">
                        <th className="py-1.5 pr-3 text-left font-mono text-[10px] font-medium text-[#f1f5f9]" scope="row">
                          FY{row.year}
                        </th>
                        <td className="py-1.5 pr-3 text-right font-mono text-[10px] text-[#f1f5f9]">
                          {formatMetric(row.debt, 'money', 'USD')}
                        </td>
                        <td className="py-1.5 pr-3 font-mono text-[10px] text-[#94a3b8]">{row.debtTag || NA}</td>
                        <td className="py-1.5 pr-3 text-right font-mono text-[10px] text-[#f1f5f9]">
                          {formatMetric(row.cash, 'money', 'USD')}
                        </td>
                        <td className="py-1.5 pr-3 font-mono text-[10px] text-[#94a3b8]">{row.cashTag || NA}</td>
                        <td className="py-1.5 font-mono text-[10px] text-[#94a3b8]">{sourceNotes(row)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Fold>
          )}
        </div>
      )}
      </>
      )}
      </div>
    </section>
  );
}

export default function CompanyFundamentals({
  model,
  quote = null,
  quoteState = 'idle',
  history = null,
  historyState = 'idle',
}) {
  const ttmEnded = formatPeriodEnd(model.ttmEnd);
  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-white/[0.08] bg-[#151922] p-6 shadow-xl">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">Annual company facts</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#f1f5f9] sm:text-3xl">{model.name || model.entityName}</h2>
            <p className="mt-1 font-mono text-sm text-[#94a3b8]">
              {model.ticker}
              {model.cik ? ` · CIK ${model.cik}` : ''}
              {model.entityName && !sameName(model.entityName, model.name) ? ` · ${model.entityName}` : ''}
            </p>
          </div>
          <PriceBlock quote={quote} quoteState={quoteState} />
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">Fiscal year end</dt>
              <dd className="font-mono text-[#f1f5f9]">{model.fiscalYearEnd || NA}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">Latest FY</dt>
              <dd className="font-mono text-[#f1f5f9]">{model.latestFiscalYear ? `FY${model.latestFiscalYear}` : NA}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">Annual form</dt>
              <dd className="font-mono text-[#f1f5f9]">{model.annualForm || NA}</dd>
            </div>
          </dl>
        </div>
        <Fold title="How these numbers are calculated" className="mt-4">
          <div className="space-y-2 text-xs leading-relaxed text-[#94a3b8]">
            <p>
              Figures are annual {model.annualForm || '10-K / 20-F / 40-F'} facts
              {model.currency ? ` in ${model.currency}` : ''}. TTM adds the latest four fiscal quarters
              {ttmEnded ? ` ending ${ttmEnded}` : ''}. Q4 is the annual total minus Q1–Q3. Cash flow uses year-to-date
              facts from one tag: latest YTD plus the last fiscal year minus the prior year’s matching YTD, or the
              fiscal year itself when the latest filing is a 10-K. Balance-sheet rows use the balance on that
              period-end date. A missing or mismatched piece stays n/a. EPS and shares outstanding from before a split
              are scaled when that fact was filed before the split. A later filing that already restated the year is
              left as reported.
            </p>
            <p>
              {historyState === 'loading' || historyState === 'idle'
                ? 'Loading the last close on or before each fiscal year end.'
                : historyCaption(history)}
            </p>
            <p>
              Each year uses that fiscal year end, not December 31. Market cap is split-adjusted diluted shares, or
              implied net income divided by diluted EPS when that tag is missing and EPS is at least $1, times the
              scaled close. P/E, P/FCF, and EV/EBIT averages skip negative years. FCF yield and P/S average every
              available year. P/E, P/FCF, and EV/EBIT are compared with the 5-year median. P/S and FCF yield use the
              mean.
            </p>
          </div>
        </Fold>
        {model.splitWarning ? (
          <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-950/20 px-3 py-2 text-xs text-amber-200">
            {model.splitWarning}
          </p>
        ) : null}
      </header>

      <ValuationPanel
        model={model}
        quote={quote}
        quoteState={quoteState}
        history={history}
        historyState={historyState}
      />

      <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#151922] shadow-xl">
        <table className="w-full min-w-[880px] border-collapse text-left">
          <thead>
            <tr className="border-b border-white/[0.08] text-[11px] font-mono uppercase tracking-wider text-[#94a3b8]">
              <th className="px-4 py-3 font-medium">Metric</th>
              <th className="px-3 py-3 text-right font-medium">
                TTM
                {ttmEnded ? <div className="mt-1 font-normal normal-case tracking-normal">ended {ttmEnded}</div> : null}
              </th>
              <th className="px-3 py-3 text-right font-medium">Latest</th>
              <th className="px-3 py-3 text-right font-medium">1-yr avg</th>
              <th className="px-3 py-3 text-right font-medium">5-yr avg</th>
              <th className="px-3 py-3 text-right font-medium">10-yr avg</th>
              <th className="px-3 py-3 text-right font-medium">5-yr CAGR</th>
              <th className="px-3 py-3 text-right font-medium">10-yr CAGR</th>
            </tr>
          </thead>
          <tbody>
            {model.metrics.map((item) => (
              <tr key={item.id} className="border-b border-white/[0.06] last:border-0 hover:bg-[#1a1f2b]/70">
                <th className="px-4 py-3 text-left text-sm font-medium text-[#f1f5f9]" scope="row">
                  {item.label}
                </th>
                <MetricCell value={item.ttm} kind={item.kind} currency={item.currency} />
                <MetricCell value={item.latest} kind={item.kind} currency={item.currency} year={item.latestYear} />
                <MetricCell value={item.avg1} kind={item.kind} currency={item.currency} />
                <MetricCell value={item.avg5} kind={item.kind} currency={item.currency} />
                <MetricCell value={item.avg10} kind={item.kind} currency={item.currency} />
                <MetricCell value={item.cagr5} kind="percent" />
                <MetricCell value={item.cagr10} kind="percent" />
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {model.metrics.map((item) => (
          <MetricChart key={item.id} metric={item} />
        ))}
      </div>
    </div>
  );
}
