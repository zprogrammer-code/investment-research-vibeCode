import fs from 'node:fs';
import path from 'node:path';
import { secGet, secMessage } from './secProxy.js';
import { itemLabel, visibleItemCodes } from '../src/lib/filingSummary.js';

const MODELS = ['gemini-flash-latest', 'gemini-pro-latest'];
const SCHEMA_VERSION = 'v2';
const MAX_FILING_CHARS = 1_500_000;
const SUMMARY_DIR = path.resolve('server/cache/sec/summaries');
const TEXT_DIR = path.resolve('server/cache/sec/text');
const ACCESSION = /^\d{10}-\d{2}-\d{6}$/;
const PRIMARY = /^[^/\\]+$/;
const EMPTY_TEXT = /^(not stated|n\/a|none|null|unknown)$/i;

const MONEY = {
  type: 'OBJECT',
  properties: {
    value: {
      type: 'NUMBER',
      description: 'Full currency units, never millions. 331,839 million is 331839000000. $127.6 billion is 127600000000.',
    },
    period: { type: 'STRING' },
    source: { type: 'STRING', enum: ['stated'] },
    yoyChangePercent: { type: 'NUMBER', description: 'Stated percent change. 18.4 means 18.4 percent, not 0.184.' },
  },
  required: ['value', 'period', 'source'],
};
const EPS = {
  type: 'OBJECT',
  properties: {
    value: { type: 'NUMBER', description: 'Diluted earnings per share in dollars per share, such as 13.64.' },
    period: { type: 'STRING' },
    source: { type: 'STRING', enum: ['stated'] },
    yoyChangePercent: { type: 'NUMBER' },
  },
  required: ['value', 'period', 'source'],
};
const SEGMENT = {
  type: 'OBJECT',
  properties: {
    name: { type: 'STRING' },
    revenue: MONEY,
    operatingIncome: MONEY,
  },
  required: ['name', 'revenue', 'operatingIncome'],
};
const DEBT_AMOUNT = {
  type: 'OBJECT',
  properties: {
    value: { type: 'NUMBER', description: 'Face amount in major units of currency, not millions and not cents.' },
    currency: { type: 'STRING' },
    period: { type: 'STRING' },
    source: { type: 'STRING', enum: ['stated'] },
  },
};

const SCHEMAS = {
  '10-K': {
    type: 'OBJECT',
    properties: {
      headline: { type: 'STRING' },
      business: { type: 'STRING' },
      results: {
        type: 'OBJECT',
        properties: {
          revenue: MONEY,
          operatingIncome: MONEY,
          netIncome: MONEY,
          dilutedEps: EPS,
          operatingCashFlow: MONEY,
          capex: MONEY,
        },
        required: ['revenue', 'operatingIncome', 'netIncome', 'dilutedEps', 'operatingCashFlow', 'capex'],
      },
      segments: { type: 'ARRAY', items: SEGMENT },
      capitalReturns: {
        type: 'OBJECT',
        properties: { buybacks: MONEY, dividends: MONEY },
        required: ['buybacks', 'dividends'],
      },
      outlook: { type: 'STRING' },
      topRisks: { type: 'ARRAY', items: { type: 'STRING' } },
      changesVsLastYear: { type: 'STRING' },
    },
    required: ['headline', 'business', 'results', 'segments', 'capitalReturns', 'topRisks', 'changesVsLastYear'],
  },
  '10-Q': {
    type: 'OBJECT',
    properties: {
      headline: { type: 'STRING' },
      quarterResults: {
        type: 'OBJECT',
        properties: {
          revenue: MONEY,
          operatingIncome: MONEY,
          netIncome: MONEY,
          dilutedEps: EPS,
        },
        required: ['revenue', 'operatingIncome', 'netIncome', 'dilutedEps'],
      },
      segments: { type: 'ARRAY', items: SEGMENT },
      ytd: {
        type: 'OBJECT',
        properties: { operatingCashFlow: MONEY, capex: MONEY },
        required: ['operatingCashFlow', 'capex'],
      },
      outlook: { type: 'STRING' },
      riskUpdate: { type: 'STRING' },
    },
    required: ['headline', 'quarterResults', 'segments', 'ytd', 'riskUpdate'],
  },
  '8-K': {
    type: 'OBJECT',
    properties: {
      headline: { type: 'STRING' },
      whatHappened: { type: 'ARRAY', items: { type: 'STRING' } },
      keyTerms: {
        type: 'OBJECT',
        properties: {
          debt: {
            type: 'OBJECT',
            properties: {
              amount: DEBT_AMOUNT,
              interestRate: { type: 'STRING' },
              maturity: { type: 'STRING' },
              useOfProceeds: { type: 'STRING' },
            },
          },
          leadership: {
            type: 'OBJECT',
            properties: {
              who: { type: 'STRING' },
              role: { type: 'STRING' },
              effectiveDate: { type: 'STRING' },
            },
          },
          agreement: {
            type: 'OBJECT',
            properties: {
              parties: { type: 'STRING' },
              value: MONEY,
              term: { type: 'STRING' },
            },
          },
          vote: { type: 'OBJECT', properties: { proposals: { type: 'STRING' }, results: { type: 'STRING' } } },
        },
      },
      whyItMatters: { type: 'STRING' },
      quarterResults: {
        type: 'OBJECT',
        properties: {
          revenue: MONEY,
          operatingIncome: MONEY,
          netIncome: MONEY,
          dilutedEps: EPS,
        },
        required: ['revenue', 'operatingIncome', 'netIncome', 'dilutedEps'],
      },
    },
    required: ['headline', 'whatHappened', 'whyItMatters'],
  },
};

