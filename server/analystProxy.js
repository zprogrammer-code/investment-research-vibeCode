import fs from 'node:fs';
import path from 'node:path';

const CACHE_DIR = path.resolve('server/cache/analyst');
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHEABLE = new Set(['ok', 'empty', 'plan_restricted']);
const TICKER = /^[A-Za-z][A-Za-z0-9.]{0,9}$/;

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

function numberOrNull(value) {
  if (value == null || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(String(value).replace(/,/g, ''));
  return Number.isFinite(parsed) ? parsed : null;
}

function positiveOrNull(value) {
  const parsed = numberOrNull(value);
  return parsed != null && parsed > 0 ? parsed : null;
}

function cachePath(ticker) {
  return path.join(CACHE_DIR, `${ticker}.json`);
}

function readCache(ticker) {
  try {
    const payload = JSON.parse(fs.readFileSync(cachePath(ticker), 'utf8'));
    return payload && typeof payload === 'object' ? payload : null;
  } catch {
    return null;
  }
}

function sectionFresh(section) {
  if (!section || !CACHEABLE.has(section.status)) return false;
  const age = Date.now() - Date.parse(section.fetchedAt);
  return Number.isFinite(age) && age >= 0 && age < CACHE_TTL_MS;
}

function writeCache(ticker, sections) {
  if (!Object.values(sections).some(Boolean)) return;
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(cachePath(ticker), JSON.stringify({ ticker, ...sections }));
}

function httpStatus(response, body) {
  if (response.status === 401) return 'error';
  if (response.status === 403) return 'plan_restricted';
  if (response.status === 429) return 'rate_limited';
  if (!response.ok) return 'error';
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    const message = String(body['Error Message'] || body.error || body.message || '');
    if (/plan|subscription|limited|premium/i.test(message)) return 'plan_restricted';
    if (message) return 'error';
    return 'error';
  }
  return null;
}

async function getJson(url, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(10000) });
  const body = await response.json().catch(() => null);
  return { response, body };
}

function asList(body) {
  if (Array.isArray(body)) return body;
  if (body && typeof body === 'object' && (body.symbol || body.gradingCompany || body.targetHigh != null || body.strongBuy != null)) {
    return [body];
  }
  return null;
}

function countFields(row) {
  return {
    strongBuy: numberOrNull(row?.strongBuy) ?? 0,
    buy: numberOrNull(row?.buy) ?? 0,
    hold: numberOrNull(row?.hold) ?? 0,
    sell: numberOrNull(row?.sell) ?? 0,
    strongSell: numberOrNull(row?.strongSell) ?? 0,
  };
}

function countsTotal(counts) {
  return counts.strongBuy + counts.buy + counts.hold + counts.sell + counts.strongSell;
}

async function finnhubRatings(ticker, key) {
  if (!key) return { status: 'not_configured' };
  try {
    const url = new URL('https://finnhub.io/api/v1/stock/recommendation');
    url.searchParams.set('symbol', ticker);
    const { response, body } = await getJson(url, { headers: { Accept: 'application/json', 'X-Finnhub-Token': key } });
    const rows = asList(body);
    const failed = rows ? null : httpStatus(response, body);
    let result;
    if (failed) result = { status: failed, source: 'finnhub' };
    else if (!rows?.length) result = { status: 'empty', source: 'finnhub' };
    else {
      const counts = countFields(rows[0]);
      result = countsTotal(counts) === 0
        ? { status: 'empty', source: 'finnhub' }
        : { status: 'ok', source: 'finnhub', asOf: String(rows[0].period || '').slice(0, 10), ...counts };
    }
    console.log(`[analyst] live finnhub ${ticker} ratings ${result.status}`);
    return result;
  } catch {
    console.log(`[analyst] live finnhub ${ticker} ratings error`);
    return { status: 'error', source: 'finnhub' };
  }
}

async function fmpRatings(ticker, key) {
  if (!key) return { status: 'not_configured' };
  try {
    const url = new URL('https://financialmodelingprep.com/stable/grades-consensus');
    url.searchParams.set('symbol', ticker);
    url.searchParams.set('apikey', key);
    const { response, body } = await getJson(url, { headers: { Accept: 'application/json' } });
    const rows = asList(body);
    const failed = rows ? null : httpStatus(response, body);
    let result;
    if (failed) result = { status: failed, source: 'fmp' };
    else if (!rows?.[0]) result = { status: 'empty', source: 'fmp' };
    else {
      const counts = countFields(rows[0]);
      result = countsTotal(counts) === 0 ? { status: 'empty', source: 'fmp' } : { status: 'ok', source: 'fmp', asOf: '', ...counts };
    }
    console.log(`[analyst] live fmp ${ticker} ratings ${result.status}`);
    return result;
  } catch {
    console.log(`[analyst] live fmp ${ticker} ratings error`);
    return { status: 'error', source: 'fmp' };
  }
}

async function loadRatings(ticker) {
  const finnhub = await finnhubRatings(ticker, envValue('FINNHUB_API_KEY'));
  if (finnhub.status === 'ok') return finnhub;
  const fmp = await fmpRatings(ticker, envValue('FMP_API_KEY'));
  if (fmp.status === 'ok') return fmp;
  if (finnhub.status === 'not_configured') return fmp;
  if (fmp.status === 'empty' || fmp.status === 'plan_restricted') return fmp;
  if (finnhub.status === 'empty' && fmp.status === 'not_configured') return finnhub;
  return finnhub.status === 'empty' ? fmp : finnhub;
}

