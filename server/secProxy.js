import fs from 'node:fs';
import path from 'node:path';

const USER_AGENT = 'Quantext zprogrammercode@gmail.com';
const MIN_INTERVAL_MS = 120;
const TICKER_TTL_MS = 6 * 60 * 60 * 1000;
const FACTS_TTL_MS = 60 * 60 * 1000;

const cache = new Map();
const quoteCache = new Map();
const splitCache = new Map();
const closeCache = new Map();
const QUOTE_TTL_MS = 5 * 60 * 1000;
const CLOSE_TTL_MS = 24 * 60 * 60 * 1000;
let planHistory = null;
let nextSlotAt = 0;

function polygonKey() {
  if (process.env.POLYGON_API_KEY) return process.env.POLYGON_API_KEY.trim();
  if (process.env.VITE_POLYGON_API_KEY) return process.env.VITE_POLYGON_API_KEY.trim();
  try {
    const envPath = path.resolve('src/pages/.env');
    const line = fs
      .readFileSync(envPath, 'utf8')
      .split(/\r?\n/)
      .find((entry) => entry.startsWith('VITE_POLYGON_API_KEY='));
    return line ? line.slice('VITE_POLYGON_API_KEY='.length).trim() : '';
  } catch {
    return '';
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function polygonGet(url) {
  const key = polygonKey();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await waitForSlot();
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
      },
    });
    if (response.status === 429 && attempt < 4) {
      const retryAfter = Number(response.headers.get('retry-after'));
      await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 12000);
      continue;
    }
    const body = await response.json().catch(() => null);
    return { ok: response.ok, status: response.status, body };
  }
  return { ok: false, status: 429, body: null };
}

function withoutApiKey(url) {
  const parsed = new URL(url);
  parsed.searchParams.delete('apiKey');
  parsed.searchParams.delete('apikey');
  return parsed.toString();
}