function schemaFor(family, items, exhibitIncluded) {
  const schema = SCHEMAS[family];
  if (family !== '8-K' || !exhibitIncluded || !visibleItemCodes(items).includes('2.02')) return schema;
  return { ...schema, required: [...schema.required, 'quarterResults'] };
}

function envValue(name) {
  if (process.env[name]) return process.env[name].trim();
  try {
    const line = fs
      .readFileSync(path.resolve('src/pages/.env'), 'utf8')
      .split(/\r?\n/)
      .find((entry) => entry.startsWith(`${name}=`));
    return line ? line.slice(name.length + 1).trim() : '';
  } catch {
    return '';
  }
}

function defaultModel() {
  const configured = envValue('GEMINI_MODEL');
  return MODELS.includes(configured) ? configured : 'gemini-flash-latest';
}

function formFamily(form) {
  if (String(form).startsWith('10-K')) return '10-K';
  if (String(form).startsWith('10-Q')) return '10-Q';
  return '8-K';
}

function summaryPath(accessionNumber) {
  return path.join(SUMMARY_DIR, `${accessionNumber}.${SCHEMA_VERSION}.json`);
}

function textPath(accessionNumber) {
  return path.join(TEXT_DIR, `${accessionNumber}.json`);
}

function readSummary(accessionNumber) {
  try {
    const payload = JSON.parse(fs.readFileSync(summaryPath(accessionNumber), 'utf8'));
    if (payload?.schemaVersion !== SCHEMA_VERSION || !payload?.summary?.headline) return null;
    return payload;
  } catch {
    return null;
  }
}

function writeSummary(payload) {
  fs.mkdirSync(SUMMARY_DIR, { recursive: true });
  fs.writeFileSync(summaryPath(payload.accessionNumber), JSON.stringify(payload));
}

function publicSummary(payload) {
  return {
    accessionNumber: payload.accessionNumber,
    cik: payload.cik,
    form: payload.form,
    filingDate: payload.filingDate,
    reportDate: payload.reportDate,
    filingUrl: payload.filingUrl,
    model: payload.model,
    generatedAt: payload.generatedAt,
    schemaVersion: SCHEMA_VERSION,
    truncated: Boolean(payload.truncated),
    exhibitIncluded: Boolean(payload.exhibitIncluded),
    inputTokens: payload.inputTokens ?? null,
    outputTokens: payload.outputTokens ?? null,
    summary: payload.summary,
  };
}

