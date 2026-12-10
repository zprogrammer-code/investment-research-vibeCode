import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Calendar, ExternalLink } from 'lucide-react';
import Navbar from '../components/Navbar.jsx';
import TickerSearch from '../components/TickerSearch.jsx';
import {
  EVENT_FILTERS,
  formatEps,
  formatMoney,
  formatYoy,
  itemLabel,
  visibleItemCodes,
} from '../lib/filingSummary.js';
import {
  fetchCachedSummaries,
  fetchCompanyTickers,
  fetchFilings,
  fetchGeminiConfig,
  summarizeFiling,
} from '../lib/secClient.js';

const QUICK_PICKS = ['MSFT', 'GOOGL', 'MU'];
const SECTIONS = [
  { id: '10-K', title: '10-K' },
  { id: '10-Q', title: '10-Q' },
  { id: '8-K', title: '8-K' },
];
const RESULT_FIELDS = [
  ['revenue', 'Revenue'],
  ['operatingIncome', 'Operating income'],
  ['netIncome', 'Net income'],
  ['dilutedEps', 'Diluted EPS'],
  ['operatingCashFlow', 'Operating cash flow'],
  ['capex', 'Capex'],
  ['freeCashFlow', 'Free cash flow'],
];
const QUARTER_FIELDS = RESULT_FIELDS.slice(0, 4);

function formatDate(iso) {
  if (!iso) return 'n/a';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  const date = match ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))) : new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const options = { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' };
  if (!match) {
    options.hour = 'numeric';
    options.minute = '2-digit';
    delete options.timeZone;
  }
  return new Intl.DateTimeFormat('en-US', options).format(date);
}

function sectionId(form) {
  if (form.startsWith('10-K')) return '10-K';
  if (form.startsWith('10-Q')) return '10-Q';
  return '8-K';
}

function hasMoney(item) {
  return item && Number.isFinite(item.value);
}

function MoneyCard({ label, item, eps = false }) {
  if (!hasMoney(item)) return null;
  const amount = eps ? formatEps(item.value) : formatMoney(item.value, item.currency || 'USD');
  if (!amount) return null;
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3 py-2">
      <dt className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">{label}</dt>
      <dd className="mt-1 font-mono text-sm text-[#f1f5f9]">{amount}</dd>
      {item.period ? <dd className="font-mono text-[10px] text-[#94a3b8]">{item.period}</dd> : null}
      {Number.isFinite(item.yoyChangePercent) ? (
        <dd className="font-mono text-[10px] text-[#94a3b8]">{formatYoy(item.yoyChangePercent)}</dd>
      ) : null}
      {item.source === 'calculated' ? <dd className="font-mono text-[10px] text-indigo-300">calculated</dd> : null}
    </div>
  );
}

