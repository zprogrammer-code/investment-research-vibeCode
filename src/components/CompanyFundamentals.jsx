import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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
  if (kind === 'percent') return formatMetric(value, 'percent');
  return formatMultiple(value);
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

function HistoryLines({ current, stats, kind, historyState }) {
  const pending = historyState === 'loading' || historyState === 'idle';
  const show = (value) => (pending ? '…' : formatValuationValue(value, kind));
  return (
    <div className="mt-2 space-y-0.5 font-mono text-[10px] leading-relaxed text-[#94a3b8]">
      <div className="flex justify-between gap-3">
        <span>5-yr avg</span>
        <span>{show(stats?.avg5)}</span>
      </div>
      <div className="flex justify-between gap-3">
        <span>10-yr avg</span>
        <span>{show(stats?.avg10)}</span>
      </div>
      <div className="flex justify-between gap-3">
        <span>vs 5-yr avg</span>
        <span>{pending ? '…' : formatVs(versusAverage(current, stats?.avg5))}</span>
      </div>
    </div>
  );
}

function historyCaption(history) {
  if (!history) return 'Year-end prices unavailable.';
  if (history.status === 'mismatch') return history.reason;
  const priced = (history.rows || []).filter((row) => row.price != null);
  const span = priced.length
    ? `${priced.length} of ${history.rows.length} fiscal years have a close (FY${priced[0].year}–FY${priced.at(-1).year}).`
    : 'None of these fiscal years have a close.';
  if (history.historyLimited && history.historyFrom) {
    return `Polygon daily history on this plan starts ${formatPeriodEnd(history.historyFrom)}. ${span} Earlier fiscal year ends are outside the plan.`;
  }
  if (history.historyLimited) {
    return `This Polygon plan did not return daily prices for these fiscal year ends. ${span}`;
  }
  if (history.historyFrom) {
    return `Split-adjusted daily closes are available back through ${formatPeriodEnd(history.historyFrom)}. ${span}`;
  }
  return span;
}

const HISTORY_COLUMNS = [
  ['pe', 'P/E', 'multiple'],
  ['pfcf', 'P/FCF', 'multiple'],
  ['ps', 'P/S', 'multiple'],
  ['evEbit', 'EV/EBIT', 'multiple'],
  ['fcfYield', 'FCF yield', 'percent'],
];

function ValuationPanel({ model, quote, quoteState, history, historyState }) {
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
    <section className="rounded-2xl border border-white/[0.08] bg-[#151922] p-5 shadow-xl">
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
            <div key={label} className="rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3 py-3">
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
                />
              )}
            </div>
          ))}
        </dl>
      )}
      {valuation.status === 'ok' && (
        <div className="mt-5">
          <p className="text-xs leading-relaxed text-[#94a3b8]">
            {historyState === 'loading'
              ? 'Loading the last close on or before each fiscal year end.'
              : historyCaption(history)}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#94a3b8]">
            Each year uses that fiscal year end, not December 31. Market cap is the split-adjusted diluted
            weighted-average share count from the 10-K times the split-adjusted close. EV/EBIT needs both debt and
            cash. 5- and 10-year averages need every year in the window.
          </p>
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
        </div>
      )}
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
        <p className="mt-4 text-xs leading-relaxed text-[#94a3b8]">
          Figures are annual {model.annualForm || '10-K / 20-F / 40-F'} facts
          {model.currency ? ` in ${model.currency}` : ''}. TTM adds the latest four fiscal quarters
          {ttmEnded ? ` ending ${ttmEnded}` : ''}. Q4 is the annual total minus Q1–Q3. Cash flow uses year-to-date
          facts from one tag: latest YTD plus the last fiscal year minus the prior year’s matching YTD, or the fiscal
          year itself when the latest filing is a 10-K. Balance-sheet rows use the balance on that period-end date. A
          missing or mismatched piece stays n/a. EPS and shares outstanding from before a split are scaled when that
          fact was filed before the split. A later filing that already restated the year is left as reported.
        </p>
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