function htmlToText(html) {
  return String(html)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<ix:header\b[^>]*>[\s\S]*?<\/ix:header>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|tr|h[1-6]|div|li)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, digits) => {
      const code = Number(digits);
      return code > 0 && code < 65536 ? String.fromCharCode(code) : ' ';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return code > 0 && code < 65536 ? String.fromCharCode(code) : ' ';
    })
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function archiveUrl(cik, accessionNumber, filename) {
  const bareCik = String(Number(cik));
  const bareAccession = accessionNumber.replaceAll('-', '');
  return `https://www.sec.gov/Archives/edgar/data/${bareCik}/${bareAccession}/${encodeURIComponent(filename)}`;
}

function exhibitName(indexText) {
  let parsed;
  try {
    parsed = JSON.parse(indexText);
  } catch {
    return '';
  }
  const items = parsed?.directory?.item;
  const list = Array.isArray(items) ? items : items ? [items] : [];
  return (
    list
      .map((item) => item?.name)
      .find((name) => typeof name === 'string' && /ex(?:hibit)?[-_.]?99[-_.]?1(?!\d)/i.test(name)) || ''
  );
}

async function filingText(cik, accessionNumber, primaryDocument, form) {
  try {
    const payload = JSON.parse(fs.readFileSync(textPath(accessionNumber), 'utf8'));
    if (typeof payload?.text === 'string' && payload.text) return payload;
  } catch {
    // Fetch the filing when no plain-text copy is stored.
  }
  const primary = await secGet(archiveUrl(cik, accessionNumber, primaryDocument));
  if (!primary.ok) {
    const error = new Error(secMessage(primary.status));
    error.status = primary.status === 403 || primary.status === 404 || primary.status === 429 ? primary.status : 502;
    throw error;
  }
  let text = htmlToText(primary.text);
  let exhibitIncluded = false;
  if (formFamily(form) === '8-K') {
    const index = await secGet(archiveUrl(cik, accessionNumber, 'index.json'));
    if (index.status === 429 || index.status === 403) {
      const error = new Error(secMessage(index.status));
      error.status = index.status;
      throw error;
    }
    const exhibit = index.ok ? exhibitName(index.text) : '';
    if (exhibit && exhibit !== primaryDocument) {
      const extra = await secGet(archiveUrl(cik, accessionNumber, exhibit));
      if (!extra.ok && extra.status !== 404) {
        const error = new Error(secMessage(extra.status));
        error.status = extra.status === 403 || extra.status === 429 ? extra.status : 502;
        throw error;
      }
      if (extra.ok) {
        text = `${text}\n\n--- Exhibit 99.1 (${exhibit}) ---\n\n${htmlToText(extra.text)}`;
        exhibitIncluded = true;
      }
    }
  }
  const payload = { text, exhibitIncluded };
  fs.mkdirSync(TEXT_DIR, { recursive: true });
  fs.writeFileSync(textPath(accessionNumber), JSON.stringify(payload));
  return payload;
}

function geminiMessage(status, body) {
  const reason = body?.error?.status || '';
  const block = body?.promptFeedback?.blockReason;
  if (status === 429 || reason === 'RESOURCE_EXHAUSTED') return 'Gemini quota exceeded. Try again later.';
  if (block || reason === 'SAFETY') return 'Gemini blocked this summary for safety.';
  if (status === 404) return 'Gemini model was not found.';
  return 'Gemini request failed.';
}

function textOrNull(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || EMPTY_TEXT.test(trimmed)) return null;
  return trimmed;
}

function numberOrNull(value) {
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value.replace(/[$,]/g, ''));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return Number.isFinite(value) ? value : null;
}

function moneyOrNull(item) {
  const value = numberOrNull(item?.value);
  if (value == null) return null;
  const period = textOrNull(item?.period);
  const out = { value, source: 'stated' };
  if (period) out.period = period;
  const yoy = numberOrNull(item?.yoyChangePercent);
  if (yoy != null) out.yoyChangePercent = yoy;
  const currency = textOrNull(item?.currency);
  if (currency && currency.toUpperCase() !== 'USD') out.currency = currency.toUpperCase();
  return out;
}

function shortDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  if (!match) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))));
}

function cashFlowPeriod(period, reportDate) {
  const text = textOrNull(period) || '';
  let count = null;
  if (/nine|\b9\s*months/i.test(text)) count = 9;
  else if (/six|\b6\s*months/i.test(text)) count = 6;
  else if (/three|\b3\s*months|\bquarter\b/i.test(text)) count = 3;
  const end = shortDate(reportDate);
  if (!count || !end) return text || null;
  return `${count} months ended ${end}`;
}

function withPeriod(item, period) {
  if (!item) return null;
  return period ? { ...item, period } : item;
}

function calculatedFcf(ocf, capex) {
  if (!ocf || !capex || !Number.isFinite(ocf.value) || !Number.isFinite(capex.value)) return null;
  const left = cashFlowPeriod(ocf.period, '') ? monthSpan(ocf.period) : null;
  const right = monthSpan(capex.period);
  if (left && right && left !== right) return null;
  return {
    value: ocf.value - Math.abs(capex.value),
    period: ocf.period || capex.period,
    source: 'calculated',
  };
}

function monthSpan(period) {
  if (/nine|\b9\s*months/i.test(period || '')) return 9;
  if (/six|\b6\s*months/i.test(period || '')) return 6;
  if (/three|\b3\s*months|\bquarter\b/i.test(period || '')) return 3;
  return null;
}

function compact(value) {
  if (Array.isArray(value)) {
    const items = value.map(compact).filter((item) => item != null && item !== '' && (!Array.isArray(item) || item.length));
    return items.length ? items : null;
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value)
      .map(([key, entry]) => [key, compact(entry)])
      .filter(([, entry]) => entry != null && entry !== '' && !(Array.isArray(entry) && !entry.length));
    return entries.length ? Object.fromEntries(entries) : null;
  }
  return value == null ? null : value;
}

function segmentsOf(value) {
  if (!Array.isArray(value)) return [];
  const merged = new Map();
  for (const segment of value) {
    const row = compact({
      name: textOrNull(segment?.name),
      revenue: moneyOrNull(segment?.revenue),
      operatingIncome: moneyOrNull(segment?.operatingIncome),
    });
    if (!row?.name || (!row.revenue && !row.operatingIncome)) continue;
    const existing = merged.get(row.name);
    if (!existing) {
      merged.set(row.name, row);
      continue;
    }
    if (!existing.revenue && row.revenue) existing.revenue = row.revenue;
    if (!existing.operatingIncome && row.operatingIncome) existing.operatingIncome = row.operatingIncome;
  }
  return [...merged.values()];
}

function blockOf(source, keys) {
  const out = {};
  for (const key of keys) out[key] = moneyOrNull(source?.[key]);
  return compact(out);
}

function ytdBlock(source, reportDate) {
  const operatingCashFlow = moneyOrNull(source?.operatingCashFlow);
  const capex = moneyOrNull(source?.capex);
  const flow = withPeriod(operatingCashFlow, cashFlowPeriod(operatingCashFlow?.period, reportDate));
  const spending = withPeriod(capex, cashFlowPeriod(capex?.period, reportDate));
  return compact({
    operatingCashFlow: flow,
    capex: spending,
    freeCashFlow: calculatedFcf(flow, spending),
  });
}

function keyTermsOf(value) {
  const debt = compact({
    amount: moneyOrNull(value?.debt?.amount),
    interestRate: textOrNull(value?.debt?.interestRate),
    maturity: textOrNull(value?.debt?.maturity),
    useOfProceeds: textOrNull(value?.debt?.useOfProceeds),
  });
  const debtTerms = debt?.amount || debt?.interestRate || debt?.maturity ? debt : null;
  const leadership = compact({
    who: textOrNull(value?.leadership?.who),
    role: textOrNull(value?.leadership?.role),
    effectiveDate: textOrNull(value?.leadership?.effectiveDate),
  });
  const agreement = compact({
    parties: textOrNull(value?.agreement?.parties),
    value: moneyOrNull(value?.agreement?.value),
    term: textOrNull(value?.agreement?.term),
  });
  const vote = compact({
    proposals: textOrNull(value?.vote?.proposals),
    results: textOrNull(value?.vote?.results),
  });
  return compact({ debt: debtTerms, leadership, agreement, vote });
}