function isoDay(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

function shiftDay(iso, days) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function loadQuote(ticker) {
  const cached = quoteCache.get(ticker);
  if (cached && cached.expires > Date.now()) return { ...cached.quote, cache: 'HIT' };

  const key = polygonKey();
  if (!key) {
    const error = new Error('price unavailable');
    error.status = 503;
    throw error;
  }

  const previous = await polygonGet(
    `https://api.polygon.io/v2/aggs/ticker/${encodeURIComponent(ticker)}/prev?adjusted=true`,
  );
  const bar = previous.body?.results?.[0];
  if (!previous.ok || !bar || !Number.isFinite(bar.c) || !Number.isFinite(bar.t)) {
    const error = new Error('price unavailable');
    error.status = previous.status === 403 ? 403 : 502;
    throw error;
  }

  let change = null;
  let changePercent = null;
  const day = isoDay(bar.t);
  const range = await polygonGet(
    `https://api.polygon.io/v2/aggs/ticker/${encodeURIComponent(ticker)}/range/1/day/${shiftDay(day, -14)}/${day}?adjusted=true&sort=asc`,
  );
  const bars = range.ok && Array.isArray(range.body?.results) ? range.body.results : [];
  const index = bars.findIndex((item) => item.t === bar.t || isoDay(item.t) === day);
  const prior = index > 0 ? bars[index - 1] : null;
  if (prior && Number.isFinite(prior.c) && prior.c !== 0 && Math.abs(bars[index].c - bar.c) < 0.05) {
    change = bar.c - prior.c;
    changePercent = change / prior.c;
  }

  const quote = {
    ticker,
    price: bar.c,
    change,
    changePercent,
    asOf: new Date(bar.t).toISOString(),
    source: 'previous-close',
  };
  quoteCache.set(ticker, { quote, expires: Date.now() + QUOTE_TTL_MS });
  return { ...quote, cache: 'MISS' };
}

async function loadSplits(ticker) {
  const cached = splitCache.get(ticker);
  if (cached && cached.expires > Date.now()) return { ...cached.payload, cache: 'HIT' };

  if (!polygonKey()) {
    const error = new Error('splits unavailable');
    error.status = 503;
    throw error;
  }

  const splits = [];
  let url = `https://api.polygon.io/v3/reference/splits?ticker=${encodeURIComponent(ticker)}&limit=1000&sort=execution_date&order=asc`;
  for (let page = 0; page < 5 && url; page += 1) {
    const result = await polygonGet(url);
    if (!result.ok) {
      const error = new Error('splits unavailable');
      error.status = result.status === 403 ? 403 : 502;
      throw error;
    }
    for (const row of result.body?.results || []) {
      if (!row.execution_date || !Number.isFinite(row.split_from) || !Number.isFinite(row.split_to)) continue;
      splits.push({
        executionDate: row.execution_date,
        splitFrom: row.split_from,
        splitTo: row.split_to,
      });
    }
    url = result.body?.next_url ? withoutApiKey(result.body.next_url) : '';
  }

  const payload = { ticker, splits };
  splitCache.set(ticker, { payload, expires: Date.now() + TICKER_TTL_MS });
  return { ...payload, cache: 'MISS' };
}

function closeFromResult(date, result) {
  if (result.status === 403) return { date, price: null, tradedOn: null, status: 'plan' };
  if (!result.ok) return { date, price: null, tradedOn: null, status: 'error' };
  const bars = (result.body?.results || [])
    .filter((bar) => Number.isFinite(bar.c) && Number.isFinite(bar.t) && isoDay(bar.t) <= date)
    .sort((a, b) => a.t - b.t);
  const last = bars.at(-1);
  return last
    ? { date, price: last.c, tradedOn: isoDay(last.t), status: 'ok' }
    : { date, price: null, tradedOn: null, status: 'empty' };
}

async function fetchDailyRange(ticker, from, to) {
  return polygonGet(
    `https://api.polygon.io/v2/aggs/ticker/${encodeURIComponent(ticker)}/range/1/day/${from}/${to}?adjusted=true&sort=asc`,
  );
}

async function loadClose(ticker, date) {
  const key = `${ticker}|${date}`;
  const cached = closeCache.get(key);
  if (cached && cached.expires > Date.now()) return cached.row;

  // A window that starts before the plan's entitlement can 403 even when the
  // year-end itself is covered, so a short window is tried before giving up.
  let row = closeFromResult(date, await fetchDailyRange(ticker, shiftDay(date, -10), date));
  if (row.status === 'plan') {
    const shorter = closeFromResult(date, await fetchDailyRange(ticker, shiftDay(date, -4), date));
    if (shorter.status !== 'plan') row = shorter;
  }
  if (row.status !== 'error') closeCache.set(key, { row, expires: Date.now() + CLOSE_TTL_MS });
  return row;
}

async function refineHistoryStart(ticker, denied, found) {
  let lo = Date.parse(`${denied}T00:00:00Z`);
  let hi = Date.parse(`${found}T00:00:00Z`);
  let best = found;
  for (let step = 0; step < 5 && hi - lo > 3 * 86400000; step += 1) {
    const mid = new Date(lo + Math.floor((hi - lo) / 2)).toISOString().slice(0, 10);
    const result = await loadClose(ticker, mid);
    if (result.status === 'ok' && result.tradedOn) {
      best = result.tradedOn;
      hi = Date.parse(`${result.tradedOn}T00:00:00Z`);
    } else if (result.status === 'plan') {
      lo = Date.parse(`${mid}T00:00:00Z`);
    } else {
      break;
    }
  }
  return best;
}

async function loadCloses(ticker, dates) {
  if (!polygonKey()) {
    const error = new Error('price unavailable');
    error.status = 503;
    throw error;
  }

  const unique = [...new Set(dates)]
    .filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date))
    .sort()
    .reverse()
    .slice(0, 12);
  const closes = [];
  let deniedBefore = planHistory?.value?.deniedBefore || null;
  for (const date of unique) {
    if (deniedBefore && date < deniedBefore) {
      closes.push({ date, price: null, tradedOn: null, status: 'plan' });
      continue;
    }
    let row = await loadClose(ticker, date);
    if (row.status === 'error') {
      await sleep(8000);
      row = await loadClose(ticker, date);
    }
    if (row.status === 'plan') deniedBefore = date;
    closes.push(row);
  }

  const priced = closes
    .filter((row) => row.status === 'ok' && row.tradedOn)
    .map((row) => row.tradedOn)
    .sort();
  let historyFrom = priced[0] || null;
  if (deniedBefore && historyFrom && !(planHistory && planHistory.expires > Date.now())) {
    historyFrom = await refineHistoryStart(ticker, deniedBefore, historyFrom);
    planHistory = {
      value: { from: historyFrom, deniedBefore, limited: true },
      expires: Date.now() + TICKER_TTL_MS,
    };
  } else if (planHistory?.value?.from && (!historyFrom || planHistory.value.from < historyFrom)) {
    historyFrom = planHistory.value.from;
  }

  const sawPlan = closes.some((row) => row.status === 'plan');
  return {
    ticker,
    closes,
    historyFrom,
    historyLimited: Boolean(deniedBefore || sawPlan || planHistory?.value?.limited),
    cache: 'MISS',
  };
}