async function loadTargets(ticker) {
  const key = envValue('FMP_API_KEY');
  if (!key) return { status: 'not_configured', source: 'fmp' };
  try {
    const url = new URL('https://financialmodelingprep.com/stable/price-target-consensus');
    url.searchParams.set('symbol', ticker);
    url.searchParams.set('apikey', key);
    const { response, body } = await getJson(url, { headers: { Accept: 'application/json' } });
    const rows = asList(body);
    const failed = rows ? null : httpStatus(response, body);
    let result;
    if (failed) result = { status: failed, source: 'fmp' };
    else if (!rows?.[0]) result = { status: 'empty', source: 'fmp' };
    else {
      const high = positiveOrNull(rows[0].targetHigh);
      const average = positiveOrNull(rows[0].targetConsensus);
      const median = positiveOrNull(rows[0].targetMedian);
      const low = positiveOrNull(rows[0].targetLow);
      if (high == null && average == null && low == null) result = { status: 'empty', source: 'fmp' };
      else {
        result = { status: 'ok', source: 'fmp' };
        if (high != null) result.high = high;
        if (average != null) result.average = average;
        if (median != null) result.median = median;
        if (low != null) result.low = low;
      }
    }
    console.log(`[analyst] live fmp ${ticker} price-targets ${result.status}`);
    return result;
  } catch {
    console.log(`[analyst] live fmp ${ticker} price-targets error`);
    return { status: 'error', source: 'fmp' };
  }
}

function actionLabel(action) {
  const text = String(action || '').trim();
  const lower = text.toLowerCase();
  if (!lower) return '';
  if (lower.includes('upgrade')) return 'Upgraded';
  if (lower.includes('downgrade')) return 'Downgraded';
  if (lower.includes('maintain')) return 'Maintained';
  if (lower.includes('init')) return 'Initiated';
  if (lower.includes('reiterat')) return 'Reiterated';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

async function loadActions(ticker) {
  const key = envValue('FMP_API_KEY');
  if (!key) return { status: 'not_configured', source: 'fmp', rows: [] };
  try {
    const url = new URL('https://financialmodelingprep.com/stable/grades');
    url.searchParams.set('symbol', ticker);
    url.searchParams.set('apikey', key);
    const { response, body } = await getJson(url, { headers: { Accept: 'application/json' } });
    const list = asList(body);
    const failed = list ? null : httpStatus(response, body);
    if (failed) {
      console.log(`[analyst] live fmp ${ticker} actions ${failed}`);
      return { status: failed, source: 'fmp', rows: [] };
    }
    const rows = (list || [])
      .map((row) => ({
        date: String(row?.date || '').slice(0, 10),
        firm: String(row?.gradingCompany || '').trim(),
        previousGrade: String(row?.previousGrade || '').trim(),
        newGrade: String(row?.newGrade || '').trim(),
        action: actionLabel(row?.action),
      }))
      .filter((row) => row.date || row.firm)
      .sort((left, right) => right.date.localeCompare(left.date))
      .slice(0, 15);
    const result = rows.length ? { status: 'ok', source: 'fmp', rows } : { status: 'empty', source: 'fmp', rows: [] };
    console.log(`[analyst] live fmp ${ticker} actions ${result.status}`);
    return result;
  } catch {
    console.log(`[analyst] live fmp ${ticker} actions error`);
    return { status: 'error', source: 'fmp', rows: [] };
  }
}

function stamp(section) {
  return { ...section, fetchedAt: new Date().toISOString() };
}

function publish(section) {
  if (!section) return { status: 'error' };
  const { fetchedAt, ...rest } = section;
  return rest;
}

async function loadAnalyst(ticker) {
  const cached = readCache(ticker) || {};
  const ratings = sectionFresh(cached.ratings) ? cached.ratings : stamp(await loadRatings(ticker));
  const priceTargets = sectionFresh(cached.priceTargets) ? cached.priceTargets : stamp(await loadTargets(ticker));
  const actions = sectionFresh(cached.actions) ? cached.actions : stamp(await loadActions(ticker));
  const stored = {};
  for (const [key, section] of Object.entries({ ratings, priceTargets, actions })) {
    if (CACHEABLE.has(section.status)) stored[key] = section;
    else if (cached[key]) stored[key] = cached[key];
  }
  writeCache(ticker, stored);
  return {
    ticker,
    ratings: publish(ratings),
    priceTargets: publish(priceTargets),
    actions: publish(actions),
    fetchedAt: new Date().toISOString(),
  };
}

export function analystProxyPlugin() {
  return {
    name: 'quantext-analyst-proxy',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathOnly = req.url?.split('?')[0] || '';
        if (pathOnly !== '/api/analyst' || req.method !== 'GET') return next();
        const ticker = new URL(req.url, 'http://localhost').searchParams.get('ticker')?.trim().toUpperCase() || '';
        if (!TICKER.test(ticker)) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Ticker is required.' }));
          return;
        }
        const payload = await loadAnalyst(ticker);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify(payload));
      });
    },
  };
}