function normalizeSummary(value, family, reportDate, items, exhibitIncluded) {
  const headline = textOrNull(value?.headline);
  if (!headline) return null;
  if (family === '10-K') {
    const results = blockOf(value?.results, [
      'revenue',
      'operatingIncome',
      'netIncome',
      'dilutedEps',
      'operatingCashFlow',
      'capex',
    ]);
    if (results?.operatingCashFlow && results?.capex) {
      results.freeCashFlow = calculatedFcf(results.operatingCashFlow, results.capex);
    }
    return compact({
      form: '10-K',
      headline,
      business: textOrNull(value?.business),
      results,
      segments: segmentsOf(value?.segments),
      capitalReturns: compact({
        buybacks: moneyOrNull(value?.capitalReturns?.buybacks),
        dividends: moneyOrNull(value?.capitalReturns?.dividends),
      }),
      outlook: textOrNull(value?.outlook),
      topRisks: (Array.isArray(value?.topRisks) ? value.topRisks : []).map(textOrNull).filter(Boolean).slice(0, 5),
      changesVsLastYear: textOrNull(value?.changesVsLastYear),
    });
  }
  if (family === '10-Q') {
    return compact({
      form: '10-Q',
      headline,
      quarterResults: blockOf(value?.quarterResults, ['revenue', 'operatingIncome', 'netIncome', 'dilutedEps']),
      segments: segmentsOf(value?.segments),
      ytd: ytdBlock(value?.ytd, reportDate),
      outlook: textOrNull(value?.outlook),
      riskUpdate: textOrNull(value?.riskUpdate),
    });
  }
  const earnings = visibleItemCodes(items).includes('2.02');
  const summary = {
    form: '8-K',
    headline,
    eventType: visibleItemCodes(items).map(itemLabel).join(', '),
    whatHappened: (Array.isArray(value?.whatHappened) ? value.whatHappened : []).map(textOrNull).filter(Boolean).slice(0, 4),
    keyTerms: keyTermsOf(value?.keyTerms),
    whyItMatters: textOrNull(value?.whyItMatters),
  };
  if (earnings && exhibitIncluded) summary.quarterResults = blockOf(value?.quarterResults, ['revenue', 'operatingIncome', 'netIncome', 'dilutedEps']);
  if (earnings && !exhibitIncluded) summary.earningsRelease = 'Earnings release not attached';
  return compact(summary);
}