function ResultGrid({ title, fields, data }) {
  const cards = fields.filter(([key]) => hasMoney(data?.[key]));
  if (!cards.length) return null;
  return (
    <section>
      {title ? <h4 className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">{title}</h4> : null}
      <dl className={`grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 ${title ? 'mt-2' : ''}`}>
        {cards.map(([key, label]) => (
          <MoneyCard key={key} label={label} item={data[key]} eps={key === 'dilutedEps'} />
        ))}
      </dl>
    </section>
  );
}

function TextSection({ title, text }) {
  if (!text) return null;
  return (
    <section>
      <h4 className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">{title}</h4>
      <p className="mt-1 text-sm leading-relaxed text-[#cbd5e1]">{text}</p>
    </section>
  );
}

function mergedSegments(segments) {
  const rows = [];
  for (const segment of segments || []) {
    if (!segment?.name || (!hasMoney(segment.revenue) && !hasMoney(segment.operatingIncome))) continue;
    const existing = rows.find((row) => row.name === segment.name);
    if (!existing) {
      rows.push({ ...segment });
      continue;
    }
    if (!hasMoney(existing.revenue) && hasMoney(segment.revenue)) existing.revenue = segment.revenue;
    if (!hasMoney(existing.operatingIncome) && hasMoney(segment.operatingIncome)) existing.operatingIncome = segment.operatingIncome;
  }
  return rows;
}

function Segments({ segments }) {
  const rows = mergedSegments(segments);
  if (!rows.length) return null;
  return (
    <section>
      <h4 className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">Segments</h4>
      <div className="mt-2 space-y-2">
        {rows.map((segment) => (
          <div key={segment.name} className="rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3 py-2">
            <div className="text-sm font-medium text-[#f1f5f9]">{segment.name}</div>
            <dl className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <MoneyCard label="Revenue" item={segment.revenue} />
              <MoneyCard label="Operating income" item={segment.operatingIncome} />
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}

function KeyTerms({ terms }) {
  if (!terms) return null;
  const blocks = [];
  if (terms.debt) {
    blocks.push({
      title: 'Debt',
      lines: [
        hasMoney(terms.debt.amount) ? ['Amount', formatMoney(terms.debt.amount.value, terms.debt.amount.currency || 'USD')] : null,
        terms.debt.interestRate ? ['Interest rate', terms.debt.interestRate] : null,
        terms.debt.maturity ? ['Maturity', terms.debt.maturity] : null,
        terms.debt.useOfProceeds ? ['Use of proceeds', terms.debt.useOfProceeds] : null,
      ].filter(Boolean),
    });
  }
  if (terms.leadership) {
    blocks.push({
      title: 'Leadership',
      lines: [
        terms.leadership.who ? ['Who', terms.leadership.who] : null,
        terms.leadership.role ? ['Role', terms.leadership.role] : null,
        terms.leadership.effectiveDate ? ['Effective', terms.leadership.effectiveDate] : null,
      ].filter(Boolean),
    });
  }
  if (terms.agreement) {
    blocks.push({
      title: 'Agreement',
      lines: [
        terms.agreement.parties ? ['Parties', terms.agreement.parties] : null,
        hasMoney(terms.agreement.value)
          ? ['Value', formatMoney(terms.agreement.value.value, terms.agreement.value.currency || 'USD')]
          : null,
        terms.agreement.term ? ['Term', terms.agreement.term] : null,
      ].filter(Boolean),
    });
  }
  if (terms.vote) {
    blocks.push({
      title: 'Vote',
      lines: [
        terms.vote.proposals ? ['Proposals', terms.vote.proposals] : null,
        terms.vote.results ? ['Results', terms.vote.results] : null,
      ].filter(Boolean),
    });
  }
  const visible = blocks.filter((block) => block.lines.length);
  if (!visible.length) return null;
  return (
    <section className="space-y-2">
      <h4 className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">Key terms</h4>
      {visible.map((block) => (
        <div key={block.title} className="rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3 py-2">
          <div className="font-mono text-[10px] uppercase tracking-wider text-indigo-300">{block.title}</div>
          <dl className="mt-1 space-y-1">
            {block.lines.map(([label, value]) => (
              <div key={label} className="text-sm text-[#cbd5e1]">
                <dt className="inline font-mono text-[10px] uppercase text-[#94a3b8]">{label} </dt>
                <dd className="inline">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </section>
  );
}

function SummaryBody({ summary }) {
  return (
    <div className="space-y-4">
      <h3 className="text-base font-semibold text-[#f1f5f9]">{summary.headline}</h3>
      {summary.eventType ? (
        <p className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">{summary.eventType}</p>
      ) : null}
      {summary.whatHappened?.length ? (
        <section>
          <h4 className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">What happened</h4>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed text-[#cbd5e1]">
            {summary.whatHappened.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ) : null}
      <TextSection title="Business" text={summary.business} />
      <ResultGrid
        title={summary.form === '10-K' ? 'Full year' : 'Quarter'}
        fields={summary.form === '10-K' ? RESULT_FIELDS : QUARTER_FIELDS}
        data={summary.form === '10-K' ? summary.results : summary.quarterResults}
      />
      <Segments segments={summary.segments} />
      <ResultGrid title="Capital returns" fields={[['buybacks', 'Buybacks'], ['dividends', 'Dividends']]} data={summary.capitalReturns} />
      <ResultGrid title="Year to date" fields={[['operatingCashFlow', 'Operating cash flow'], ['capex', 'Capex'], ['freeCashFlow', 'Free cash flow']]} data={summary.ytd} />
      <KeyTerms terms={summary.keyTerms} />
      <TextSection title="Why it matters" text={summary.whyItMatters} />
      <TextSection title="Outlook" text={summary.outlook} />
      {summary.topRisks?.length ? (
        <section>
          <h4 className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">Top risks</h4>
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-[#cbd5e1]">
            {summary.topRisks.map((risk) => (
              <li key={risk}>{risk}</li>
            ))}
          </ol>
        </section>
      ) : null}
      <TextSection title="Risks" text={summary.riskUpdate} />
      <TextSection title="What changed" text={summary.changesVsLastYear} />
      {summary.earningsRelease ? <p className="text-sm text-amber-200">{summary.earningsRelease}</p> : null}
    </div>
  );
}

function SummaryBlock({ payload, pending, expanded, onToggle, onRegenerate }) {
  return (
    <div className="space-y-3 border-t border-white/[0.08] pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#94a3b8]">
          AI summary - verify against the filing{' '}
          <a href={payload.filingUrl} target="_blank" rel="noreferrer" className="text-indigo-300 underline decoration-indigo-500/40 underline-offset-2">
            sec.gov
          </a>
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={onToggle} className="rounded-lg border border-white/[0.08] px-2.5 py-1 font-mono text-[11px] text-[#f1f5f9]">
            {expanded ? 'Collapse' : 'Expand'}
          </button>
          <button
            type="button"
            onClick={onRegenerate}
            disabled={pending}
            className="rounded-lg border border-white/[0.08] px-2.5 py-1 font-mono text-[11px] text-[#f1f5f9] disabled:opacity-50"
          >
            {pending ? 'Summarizing…' : 'Regenerate'}
          </button>
        </div>
      </div>
      <p className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">
        {payload.model} · {formatDate(payload.generatedAt)}
        {payload.exhibitIncluded ? ' · Exhibit 99.1 included' : ''}
        {payload.truncated ? ' · filing text truncated' : ''}
      </p>
      {expanded ? <SummaryBody summary={payload.summary} /> : <h3 className="text-base font-semibold text-[#f1f5f9]">{payload.summary.headline}</h3>}
    </div>
  );
}

function FilingSection({ title, count, initiallyOpen, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && initiallyOpen) ref.current.open = true;
  }, [initiallyOpen]);
  return (
    <details ref={ref} className="group/fold rounded-2xl border border-white/[0.08] bg-[#151922] shadow-xl">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="text-[10px] text-[#94a3b8] transition-transform group-open/fold:rotate-90" aria-hidden="true">▶</span>
        <span className="text-sm font-semibold text-[#f1f5f9]">{title}</span>
        <span className="rounded-full border border-white/[0.08] px-2 py-0.5 font-mono text-[10px] text-emerald-300">{count}</span>
      </summary>
      <div className="space-y-3 px-4 pb-4">{children}</div>
    </details>
  );
}

export default function DocumentsPage() {
  const { ticker: tickerParam } = useParams();
  const navigate = useNavigate();
  const [tickers, setTickers] = useState([]);
  const [directoryError, setDirectoryError] = useState('');
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [company, setCompany] = useState(null);
  const [filings, setFilings] = useState([]);
  const [filingsState, setFilingsState] = useState('idle');
  const [filingsError, setFilingsError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [eventFilter, setEventFilter] = useState('');
  const [model, setModel] = useState('gemini-flash-latest');
  const [summaries, setSummaries] = useState({});
  const [expanded, setExpanded] = useState({});
  const [pending, setPending] = useState({});
  const [errors, setErrors] = useState({});

  useEffect(() => {
    let cancelled = false;
    fetchCompanyTickers()
      .then((rows) => {
        if (!cancelled) setTickers(rows);
      })
      .catch((error) => {
        if (!cancelled) setDirectoryError(error.message || 'Could not load the SEC ticker list');
      })
      .finally(() => {
        if (!cancelled) setDirectoryLoading(false);
      });
    fetchGeminiConfig()
      .then((config) => {
        if (!cancelled && config.defaultModel) setModel(config.defaultModel);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!tickerParam || directoryLoading) return undefined;
    const match = tickers.find((row) => row.ticker === tickerParam.toUpperCase());
    if (!match) {
      setCompany(null);
      setFilings([]);
      setFilingsState('idle');
      setFilingsError(directoryError ? '' : `No SEC company for ${tickerParam.toUpperCase()}.`);
      return undefined;
    }
    let cancelled = false;
    setCompany(match);
    setFilingsState('loading');
    setFilingsError('');
    setFilings([]);
    setSummaries({});
    setErrors({});
    setEventFilter('');
    fetchFilings(match.cik)
      .then(async (payload) => {
        if (cancelled) return;
        setFilings(payload.filings || []);
        setCompany((current) => ({ ...current, name: payload.name || match.name }));
        setFilingsState('ready');
        const cached = await fetchCachedSummaries(match.cik);
        if (cancelled) return;
        setSummaries(Object.fromEntries(cached.map((item) => [item.accessionNumber, item])));
      })
      .catch((error) => {
        if (cancelled) return;
        setFilingsState('error');
        setFilingsError(error.message || 'SEC request failed.');
      });
    return () => {
      cancelled = true;
    };
  }, [tickerParam, tickers, directoryLoading, directoryError]);

  async function runSummary(filing, regenerate) {
    setPending((current) => ({ ...current, [filing.accessionNumber]: true }));
    setErrors((current) => ({ ...current, [filing.accessionNumber]: '' }));
    setExpanded((current) => ({ ...current, [filing.accessionNumber]: true }));
    try {
      const payload = await summarizeFiling({ ...filing, cik: company.cik }, { model, regenerate });
      setSummaries((current) => ({ ...current, [filing.accessionNumber]: payload }));
    } catch (error) {
      setErrors((current) => ({ ...current, [filing.accessionNumber]: error.message || 'Gemini request failed.' }));
    } finally {
      setPending((current) => ({ ...current, [filing.accessionNumber]: false }));
    }
  }

  const searched = filings.filter((filing) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return [filing.form, filing.filingDate, filing.reportDate, filing.accessionNumber, filing.items].some((value) =>
      String(value || '').toLowerCase().includes(query),
    );
  });
  const eightCodes = new Set(searched.filter((filing) => sectionId(filing.form) === '8-K').flatMap((filing) => visibleItemCodes(filing.items)));
  const eventChips = [
    ...EVENT_FILTERS.filter((filter) => eightCodes.has(filter.code)),
    ...[...eightCodes].filter((code) => !EVENT_FILTERS.some((filter) => filter.code === code)).map((code) => ({ code, label: itemLabel(code) })),
  ];

  return (
    <div className="min-h-screen bg-[#0b0e14] font-sans text-[#f1f5f9] antialiased">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.12),_transparent_70%)]" aria-hidden="true" />
      <Navbar backTo="/" contextBadge="// SEC FILINGS" />
      <main className="relative mx-auto max-w-7xl px-4 py-8">
        <div className="border-b border-white/[0.08] pb-6">
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-emerald-400">SEC filings</span>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Filing documents</h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#94a3b8]">
            10-K, 10-Q, and 8-K filings from the last two years. A summary is generated only when you ask for that filing.
          </p>
        </div>
        <section className="mt-6 rounded-2xl border border-white/[0.08] bg-[#151922] p-4 shadow-xl">
          <TickerSearch
            tickers={tickers}
            loading={directoryLoading}
            error={directoryError}
            initialQuery={tickerParam || ''}
            onSelect={(row) => navigate(`/documents/${row.ticker}`)}
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8]">Try</span>
            {QUICK_PICKS.map((symbol) => (
              <button
                key={symbol}
                type="button"
                onClick={() => navigate(`/documents/${symbol}`)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-xs ${
                  tickerParam?.toUpperCase() === symbol ? 'border-indigo-500/50 bg-[#1e2430] text-white' : 'border-white/[0.08] text-[#94a3b8]'
                }`}
              >
                {symbol}
              </button>
            ))}
          </div>
        </section>
        {company && (
          <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">{company.name}</h2>
              <p className="mt-1 font-mono text-sm text-[#94a3b8]">
                {company.ticker} · CIK {company.cik}
              </p>
            </div>
            <label className="font-mono text-[11px] text-[#94a3b8]">
              Model
              <select value={model} onChange={(event) => setModel(event.target.value)} className="ml-2 rounded-lg border border-white/[0.08] bg-[#0b0e14] px-2 py-1 text-[#f1f5f9]">
                <option value="gemini-flash-latest">gemini-flash-latest</option>
                <option value="gemini-pro-latest">gemini-pro-latest</option>
              </select>
            </label>
          </div>
        )}
        {company && (
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search form, date, or accession"
            className="mt-4 w-full rounded-xl border border-white/[0.08] bg-[#151922] px-3 py-2 font-mono text-sm text-[#f1f5f9] placeholder-[#94a3b8] focus:border-indigo-500 focus:outline-none md:w-80"
          />
        )}
        {filingsState === 'loading' && <p className="mt-6 font-mono text-sm text-[#94a3b8]">Loading filings…</p>}
        {filingsError && <p className="mt-6 font-mono text-sm text-rose-300">{filingsError}</p>}
        {filingsState === 'ready' && (
          <div key={company?.cik} className="mt-6 space-y-4">
            {SECTIONS.map((section) => {
              const sectionRows = searched.filter((filing) => sectionId(filing.form) === section.id);
              const rows = section.id === '8-K' && eventFilter
                ? sectionRows.filter((filing) => visibleItemCodes(filing.items).includes(eventFilter))
                : sectionRows;
              return (
                <FilingSection key={section.id} title={section.title} count={sectionRows.length} initiallyOpen={section.id === '10-K'}>
                  {section.id === '8-K' && eventChips.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {eventChips.map((chip) => (
                        <button
                          key={chip.code}
                          type="button"
                          onClick={() => setEventFilter((current) => (current === chip.code ? '' : chip.code))}
                          className={`rounded-full border px-2.5 py-1 font-mono text-[11px] ${
                            eventFilter === chip.code ? 'border-indigo-500/50 bg-[#1e2430] text-white' : 'border-white/[0.08] text-[#94a3b8]'
                          }`}
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  )}
                  {rows.length === 0 ? <p className="font-mono text-xs text-[#94a3b8]">No filings in this section.</p> : null}
                  {rows.map((filing) => {
                    const summary = summaries[filing.accessionNumber];
                    const busy = Boolean(pending[filing.accessionNumber]);
                    const codes = section.id === '8-K' ? visibleItemCodes(filing.items) : [];
                    return (
                      <article key={filing.accessionNumber} className="rounded-xl border border-white/[0.08] bg-[#0b0e14] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">
                              {filing.form.replace('/A', '')}
                            </span>
                            {filing.form.endsWith('/A') ? (
                              <span className="rounded-lg border border-amber-500/30 px-2 py-0.5 font-mono text-[10px] uppercase text-amber-200">Amended</span>
                            ) : null}
                            {codes.map((code) => (
                              <span key={code} className="rounded-full border border-white/[0.08] px-2 py-0.5 font-mono text-[10px] text-[#cbd5e1]">
                                {itemLabel(code)}
                              </span>
                            ))}
                            <span className="flex items-center gap-1 font-mono text-xs text-[#94a3b8]">
                              <Calendar size={12} /> Filed {formatDate(filing.filingDate)}
                            </span>
                            <span className="font-mono text-xs text-[#94a3b8]">Period {formatDate(filing.reportDate)}</span>
                            <a href={filing.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-xs text-indigo-300">
                              Filing <ExternalLink size={12} />
                            </a>
                          </div>
                          {!summary && (
                            <button
                              type="button"
                              onClick={() => runSummary(filing, false)}
                              disabled={busy}
                              className="rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-2.5 py-1.5 font-mono text-xs text-indigo-200 disabled:opacity-50"
                            >
                              {busy ? 'Summarizing…' : 'Summarize'}
                            </button>
                          )}
                        </div>
                        {errors[filing.accessionNumber] ? <p className="mt-3 font-mono text-xs text-rose-300">{errors[filing.accessionNumber]}</p> : null}
                        {summary ? (
                          <SummaryBlock
                            payload={summary}
                            pending={busy}
                            expanded={expanded[filing.accessionNumber] !== false}
                            onToggle={() => setExpanded((current) => ({ ...current, [filing.accessionNumber]: current[filing.accessionNumber] === false }))}
                            onRegenerate={() => runSummary(filing, true)}
                          />
                        ) : null}
                      </article>
                    );
                  })}
                </FilingSection>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
