const HISTORY_KEYS = ['pe', 'pfcf', 'ps', 'evEbit', 'fcfYield'];

function divide(numerator, denominator) {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) return null;
  return numerator / denominator;
}

function valueInYear(metric, year) {
  const point = metric?.points?.find((item) => item.year === year);
  return point && Number.isFinite(point.value) ? point.value : null;
}

export function fiscalYearEnds(model) {
  const revenue = model.metrics?.find((item) => item.id === 'revenue');
  const fallback = model.metrics?.find((item) => item.id === 'netIncome');
  const points = revenue?.points?.length ? revenue.points : fallback?.points || [];
  return points.slice(-10).map((point) => point.end).filter(Boolean);
}

function yearRow(model, point, close) {
  const price = close?.status === 'ok' && Number.isFinite(close.price) ? close.price : null;
  const byId = new Map(model.metrics.map((item) => [item.id, item]));
  const shares = valueInYear(model.dilutedShares, point.year);
  const eps = valueInYear(byId.get('eps'), point.year);
  const netIncome = valueInYear(byId.get('netIncome'), point.year);
  const fcf = valueInYear(byId.get('fcf'), point.year);
  const revenue = valueInYear(byId.get('revenue'), point.year);
  const ebit = valueInYear(byId.get('operatingIncome'), point.year);
  const debt = valueInYear(byId.get('debt'), point.year);
  const cash = valueInYear(byId.get('cash'), point.year);
  const marketCap = Number.isFinite(price) && Number.isFinite(shares) && shares > 0 ? price * shares : null;

  let pe = null;
  if (Number.isFinite(price) && Number.isFinite(eps) && eps !== 0) pe = price / eps;
  else if (marketCap != null) pe = divide(marketCap, netIncome);

  const enterpriseValue =
    marketCap == null || !Number.isFinite(debt) || !Number.isFinite(cash) ? null : marketCap + debt - cash;

  return {
    year: point.year,
    end: point.end,
    price,
    tradedOn: close?.tradedOn || null,
    priceStatus: price == null ? close?.status || 'missing' : 'ok',
    marketCap,
    pe,
    pfcf: divide(marketCap, fcf),
    ps: Number.isFinite(revenue) && revenue > 0 ? divide(marketCap, revenue) : null,
    evEbit: divide(enterpriseValue, ebit),
    fcfYield: divide(fcf, marketCap),
  };
}

function windowAverage(rows, key, years) {
  if (!rows.length) return null;
  const latest = rows[rows.length - 1].year;
  const lookup = new Map(rows.map((row) => [row.year, row[key]]));
  let total = 0;
  for (let year = latest - (years - 1); year <= latest; year += 1) {
    const value = lookup.get(year);
    if (!Number.isFinite(value)) return null;
    total += value;
  }
  return total / years;
}

function coverage(rows, key) {
  const available = rows.filter((row) => Number.isFinite(row[key]));
  return {
    count: available.length,
    fromYear: available[0]?.year ?? null,
    toYear: available.at(-1)?.year ?? null,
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
      historyLimited: false,
    };
  }

  const revenue = model.metrics.find((item) => item.id === 'revenue');
  const points = (revenue?.points || []).slice(-10);
  const closes = new Map((payload?.closes || []).map((row) => [row.date, row]));
  const rows = points.map((point) => yearRow(model, point, closes.get(point.end)));
  const averages = {};
  for (const key of HISTORY_KEYS) {
    averages[key] = {
      avg5: windowAverage(rows, key, 5),
      avg10: windowAverage(rows, key, 10),
      ...coverage(rows, key),
    };
  }
  return {
    status: 'ok',
    rows,
    averages,
    historyFrom: payload?.historyFrom || null,
    historyLimited: Boolean(payload?.historyLimited),
  };
}

export function versusAverage(current, average) {
  if (!Number.isFinite(current) || !Number.isFinite(average) || average === 0) return null;
  return (current - average) / average;
}