function promptFor(family, input, exhibitIncluded) {
  const shared = [
    'Use only the filing text below. Do not guess and do not use outside knowledge.',
    'Omit any JSON property the filing does not support. Never write "not stated".',
    'Money value is full currency units, never a count of millions. 331,839 million is 331839000000. $127.6 billion is 127600000000.',
    'source is "stated". yoyChangePercent is the stated percent change, where 18.4 means 18.4 percent. Omit it when the filing does not state the comparison.',
    'dilutedEps.value is dollars per share, such as 13.64.',
    'Capex is purchases of property and equipment from the cash flow statement, as a positive number.',
    `Filing: ${input.form}. Filed: ${input.filingDate || 'unknown'}. Period of report: ${input.reportDate || 'unknown'}.`,
  ];
  if (family === '10-K') {
    shared.push(
      'headline is one sentence.',
      'business is 2-3 sentences on what the company does.',
      'results are the full year: revenue, operating income, net income, diluted EPS, operating cash flow, and capex.',
      'Do not calculate free cash flow.',
      'segments are the reportable segments for the year.',
      'capitalReturns covers share repurchases and dividends for the year.',
      'topRisks is up to 5 risks, new or newly emphasized risks first.',
      'changesVsLastYear says what changed versus the prior year.',
      'outlook is guidance stated in the filing. Omit it when there is none.',
    );
  } else if (family === '10-Q') {
    shared.push(
      'headline is one sentence.',
      'quarterResults use the three-month column, not the year-to-date column.',
      'segments use the quarter, not year-to-date. Include each segment operatingIncome from the segment table, with a negative value for an operating loss.',
      'ytd.operatingCashFlow and ytd.capex come from the cash flow statement, which is year-to-date.',
      'For a first-quarter 10-Q the cash flow period is both the quarter and year-to-date: set period to "3 months ended" that period end.',
      'For a second-quarter 10-Q set the cash flow period to "6 months ended". For a third-quarter 10-Q set it to "9 months ended".',
      'Do not calculate free cash flow.',
      'riskUpdate lists only new or changed risks. If the filing says risk factors are unchanged, set riskUpdate to "No material changes to risk factors".',
      'outlook is management commentary or guidance in the filing. Omit it when there is none.',
    );
  } else {
    shared.push(
      'headline is one sentence.',
      'whatHappened is 2-4 bullets.',
      'whyItMatters is 1-2 sentences taken only from the filing.',
      'Fill keyTerms only for the event in this filing: debt (amount, currency, interestRate, maturity, useOfProceeds), leadership (who, role, effectiveDate), agreement (parties, value, term), or vote (proposals, results).',
      'For several debt tranches, amount is the aggregate principal and its currency, and interestRate and maturity name every tranche.',
      exhibitIncluded
        ? 'The Exhibit 99.1 press release is included below. For an earnings release, fill quarterResults from that press release. netIncome is consolidated GAAP net income, not net income available to common stockholders.'
        : 'No earnings press release is included. Omit quarterResults.',
    );
  }
  return shared.join('\n');
}

async function generateSummary(input) {
  const key = envValue('GEMINI_API_KEY');
  if (!key) {
    const error = new Error('Gemini is not configured.');
    error.status = 503;
    throw error;
  }
  const family = formFamily(input.form);
  const model = MODELS.includes(input.model) ? input.model : defaultModel();
  const source = await filingText(input.cik, input.accessionNumber, input.primaryDocument, input.form);
  let filingTextBody = source.text;
  let truncated = false;
  if (filingTextBody.length > MAX_FILING_CHARS) {
    filingTextBody = `${filingTextBody.slice(0, MAX_FILING_CHARS)}\n\n[Truncated at 1,500,000 characters. The rest of the filing was not sent.]`;
    truncated = true;
  }
  const prompt = `${promptFor(family, input, source.exhibitIncluded)}\n\nFILING TEXT:\n${filingTextBody}`;
  console.log(
    `[gemini] live ${input.accessionNumber} ${model} ${family} chars=${filingTextBody.length} truncated=${truncated} exhibit=${source.exhibitIncluded}`,
  );
  let response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 16384,
            thinkingConfig: { thinkingBudget: 1024 },
            responseMimeType: 'application/json',
            responseSchema: schemaFor(family, input.items, source.exhibitIncluded),
          },
        }),
        signal: AbortSignal.timeout(240000),
      },
    );
  } catch {
    const error = new Error('Gemini request failed.');
    error.status = 502;
    throw error;
  }
  const body = await response.json().catch(() => null);
  const inputTokens = body?.usageMetadata?.promptTokenCount ?? null;
  const outputTokens = body?.usageMetadata?.candidatesTokenCount ?? null;
  if (inputTokens != null || outputTokens != null) {
    const thoughts = body?.usageMetadata?.thoughtsTokenCount ?? 'n/a';
    console.log(
      `[gemini] ${input.accessionNumber} input=${inputTokens ?? 'n/a'} output=${outputTokens ?? 'n/a'} thoughts=${thoughts} finish=${body?.candidates?.[0]?.finishReason || 'n/a'}`,
    );
  }
  if (!response.ok || body?.promptFeedback?.blockReason) {
    const detail = String(body?.error?.message || '').slice(0, 300);
    if (detail && !/api[_-]?key/i.test(detail)) console.log(`[gemini] error ${response.status} ${detail}`);
    const error = new Error(geminiMessage(response.status, body));
    error.status = response.status === 429 ? 429 : response.status === 404 ? 404 : 502;
    throw error;
  }
  const candidate = body?.candidates?.[0];
  if (candidate?.finishReason === 'SAFETY') {
    const error = new Error('Gemini blocked this summary for safety.');
    error.status = 502;
    throw error;
  }
  const raw = (candidate?.content?.parts || []).map((part) => part.text || '').join('');
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const error = new Error('Gemini returned malformed JSON. Regenerate to try again.');
    error.status = 502;
    throw error;
  }
  const summary = normalizeSummary(parsed, family, input.reportDate, input.items, source.exhibitIncluded);
  if (!summary?.headline) {
    const error = new Error('Gemini returned malformed JSON. Regenerate to try again.');
    error.status = 502;
    throw error;
  }
  const payload = {
    schemaVersion: SCHEMA_VERSION,
    accessionNumber: input.accessionNumber,
    cik: input.cik,
    form: input.form,
    filingDate: input.filingDate,
    reportDate: input.reportDate,
    filingUrl: archiveUrl(input.cik, input.accessionNumber, input.primaryDocument),
    model,
    generatedAt: new Date().toISOString(),
    truncated,
    exhibitIncluded: source.exhibitIncluded,
    inputTokens,
    outputTokens,
    summary,
  };
  writeSummary(payload);
  return publicSummary(payload);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(Object.assign(new Error('Request body is not valid JSON.'), { status: 400 }));
      }
    });
    req.on('error', () => reject(Object.assign(new Error('Request body is not valid JSON.'), { status: 400 })));
  });
}