function waitForSlot() {
  const now = Date.now();
  const slot = Math.max(now, nextSlotAt);
  nextSlotAt = slot + MIN_INTERVAL_MS;
  const delay = slot - now;
  if (delay === 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, delay));
}

const SUBMISSIONS_DIR = path.resolve('server/cache/sec/submissions');
const SUBMISSIONS_TTL_MS = 6 * 60 * 60 * 1000;
const FILING_FORMS = new Set(['10-K', '10-Q', '8-K', '10-K/A', '10-Q/A', '8-K/A']);

export function secMessage(status) {
  if (status === 403) return 'SEC refused this request (403).';
  if (status === 404) return 'SEC has no file for this request (404).';
  if (status === 429) return 'SEC rate limit (429). Wait a moment and try again.';
  return 'SEC request failed.';
}

export async function secGet(url) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await waitForSlot();
    let response;
    try {
      response = await fetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json, text/html;q=0.9, */*;q=0.8',
        },
      });
    } catch {
      const error = new Error('SEC request failed.');
      error.status = 502;
      throw error;
    }
    if (response.status === 429 && attempt < 2) {
      const retryAfter = Number(response.headers.get('retry-after'));
      await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 1000);
      continue;
    }
    const text = await response.text();
    return { ok: response.ok, status: response.status, text };
  }
  const error = new Error(secMessage(429));
  error.status = 429;
  throw error;
}

function twoYearCutoff() {
  const date = new Date();
  date.setUTCFullYear(date.getUTCFullYear() - 2);
  return date.toISOString().slice(0, 10);
}

function submissionsPath(name) {
  return path.join(SUBMISSIONS_DIR, name);
}

function readSubmissionCache(name) {
  try {
    const payload = JSON.parse(fs.readFileSync(submissionsPath(name), 'utf8'));
    const age = Date.now() - Date.parse(payload.fetchedAt);
    if (!Number.isFinite(age) || age < 0 || age >= SUBMISSIONS_TTL_MS || !payload.data) return null;
    return payload.data;
  } catch {
    return null;
  }
}

function writeSubmissionCache(name, data) {
  fs.mkdirSync(SUBMISSIONS_DIR, { recursive: true });
  fs.writeFileSync(submissionsPath(name), JSON.stringify({ fetchedAt: new Date().toISOString(), data }));
}

async function loadSubmissionJson(name, url) {
  const cached = readSubmissionCache(name);
  if (cached) return cached;
  const result = await secGet(url);
  if (!result.ok) {
    const error = new Error(secMessage(result.status));
    error.status = result.status === 403 || result.status === 404 || result.status === 429 ? result.status : 502;
    throw error;
  }
  let data;
  try {
    data = JSON.parse(result.text);
  } catch {
    const error = new Error('SEC returned an unreadable submissions file.');
    error.status = 502;
    throw error;
  }
  writeSubmissionCache(name, data);
  return data;
}

function rowsFromRecent(recent) {
  const count = recent?.form?.length || 0;
  const rows = [];
  for (let index = 0; index < count; index += 1) {
    rows.push({
      form: recent.form[index] || '',
      filingDate: recent.filingDate[index] || '',
      reportDate: recent.reportDate[index] || '',
      accessionNumber: recent.accessionNumber[index] || '',
      primaryDocument: recent.primaryDocument[index] || '',
      items: recent.items?.[index] || '',
    });
  }
  return rows;
}

function rowsFromSubmission(payload) {
  if (payload?.filings?.recent) return rowsFromRecent(payload.filings.recent);
  if (Array.isArray(payload?.form)) return rowsFromRecent(payload);
  return [];
}

function filingUrl(cik, accessionNumber, primaryDocument) {
  const bareCik = String(Number(cik));
  const bareAccession = accessionNumber.replaceAll('-', '');
  return `https://www.sec.gov/Archives/edgar/data/${bareCik}/${bareAccession}/${encodeURIComponent(primaryDocument)}`;
}

async function listFilings(cik) {
  const main = await loadSubmissionJson(
    `${cik}.json`,
    `https://data.sec.gov/submissions/CIK${cik}.json`,
  );
  const cutoff = twoYearCutoff();
  let rows = rowsFromSubmission(main);
  let oldest = rows.at(-1)?.filingDate || '';
  for (const file of main.filings?.files || []) {
    if (oldest && oldest <= cutoff) break;
    if (file.filingTo && file.filingTo < cutoff) continue;
    if (!file.name) continue;
    const extra = await loadSubmissionJson(file.name, `https://data.sec.gov/submissions/${file.name}`);
    rows = rows.concat(rowsFromSubmission(extra));
    const extraOldest = rows.at(-1)?.filingDate || '';
    if (extraOldest && (!oldest || extraOldest < oldest)) oldest = extraOldest;
  }
  const seen = new Set();
  const filings = [];
  for (const row of rows) {
    if (!FILING_FORMS.has(row.form) || row.filingDate < cutoff) continue;
    if (!row.accessionNumber || !row.primaryDocument || seen.has(row.accessionNumber)) continue;
    seen.add(row.accessionNumber);
    filings.push({
      ...row,
      url: filingUrl(cik, row.accessionNumber, row.primaryDocument),
    });
  }
  return {
    cik,
    name: main.name || '',
    tickers: main.tickers || [],
    filings,
  };
}

function resolveTarget(url) {
  const path = url.split('?')[0];
  if (path === '/api/sec/company-tickers') {
    return 'https://www.sec.gov/files/company_tickers.json';
  }
  const facts = path.match(/^\/api\/sec\/companyfacts\/(\d{10})$/);
  if (facts) {
    return `https://data.sec.gov/api/xbrl/companyfacts/CIK${facts[1]}.json`;
  }
  return null;
}

function ttlFor(target) {
  return target.includes('company_tickers') ? TICKER_TTL_MS : FACTS_TTL_MS;
}

export function secProxyPlugin() {
  return {
    name: 'quantext-sec-proxy',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathOnly = req.url?.split('?')[0] || '';
        const splitMatch = pathOnly.match(/^\/api\/polygon\/splits\/([A-Za-z][A-Za-z0-9.]{0,9})$/);
        if (splitMatch) {
          try {
            const payload = await loadSplits(splitMatch[1].toUpperCase());
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('X-Quantext-Cache', payload.cache);
            const { cache: _cache, ...body } = payload;
            res.end(JSON.stringify(body));
          } catch (error) {
            res.statusCode = error.status || 502;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'splits unavailable' }));
          }
          return;
        }

        const closeMatch = pathOnly.match(/^\/api\/polygon\/closes\/([A-Za-z][A-Za-z0-9.]{0,9})$/);
        if (closeMatch) {
          try {
            const dates = new URL(req.url, 'http://localhost').searchParams.get('dates') || '';
            const payload = await loadCloses(
              closeMatch[1].toUpperCase(),
              dates.split(',').map((date) => date.trim()),
            );
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('X-Quantext-Cache', payload.cache);
            const { cache: _cache, ...body } = payload;
            res.end(JSON.stringify(body));
          } catch (error) {
            res.statusCode = error.status || 502;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'year-end prices unavailable' }));
          }
          return;
        }

        const quoteMatch = pathOnly.match(/^\/api\/polygon\/quote\/([A-Za-z][A-Za-z0-9.]{0,9})$/);
        if (quoteMatch) {
          try {
            const quote = await loadQuote(quoteMatch[1].toUpperCase());
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('X-Quantext-Cache', quote.cache);
            const { cache: _cache, ...payload } = quote;
            res.end(JSON.stringify(payload));
          } catch (error) {
            res.statusCode = error.status || 502;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'price unavailable' }));
          }
          return;
        }

        if (!req.url?.startsWith('/api/sec/')) return next();

        const filingsMatch = pathOnly.match(/^\/api\/sec\/filings\/(\d{10})$/);
        if (filingsMatch) {
          try {
            const payload = await listFilings(filingsMatch[1]);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify(payload));
          } catch (error) {
            res.statusCode = error.status || 502;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: error.message || secMessage(error.status) }));
          }
          return;
        }

        const target = resolveTarget(req.url);
        if (!target) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Unknown SEC route' }));
          return;
        }

        const hit = cache.get(target);
        if (hit && hit.expires > Date.now()) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('X-Quantext-Cache', 'HIT');
          res.end(hit.body);
          return;
        }

        try {
          await waitForSlot();
          const upstream = await fetch(target, {
            headers: {
              'User-Agent': USER_AGENT,
              Accept: 'application/json',
            },
          });
          const body = await upstream.text();
          if (upstream.ok) {
            cache.set(target, { body, expires: Date.now() + ttlFor(target) });
          }
          res.statusCode = upstream.status;
          res.setHeader(
            'Content-Type',
            upstream.headers.get('content-type') || 'application/json; charset=utf-8',
          );
          res.setHeader('X-Quantext-Cache', 'MISS');
          res.end(body);
        } catch (error) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: error.message || 'SEC request failed' }));
        }
      });
    },
  };
}
