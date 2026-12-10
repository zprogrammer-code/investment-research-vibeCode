import { splitFactor } from './splits.js';

const HISTORY_KEYS = ['pe', 'pfcf', 'ps', 'evEbit', 'fcfYield'];
const DROP_NONPOSITIVE = new Set(['pe', 'pfcf', 'evEbit']);

function divide(numerator, denominator) {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) return null;
  const value = numerator / denominator;
  return Number.isFinite(value) ? value : null;
}

function pointInYear(metric, year) {
  return metric?.points?.find((item) => item.year === year) || null;
}

function daysBetween(left, right) {
  const start = Date.parse(`${left}T00:00:00Z`);
  const end = Date.parse(`${right}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return Infinity;
  return Math.abs(end - start) / 86400000;
}

function shiftDay(iso, days) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function fiscalYearEnds(model) {
  const revenue = model.metrics?.find((item) => item.id === 'revenue');
  const fallback = model.metrics?.find((item) => item.id === 'netIncome');
  const points = revenue?.points?.length ? revenue.points : fallback?.points || [];
  return points.slice(-10).map((point) => point.end).filter(Boolean);
}

function closeForYear(prices, fiscalEnd, splits) {
  const earliest = shiftDay(fiscalEnd, -5);
  const bar = (prices || [])
    .filter((row) => row.date <= fiscalEnd && row.date >= earliest && Number.isFinite(row.close))
    .sort((a, b) => a.date.localeCompare(b.date))
    .at(-1);
  if (!bar) return { price: null, tradedOn: null, priceStatus: 'empty', priceSplitFactor: null };
  const factor = splitFactor(splits, bar.date, '');
  const price = factor > 0 ? bar.close / factor : null;
  return {
    price: Number.isFinite(price) ? price : null,
    tradedOn: bar.date,
    priceStatus: Number.isFinite(price) ? 'ok' : 'empty',
    priceSplitFactor: factor,
  };
}

export function splitDateWarning(splits, prices, startDate, endDate) {
  const inWindow = (date) => (!startDate || date >= startDate) && (!endDate || date <= endDate);
  const ours = (splits || []).map((split) => split.executionDate).filter(inWindow);
  const theirs = [
    ...new Set(
      (prices || [])
        .filter((row) => inWindow(row.date) && Number.isFinite(row.splitFactor) && Math.abs(row.splitFactor - 1) > 1e-8)
        .map((row) => row.date),
    ),
  ];
  const near = (date, dates) => dates.some((other) => daysBetween(date, other) <= 5);
  const missingOnTiingo = ours.filter((date) => !near(date, theirs));
  const missingLocally = theirs.filter((date) => !near(date, ours));
  if (!missingOnTiingo.length && !missingLocally.length) return '';
  const parts = [];
  if (missingLocally.length) {
    parts.push(`Tiingo records a split factor on ${missingLocally.join(', ')} that is not in our split list`);
  }
  if (missingOnTiingo.length) {
    parts.push(`Our split on ${missingOnTiingo.join(', ')} has no matching Tiingo split factor`);
  }
  return `${parts.join('. ')}.`;
}

function yearRow(model, point, close) {
  const byId = new Map(model.metrics.map((item) => [item.id, item]));
  const sharePoint = pointInYear(model.dilutedShares, point.year);
  const shares = sharePoint && Number.isFinite(sharePoint.value) ? sharePoint.value : null;
  const eps = pointInYear(byId.get('eps'), point.year)?.value ?? null;
  const netIncome = pointInYear(byId.get('netIncome'), point.year)?.value ?? null;
  const fcf = pointInYear(byId.get('fcf'), point.year)?.value ?? null;
  const revenue = pointInYear(byId.get('revenue'), point.year)?.value ?? null;
  const ebit = pointInYear(byId.get('operatingIncome'), point.year)?.value ?? null;
  const debtPoint = pointInYear(byId.get('debt'), point.year);
  const cashPoint = pointInYear(byId.get('cash'), point.year);
  const debt = debtPoint && Number.isFinite(debtPoint.value) ? debtPoint.value : null;
  const cash = cashPoint && Number.isFinite(cashPoint.value) ? cashPoint.value : null;
  const price = close.price;
  const marketCap = Number.isFinite(price) && Number.isFinite(shares) && shares > 0 ? price * shares : null;

  let pe = null;
  if (Number.isFinite(price) && Number.isFinite(eps) && eps !== 0) pe = divide(price, eps);
  else if (marketCap != null) pe = divide(marketCap, netIncome);

  const enterpriseValue =
    marketCap == null || !Number.isFinite(debt) || !Number.isFinite(cash) ? null : marketCap + debt - cash;

  const row = {
    year: point.year,
    end: point.end,
    price,
    tradedOn: close.tradedOn,
    priceStatus: close.priceStatus,
    priceSplitFactor: close.priceSplitFactor,
    marketCap,
    shares,
    sharesImplied: Boolean(sharePoint?.implied),
    debt: Number.isFinite(debt) ? debt : null,
    debtTag: debtPoint?.tag || '',
    cash: Number.isFinite(cash) ? cash : null,
    cashTag: cashPoint?.tag || '',
    pe,
    pfcf: divide(marketCap, fcf),
    ps: Number.isFinite(revenue) && revenue > 0 ? divide(marketCap, revenue) : null,
    evEbit: divide(enterpriseValue, ebit),
    fcfYield: divide(fcf, marketCap),
  };
  row.excluded = ['pe', 'pfcf', 'evEbit'].filter((key) => Number.isFinite(row[key]) && row[key] < 0);
  return row;
}

function windowValues(rows, key, years) {
  if (!rows.length) return [];
  const latest = rows[rows.length - 1].year;
  const lookup = new Map(rows.map((row) => [row.year, row[key]]));
  const values = [];
  for (let year = latest - (years - 1); year <= latest; year += 1) {
    const value = lookup.get(year);
    if (!Number.isFinite(value)) continue;
    if (DROP_NONPOSITIVE.has(key) && value <= 0) continue;
    values.push(value);
  }
  return values;
}

function mean(values) {
  if (!values.length) return null;
  const total = values.reduce((sum, value) => sum + value, 0);
  const average = total / values.length;
  return Number.isFinite(average) ? average : null;
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const value = sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  return Number.isFinite(value) ? value : null;
}

function summarize(rows, key, years) {
  const values = windowValues(rows, key, years);
  return {
    mean: mean(values),
    median: median(values),
    count: values.length,
  };
}

export function buildValuationHistory(model, payload) {
  if (model.currency && model.currency !== 'USD') {
    return {
      status: 'mismatch',
      reason: `Price is in USD and the filings are in ${model.currency}, so valuation is n/a.`,
      rows: [],
      averages: {},
      historyFrom: null,
      historyTo: null,
      splitWarning: '',
    };
  }

  const revenue = model.metrics.find((item) => item.id === 'revenue');
  const points = (revenue?.points || []).slice(-10);
  const prices = payload?.prices || [];
  const rows = points.map((point) => yearRow(model, point, closeForYear(prices, point.end, model.splits)));
  const averages = {};
  for (const key of HISTORY_KEYS) {
    averages[key] = {
      five: summarize(rows, key, 5),
      ten: summarize(rows, key, 10),
    };
  }
  const dated = prices.map((row) => row.date).filter(Boolean).sort();
  return {
    status: 'ok',
    rows,
    averages,
    historyFrom: payload?.startDate || dated[0] || null,
    historyTo: payload?.endDate || dated.at(-1) || null,
    lastTradeDate: dated.at(-1) || null,
    cache: payload?.cache || null,
    liveCall: Boolean(payload?.liveCall),
    splitWarning: splitDateWarning(model.splits, prices, payload?.startDate, payload?.endDate),
  };
}

export function versusAverage(current, average) {
  if (!Number.isFinite(current) || !Number.isFinite(average) || average === 0) return null;
  const value = (current - average) / average;
  return Number.isFinite(value) ? value : null;
}
