import { useEffect, useState } from 'react';
import InfoTooltip from './InfoTooltip.jsx';
import { bucketWord, ratingBucket, sameAsBucket } from '../lib/ratingBuckets.js';

const sessionCache = new Map();
const inflight = new Map();

function loadAnalyst(ticker) {
  if (sessionCache.has(ticker)) return Promise.resolve(sessionCache.get(ticker));
  if (inflight.has(ticker)) return inflight.get(ticker);
  const request = fetch(`/api/analyst?ticker=${encodeURIComponent(ticker)}`)
    .then(async (response) => {
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.ratings) throw new Error(body?.error || 'Analyst request failed.');
      sessionCache.set(ticker, body);
      return body;
    })
    .finally(() => inflight.delete(ticker));
  inflight.set(ticker, request);
  return request;
}

const SOURCE_LABEL = {
  finnhub: 'Finnhub',
  fmp: 'Financial Modeling Prep',
};

function formatMonth(iso) {
  const match = /^(\d{4})-(\d{2})/.exec(iso || '');
  if (!match) return '';
  return new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1)),
  );
}

function formatDollars(value) {
  if (!Number.isFinite(value)) return '';
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatUpside(target, current) {
  if (!Number.isFinite(target) || !Number.isFinite(current) || current <= 0) return '-';
  const pct = (target / current - 1) * 100;
  const sign = pct > 0 ? '+' : '';
  const digits = Math.abs(pct) >= 10 ? 0 : 2;
  return `${sign}${pct.toFixed(digits)}%`;
}

function consensusLabel(ratings) {
  const strongBuy = ratings.strongBuy || 0;
  const buy = ratings.buy || 0;
  const hold = ratings.hold || 0;
  const sell = ratings.sell || 0;
  const strongSell = ratings.strongSell || 0;
  const total = strongBuy + buy + hold + sell + strongSell;
  if (!total) return '';
  const score = (strongBuy + 2 * buy + 3 * hold + 4 * sell + 5 * strongSell) / total;
  if (score <= 1.5) return 'Strong buy';
  if (score <= 2.5) return 'Buy';
  if (score <= 3.5) return 'Hold';
  if (score <= 4.5) return 'Sell';
  return 'Strong sell';
}

function statusCopy(status, needs) {
  if (status === 'not_configured') return `Add ${needs} to .env to show analyst data.`;
  if (status === 'plan_restricted') return 'Not available on the current data plan for this ticker.';
  if (status === 'rate_limited') return 'Analyst data limit reached for now. Try again later.';
  if (status === 'empty') return 'No analyst coverage found for this ticker.';
  if (status === 'error') return 'Couldn\u2019t load analyst data.';
  return '';
}

function SectionNote({ status, needs, onRetry }) {
  const message = statusCopy(status, needs);
  if (!message) return null;
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3 py-3">
      <p className="text-sm text-[#94a3b8]">{message}</p>
      {status === 'error' ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 rounded-lg border border-white/[0.08] px-2.5 py-1 font-mono text-[11px] text-[#f1f5f9]"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}

function RatingsDonut({ ratings }) {
  const buy = (ratings.strongBuy || 0) + (ratings.buy || 0);
  const hold = ratings.hold || 0;
  const sell = (ratings.sell || 0) + (ratings.strongSell || 0);
  const total = buy + hold + sell;
  const slices = [
    { key: 'Buy', count: buy, color: '#34d399' },
    { key: 'Hold', count: hold, color: '#fbbf24' },
    { key: 'Sell', count: sell, color: '#fb7185' },
  ].filter((slice) => slice.count > 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let preceding = 0;
  const asOf = formatMonth(ratings.asOf);
  const source = SOURCE_LABEL[ratings.source] || ratings.source;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 120 120" className="h-36 w-36 -rotate-90" aria-hidden="true">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="#1e2430" strokeWidth="14" />
          {slices.map((slice) => {
            const length = (slice.count / total) * circumference;
            const dashoffset = -preceding;
            preceding += length;
            return (
              <circle
                key={slice.key}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth="14"
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={dashoffset}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-lg font-semibold text-[#f1f5f9]">{total}</span>
          <span className="px-6 text-[11px] text-[#94a3b8]">{consensusLabel(ratings)}</span>
        </div>
      </div>
      <div className="min-w-[180px] flex-1">
        <ul className="space-y-1.5">
          {[
            ['Buy', buy, 'bg-emerald-400'],
            ['Hold', hold, 'bg-amber-300'],
            ['Sell', sell, 'bg-rose-400'],
          ].map(([name, count, color]) => (
            <li key={name} className="flex items-center justify-between gap-3 font-mono text-xs text-[#cbd5e1]">
              <span className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${color}`} />
                {name}
              </span>
              <span>
                {count} · {total ? `${((count / total) * 100).toFixed(1)}%` : '0%'}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">
          {asOf ? `as of ${asOf}` : 'as of date unavailable'}
          {source ? ` · Source: ${source}` : ''}
        </p>
      </div>
    </div>
  );
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatCalendarDate(value) {
  if (value == null || value === '') return '';
  let text = String(value).trim();
  if (/^\d{10,13}$/.test(text)) {
    const ms = text.length === 13 ? Number(text) : Number(text) * 1000;
    const parsed = new Date(ms);
    if (Number.isNaN(parsed.getTime())) return '';
    text = parsed.toISOString();
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (!match) return '';
  const month = MONTHS[Number(match[2]) - 1];
  const day = Number(match[3]);
  if (!month || !day) return '';
  return `${month} ${day}, ${match[1]}`;
}

function formatMonthDayYear(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
  if (!match) return '';
  return `${match[2]}/${match[3]}/${match[1]}`;
}

function TargetChart({ targets, price, priceAsOf, priceDateFallback }) {
  const rows = [
    ['Highest', targets.high],
    ['Average', targets.average],
    ['Lowest', targets.low],
  ].filter(([, value]) => Number.isFinite(value) && value > 0);
  const current = Number.isFinite(price) && price > 0 ? price : null;
  const largest = Math.max(...rows.map(([, value]) => value), current || 0);
  const scale = largest > 0 ? largest * 1.1 : 1;
  const closeDate = formatCalendarDate(priceAsOf) || formatCalendarDate(priceDateFallback);
  return (
    <div>
      <div className="relative space-y-3 pt-6">
        {current != null ? (
          <div
            className="pointer-events-none absolute bottom-0 top-6 z-10 border-l border-dashed border-amber-200/80"
            style={{ left: `calc(5.5rem + 0.75rem + (100% - 5.5rem - 8.75rem - 1.5rem) * ${current / scale})` }}
          >
            <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] text-amber-200">
              Current {formatDollars(current)}
            </span>
          </div>
        ) : null}
        {rows.map(([label, value]) => {
          const upside = formatUpside(value, current);
          const positive = upside.startsWith('+');
          const negative = upside.startsWith('-');
          return (
            <div key={label} className="grid grid-cols-[5.5rem_minmax(0,1fr)_8.75rem] items-center gap-3">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">{label}</span>
              <div className="h-3 rounded-full bg-[#0b0e14]">
                <div className="h-3 rounded-full bg-indigo-400" style={{ width: `${(value / scale) * 100}%` }} />
              </div>
              <span className="text-right font-mono text-xs text-[#f1f5f9]">
                {formatDollars(value)}{' '}
                <span className={positive ? 'text-emerald-400' : negative ? 'text-rose-400' : 'text-[#94a3b8]'}>{upside}</span>
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">
        {current != null ? `vs previous close ${formatDollars(current)}${closeDate ? ` on ${closeDate}` : ''}` : 'vs current price'}
        {Number.isFinite(targets.median) ? ` · Median target ${formatDollars(targets.median)}` : ''}
      </p>
    </div>
  );
}

const PILL_TONE = {
  buy: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  hold: 'border-amber-400/40 bg-amber-400/10 text-amber-200',
  sell: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  unknown: 'border-white/[0.12] bg-white/[0.04] text-[#94a3b8]',
};

const SUMMARY_TONE = {
  buy: 'text-emerald-300',
  hold: 'text-amber-200',
  sell: 'text-rose-300',
  unknown: 'text-[#94a3b8]',
};

function hasActionTarget(row) {
  const value = row?.target ?? row?.priceTarget;
  return Number.isFinite(value) && value > 0;
}

const ACTION_COLUMNS = [
  { id: 'firm', header: 'Firm' },
  { id: 'rating', header: 'Rating' },
  { id: 'action', header: 'Action' },
  { id: 'target', header: 'Target', optional: true },
  { id: 'upside', header: 'Upside', optional: true },
  { id: 'date', header: 'Date' },
];

function actionTone(action) {
  if (action === 'Upgraded') return 'text-emerald-300';
  if (action === 'Downgraded') return 'text-rose-300';
  return 'text-[#cbd5e1]';
}

function ratingTip(grade, bucket) {
  const word = bucketWord(bucket);
  const original = String(grade || '').trim();
  if (bucket === 'unknown') return `Firm's rating: ${original || 'Unknown'} (not mapped to Buy/Hold/Sell).`;
  if (!original || sameAsBucket(original, bucket)) return `Firm's rating: ${word}.`;
  return `Firm's rating: ${original}, shown as ${word}.`;
}

function actionDisplay(row) {
  const previous = String(row.previousGrade || '').trim();
  const next = String(row.newGrade || '').trim();
  const previousBucket = ratingBucket(previous);
  const nextBucket = ratingBucket(next);
  const action = row.action || '';
  if (!previous || previousBucket === 'unknown' || nextBucket === 'unknown') return { text: action, tip: '' };
  const directed = action === 'Upgraded' || action === 'Downgraded';
  if (previousBucket === nextBucket && directed && previous !== next) return { text: `${previous} → ${next}`, tip: '' };
  if (previousBucket !== nextBucket) {
    return { text: `${bucketWord(previousBucket)} → ${bucketWord(nextBucket)}`, tip: `${previous} → ${next}` };
  }
  return { text: action, tip: '' };
}

function RatingPill({ grade }) {
  const bucket = ratingBucket(grade);
  const word = bucketWord(bucket);
  const original = String(grade || '').trim();
  const tip = ratingTip(original, bucket);
  const showOriginal = original && !sameAsBucket(original, bucket);
  return (
    <span className="inline-flex max-w-full flex-col items-start gap-0.5">
      <InfoTooltip label={tip} text={tip}>
        <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${PILL_TONE[bucket]}`}>{word}</span>
      </InfoTooltip>
      {showOriginal ? <span className="max-w-full break-words text-[10px] leading-tight text-[#94a3b8]">{original}</span> : null}
    </span>
  );
}

function ActionCell({ row }) {
  const display = actionDisplay(row);
  if (!display.text) return <span className="text-[#94a3b8]">—</span>;
  const content = <span className={`font-mono text-[11px] ${actionTone(row.action)}`}>{display.text}</span>;
  if (!display.tip) return content;
  return (
    <InfoTooltip label={display.tip} text={display.tip}>
      {content}
    </InfoTooltip>
  );
}

function summaryLine(rows) {
  const counts = { buy: 0, hold: 0, sell: 0, unknown: 0 };
  for (const row of rows) counts[ratingBucket(row.newGrade)] += 1;
  return counts;
}

function ActionsList({ rows }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? rows : rows.slice(0, 8);
  const showToggle = rows.length > 8;
  const counts = summaryLine(rows);
  const showTargets = rows.some(hasActionTarget);
  const columns = ACTION_COLUMNS.filter((column) => !column.optional || showTargets);
  return (
    <div>
      <p className="mb-2 font-mono text-[11px] text-[#94a3b8]">
        Last {rows.length} actions:{' '}
        <span className={SUMMARY_TONE.buy}>{counts.buy} Buy</span>
        {' · '}
        <span className={SUMMARY_TONE.hold}>{counts.hold} Hold</span>
        {' · '}
        <span className={SUMMARY_TONE.sell}>{counts.sell} Sell</span>
        {counts.unknown ? (
          <>
            {' · '}
            <span className={SUMMARY_TONE.unknown}>{counts.unknown} Unknown</span>
          </>
        ) : null}
      </p>
      <div className="hidden border-b border-white/[0.08] py-2 font-mono text-[10px] uppercase tracking-wider text-[#94a3b8] sm:grid sm:grid-cols-[minmax(0,1.5fr)_7.5rem_minmax(0,1.1fr)_5.75rem] sm:gap-3">
        {columns.map((column) => (
          <div key={column.id} className={column.id === 'date' ? 'text-right' : undefined}>
            {column.header}
          </div>
        ))}
      </div>
      <div>
        {visible.map((row) => (
          <div
            key={`${row.date}-${row.firm}-${row.newGrade}-${row.action}`}
            className="grid grid-cols-2 items-center gap-x-3 gap-y-1 border-b border-white/[0.06] py-2 last:border-0 sm:grid-cols-[minmax(0,1.5fr)_7.5rem_minmax(0,1.1fr)_5.75rem] sm:gap-3"
          >
            <div className="min-w-0 break-words text-sm font-semibold text-[#f1f5f9]">{row.firm || '—'}</div>
            <div className="justify-self-end sm:justify-self-start">
              <RatingPill grade={row.newGrade} />
            </div>
            <div className="min-w-0 break-words">
              <ActionCell row={row} />
            </div>
            {showTargets ? <div className="font-mono text-xs text-[#f1f5f9]">{formatDollars(row.target ?? row.priceTarget)}</div> : null}
            {showTargets ? <div className="font-mono text-xs text-[#cbd5e1]">—</div> : null}
            <div className="text-right font-mono text-xs text-[#94a3b8]">{formatMonthDayYear(row.date) || '—'}</div>
          </div>
        ))}
      </div>
      {showToggle ? (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
          className="mt-2 rounded-lg border border-white/[0.08] px-2.5 py-1 font-mono text-[11px] text-[#f1f5f9]"
        >
          {expanded ? 'Show less' : 'Show more'}
        </button>
      ) : null}
      <p className="mt-2 text-[11px] text-[#94a3b8]">Analyst names and per-analyst price targets are not available on the current data plan.</p>
    </div>
  );
}

export default function AnalystForecast({ ticker, price, priceAsOf, lastTradeDate }) {
  const [payload, setPayload] = useState(() => sessionCache.get(ticker) || null);
  const [loading, setLoading] = useState(!sessionCache.has(ticker));
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (attempt === 0 && sessionCache.has(ticker)) {
      setPayload(sessionCache.get(ticker));
      setLoading(false);
      setFailed(false);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    loadAnalyst(ticker)
      .then((body) => {
        if (cancelled) return;
        sessionCache.set(ticker, body);
        setPayload(body);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setFailed(true);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ticker, attempt]);

  function retry() {
    sessionCache.delete(ticker);
    setAttempt((current) => current + 1);
  }

  if (loading) return <p className="font-mono text-sm text-[#94a3b8]">Loading analyst data...</p>;
  if (failed || !payload) {
    return (
      <SectionNote status="error" needs="FINNHUB_API_KEY or FMP_API_KEY" onRetry={retry} />
    );
  }

  return (
    <div className="space-y-6">
      <section>
        <h4 className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">Ratings</h4>
        <div className="mt-3">
          {payload.ratings?.status === 'ok' ? (
            <RatingsDonut ratings={payload.ratings} />
          ) : (
            <SectionNote status={payload.ratings?.status} needs="FINNHUB_API_KEY or FMP_API_KEY" onRetry={retry} />
          )}
        </div>
      </section>
      <section>
        <h4 className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">12-month price target</h4>
        <div className="mt-3">
          {payload.priceTargets?.status === 'ok' ? (
            <TargetChart targets={payload.priceTargets} price={price} priceAsOf={priceAsOf} priceDateFallback={lastTradeDate} />
          ) : (
            <SectionNote status={payload.priceTargets?.status} needs="FMP_API_KEY" onRetry={retry} />
          )}
        </div>
      </section>
      <section>
        <h4 className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">Recent analyst actions</h4>
        <div className="mt-3">
          {payload.actions?.status === 'ok' ? (
            <ActionsList key={ticker} rows={payload.actions.rows || []} />
          ) : (
            <SectionNote status={payload.actions?.status} needs="FMP_API_KEY" onRetry={retry} />
          )}
        </div>
      </section>
    </div>
  );
}
