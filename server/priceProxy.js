import fs from 'node:fs';
import path from 'node:path';

const CACHE_DIR = path.resolve('server/cache/tiingo');
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function tiingoKey() {
  if (process.env.TIINGO_API_KEY) return process.env.TIINGO_API_KEY.trim();
  try {
    const envPath = path.resolve('src/pages/.env');
    const line = fs
      .readFileSync(envPath, 'utf8')
      .split(/\r?\n/)
      .find((entry) => entry.startsWith('TIINGO_API_KEY='));
    return line ? line.slice('TIINGO_API_KEY='.length).trim() : '';
  } catch {
    return '';
  }
}

function isoDay(date) {
  return date.toISOString().slice(0, 10);
}

function rangeEndingToday() {
  const end = new Date();
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
  start.setUTCMonth(start.getUTCMonth() - 126);
  return { startDate: isoDay(start), endDate: isoDay(end) };
}

function cachePath(ticker) {
  return path.join(CACHE_DIR, `${ticker}.json`);
}

function readCache(ticker, startDate, endDate) {
  try {
    const payload = JSON.parse(fs.readFileSync(cachePath(ticker), 'utf8'));
    const age = Date.now() - Date.parse(payload.fetchedAt);
    if (!Number.isFinite(age) || age < 0 || age >= CACHE_TTL_MS) return null;
    if (payload.startDate > startDate || payload.endDate < endDate) return null;
    if (!Array.isArray(payload.prices)) return null;
    return payload;
  } catch {
    return null;
  }
}

function writeCache(payload) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(cachePath(payload.ticker), JSON.stringify(payload));
}

function normalizePrices(rows) {
  return (Array.isArray(rows) ? rows : [])
    .map((row) => ({
      date: String(row.date || '').slice(0, 10),
      close: Number(row.close),
      splitFactor: Number(row.splitFactor),
    }))
    .filter((row) => /^\d{4}-\d{2}-\d{2}$/.test(row.date) && Number.isFinite(row.close));
}

async function loadPrices(ticker) {
  const { startDate, endDate } = rangeEndingToday();
  const cached = readCache(ticker, startDate, endDate);
  if (cached) {
    return {
      ticker,
      startDate: cached.startDate,
      endDate: cached.endDate,
      prices: cached.prices,
      cache: 'HIT',
      liveCall: false,
    };
  }

  const key = tiingoKey();
  if (!key) {
    const error = new Error('price history unavailable');
    error.status = 503;
    throw error;
  }

  const url = new URL(`https://api.tiingo.com/tiingo/daily/${encodeURIComponent(ticker)}/prices`);
  url.searchParams.set('startDate', startDate);
  url.searchParams.set('endDate', endDate);
  url.searchParams.set('token', key);
  console.log(`[tiingo] live ${ticker} ${startDate} ${endDate}`);
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  const body = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(body)) {
    const error = new Error('price history unavailable');
    error.status = response.status === 404 ? 404 : 502;
    throw error;
  }

  const payload = {
    ticker,
    startDate,
    endDate,
    fetchedAt: new Date().toISOString(),
    prices: normalizePrices(body),
  };
  writeCache(payload);
  return { ...payload, cache: 'MISS', liveCall: true };
}

export function priceProxyPlugin() {
  return {
    name: 'quantext-price-proxy',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const match = req.url?.split('?')[0].match(/^\/api\/tiingo\/prices\/([A-Za-z][A-Za-z0-9.]{0,9})$/);
        if (!match) return next();
        try {
          const payload = await loadPrices(match[1].toUpperCase());
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('X-Quantext-Cache', payload.cache);
          res.end(JSON.stringify(payload));
        } catch (error) {
          res.statusCode = error.status || 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'price history unavailable' }));
        }
      });
    },
  };
}