function cachedForCik(cik) {
  if (!fs.existsSync(SUMMARY_DIR)) return [];
  const want = String(cik).padStart(10, '0');
  const summaries = [];
  for (const name of fs.readdirSync(SUMMARY_DIR)) {
    if (!name.endsWith(`.${SCHEMA_VERSION}.json`)) continue;
    try {
      const payload = JSON.parse(fs.readFileSync(path.join(SUMMARY_DIR, name), 'utf8'));
      if (payload.schemaVersion === SCHEMA_VERSION && String(payload.cik).padStart(10, '0') === want) {
        summaries.push(publicSummary(payload));
      }
    } catch {
      // Skip a cache file that cannot be read.
    }
  }
  return summaries;
}

export function geminiProxyPlugin() {
  return {
    name: 'quantext-gemini-proxy',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathOnly = req.url?.split('?')[0] || '';
        if (pathOnly === '/api/gemini/config' && req.method === 'GET') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ defaultModel: defaultModel(), models: MODELS }));
          return;
        }
        const cacheMatch = pathOnly.match(/^\/api\/gemini\/summaries\/(\d{10})$/);
        if (cacheMatch && req.method === 'GET') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ summaries: cachedForCik(cacheMatch[1]) }));
          return;
        }
        if (pathOnly !== '/api/gemini/summarize' || req.method !== 'POST') return next();
        try {
          const body = await readJsonBody(req);
          const cik = String(body.cik || '').padStart(10, '0');
          const accessionNumber = String(body.accessionNumber || '');
          const primaryDocument = String(body.primaryDocument || '');
          if (!/^\d{10}$/.test(cik) || !ACCESSION.test(accessionNumber) || !PRIMARY.test(primaryDocument)) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Filing identity is incomplete.' }));
            return;
          }
          if (!body.regenerate) {
            const cached = readSummary(accessionNumber);
            if (cached) {
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.setHeader('X-Quantext-Cache', 'HIT');
              res.end(JSON.stringify(publicSummary(cached)));
              return;
            }
          }
          const payload = await generateSummary({
            cik,
            accessionNumber,
            primaryDocument,
            form: String(body.form || ''),
            filingDate: String(body.filingDate || ''),
            reportDate: String(body.reportDate || ''),
            items: String(body.items || ''),
            model: body.model,
          });
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('X-Quantext-Cache', 'MISS');
          res.end(JSON.stringify(payload));
        } catch (error) {
          res.statusCode = error.status || 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: error.message || 'Gemini request failed.' }));
        }
      });
    },
  };
}
