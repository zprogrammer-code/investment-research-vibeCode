const INTERIM_FORMS = new Set([
  '10-Q',
  '10-Q/A',
  '10-K',
  '10-K/A',
  '20-F',
  '20-F/A',
  '40-F',
  '40-F/A',
  '6-K',
  '6-K/A',
]);

function daysBetween(start, end) {
  const s = Date.parse(`${start}T00:00:00Z`);
  const e = Date.parse(`${end}T00:00:00Z`);
  if (Number.isNaN(s) || Number.isNaN(e)) return NaN;
  return (e - s) / 86400000;
}

function addDays(iso, days) {
  const date = new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86400000);
  return date.toISOString().slice(0, 10);
}

function findConcept(facts, tag) {
  return (
    facts?.facts?.['us-gaap']?.[tag] ||
    facts?.facts?.['ifrs-full']?.[tag] ||
    facts?.facts?.dei?.[tag] ||
    null
  );
}

function isSingleQuarter(row) {
  if (!row || !INTERIM_FORMS.has(row.form)) return false;
  if (!row.start || !row.end || !Number.isFinite(row.val)) return false;
  if (row.frame && /^CY\d{4}$/.test(row.frame)) return false;
  const days = daysBetween(row.start, row.end);
  return days >= 70 && days <= 110;
}

function preferQuarter(candidate, incumbent) {
  const candidateFiled = candidate.filed || '';
  const incumbentFiled = incumbent.filed || '';
  if (candidateFiled !== incumbentFiled) return candidateFiled > incumbentFiled;
  const candidateFrame = candidate.frame && /Q[1-4]/i.test(candidate.frame) ? 1 : 0;
  const incumbentFrame = incumbent.frame && /Q[1-4]/i.test(incumbent.frame) ? 1 : 0;
  return candidateFrame > incumbentFrame;
}

function quarterFacts(facts, tags, unit, { absolute = false } = {}) {
  const byEnd = new Map();
  for (const tag of tags) {
    const rows = findConcept(facts, tag)?.units?.[unit] || [];
    for (const row of rows) {
      if (!isSingleQuarter(row)) continue;
      const existing = byEnd.get(row.end);
      if (existing && existing.tag !== tag) continue;
      if (!existing || preferQuarter(row, existing)) {
        byEnd.set(row.end, {
          start: row.start,
          end: row.end,
          value: absolute ? Math.abs(row.val) : row.val,
          tag,
          filed: row.filed || '',
          frame: row.frame || '',
          form: row.form,
          derived: false,
        });
      }
    }
  }
  return [...byEnd.values()].sort((a, b) => a.end.localeCompare(b.end));
}

function residualIsAbsurd(kind, annual, quarters, q4) {
  if (!Number.isFinite(q4)) return true;
  const parts = [...quarters, q4];
  if (kind === 'revenue' || kind === 'capex') {
    if (!(annual > 0)) return true;
    if (parts.some((value) => !(value > 0))) return true;
    if (parts.some((value) => value > annual * 0.9)) return true;
    return false;
  }
  const annualScale = Math.max(Math.abs(annual), 1);
  if (Math.abs(q4) > annualScale * 2.5 && Math.abs(q4) > parts.slice(0, 3).reduce((sum, value) => sum + Math.abs(value), 0) * 2) {
    return true;
  }
  return false;
}

function deriveFourthQuarters(annualSeries, reportedQuarters, kind) {
  const annualEnds = new Set(annualSeries.map((point) => point.end));
  const derived = [];

  for (const year of annualSeries) {
    if (!year.start || !year.end || !Number.isFinite(year.value)) continue;
    const inside = reportedQuarters
      .filter((quarter) => quarter.end > year.start && quarter.end < year.end && quarter.start >= addDays(year.start, -3))
      .sort((a, b) => a.end.localeCompare(b.end));
    if (inside.length !== 3) continue;
    if (Math.abs(daysBetween(year.start, inside[0].start)) > 5) continue;
    let chained = true;
    for (let index = 1; index < inside.length; index += 1) {
      const gap = daysBetween(inside[index - 1].end, inside[index].start);
      if (gap < 1 || gap > 5) chained = false;
    }
    const q4Days = daysBetween(inside[2].end, year.end);
    if (!chained || q4Days < 70 || q4Days > 110) continue;
    const q4 = year.value - inside.reduce((sum, quarter) => sum + quarter.value, 0);
    if (residualIsAbsurd(kind, year.value, inside.map((quarter) => quarter.value), q4)) continue;
    derived.push({
      start: addDays(inside[2].end, 1),
      end: year.end,
      value: q4,
      tag: 'Q4 = annual − Q1 − Q2 − Q3',
      filed: year.filed || '',
      frame: '',
      form: year.form,
      derived: true,
    });
  }

  const standalone = reportedQuarters.filter((quarter) => !annualEnds.has(quarter.end));
  return [...standalone, ...derived].sort((a, b) => a.end.localeCompare(b.end));
}

function lastFour(quarters) {
  if (!quarters || quarters.length < 4) return null;
  const selected = [quarters[quarters.length - 1]];
  for (let index = quarters.length - 2; index >= 0 && selected.length < 4; index -= 1) {
    const gap = daysBetween(quarters[index].end, selected[0].end);
    if (gap < 70) continue;
    if (gap > 120) return null;
    selected.unshift(quarters[index]);
  }
  if (selected.length !== 4) return null;
  for (let index = 1; index < selected.length; index += 1) {
    const gap = daysBetween(selected[index - 1].end, selected[index].end);
    if (gap < 70 || gap > 120) return null;
  }
  return selected;
}

function sumFour(quarters, ends) {
  if (!ends || ends.length !== 4) return null;
  let total = 0;
  for (const end of ends) {
    const match = quarters.find((quarter) => quarter.end === end);
    if (!match || !Number.isFinite(match.value)) return null;
    total += match.value;
  }
  return total;
}

function instantAt(facts, tags, unit, end, { absolute = false } = {}) {
  let best = null;
  for (const tag of tags) {
    const rows = findConcept(facts, tag)?.units?.[unit] || [];
    for (const row of rows) {
      if (row.start || row.end !== end || !Number.isFinite(row.val)) continue;
      if (!INTERIM_FORMS.has(row.form)) continue;
      const candidate = {
        value: absolute ? Math.abs(row.val) : row.val,
        tag,
        filed: row.filed || '',
        end: row.end,
      };
      if (best && best.tag !== tag) continue;
      if (!best || candidate.filed > best.filed) best = candidate;
    }
  }
  return best;
}

function debtAt(facts, unit, end, tags) {
  const noncurrent = instantAt(facts, tags.noncurrent, unit, end);
  const current = instantAt(facts, tags.current, unit, end);
  const debtCurrent = instantAt(facts, tags.debtCurrent, unit, end);
  const longTerm = instantAt(facts, tags.longTerm, unit, end);
  if (noncurrent && current) return noncurrent.value + current.value;
  if (noncurrent && debtCurrent) return noncurrent.value + debtCurrent.value;
  if (longTerm && !current && debtCurrent) return longTerm.value + debtCurrent.value;
  if (longTerm) return longTerm.value;
  if (noncurrent) return noncurrent.value;
  if (debtCurrent) return debtCurrent.value;
  if (current) return current.value;
  return null;
}

const ANNUAL_FORMS = new Set(['10-K', '10-K/A', '20-F', '20-F/A', '40-F', '40-F/A']);

function periodsForTag(facts, tag, unit, absolute) {
  const rows = findConcept(facts, tag)?.units?.[unit] || [];
  const byPeriod = new Map();
  for (const row of rows) {
    if (!row.start || !row.end || !Number.isFinite(row.val) || !INTERIM_FORMS.has(row.form)) continue;
    const duration = daysBetween(row.start, row.end);
    if (!Number.isFinite(duration) || duration < 60 || duration > 400) continue;
    const candidate = {
      start: row.start,
      end: row.end,
      duration,
      value: absolute ? Math.abs(row.val) : row.val,
      tag,
      filed: row.filed || '',
      form: row.form,
    };
    const key = `${row.start}|${row.end}`;
    const existing = byPeriod.get(key);
    if (!existing || candidate.filed > existing.filed) byPeriod.set(key, candidate);
  }
  return [...byPeriod.values()];
}

function cashFlowTtmForTag(facts, tag, unit, absolute) {
  const periods = periodsForTag(facts, tag, unit, absolute);
  const annuals = periods
    .filter((period) => period.duration >= 300 && period.duration <= 400 && ANNUAL_FORMS.has(period.form))
    .sort((a, b) => a.end.localeCompare(b.end) || a.filed.localeCompare(b.filed));
  const annual = annuals.at(-1);
  if (!annual) return null;

  const latest = periods.reduce((best, period) => {
    if (!best || period.end > best.end) return period;
    if (period.end < best.end) return best;
    if (period.duration !== best.duration) return period.duration > best.duration ? period : best;
    return period.filed > best.filed ? period : best;
  }, null);

  if (
    latest &&
    latest.start === annual.start &&
    latest.end === annual.end &&
    latest.duration === annual.duration &&
    ANNUAL_FORMS.has(latest.form)
  ) {
    return { value: annual.value, end: annual.end, tag };
  }

  if (!latest || latest.start !== addDays(annual.end, 1) || latest.tag !== tag) return null;
  const priorEnd = addDays(annual.start, latest.duration);
  const prior = periods.find(
    (period) =>
      period.tag === tag &&
      period.start === annual.start &&
      period.duration === latest.duration &&
      period.end === priorEnd &&
      period.end > annual.start &&
      period.end < annual.end,
  );
  if (!prior) return null;

  const value = latest.value + annual.value - prior.value;
  if (!Number.isFinite(value)) return null;
  if (absolute && (!(latest.value > 0) || !(annual.value > 0) || !(prior.value > 0) || !(value > 0))) return null;
  if (absolute && prior.value > annual.value) return null;
  return { value, end: latest.end, tag };
}

function cashFlowTtm(facts, tags, unit, ttmEnd, absolute) {
  for (const tag of tags) {
    const result = cashFlowTtmForTag(facts, tag, unit, absolute);
    if (result && result.end === ttmEnd) return result.value;
  }
  return null;
}

function emptyTtm(metrics) {
  return {
    ttmEnd: null,
    metrics: metrics.map((item) => ({ ...item, ttm: null, ttmEnd: null })),
  };
}

export function applyTrailingTwelveMonths(model, facts, context) {
  const {
    moneyUnit,
    perShareUnit,
    shareUnit,
    revenue,
    cost,
    reportedGross,
    operatingIncome,
    netIncome,
    eps,
    tags,
  } = context;

  if (!moneyUnit) return emptyTtm(model.metrics);

  const revenueQuarters = deriveFourthQuarters(
    revenue,
    quarterFacts(facts, tags.revenue, moneyUnit),
    'revenue',
  );
  const four = lastFour(revenueQuarters);
  if (!four) return emptyTtm(model.metrics);

  const ends = four.map((quarter) => quarter.end);
  const ttmEnd = ends[3];
  const values = {};

  const flowSpecs = [
    ['revenue', revenue, tags.revenue, 'revenue', false],
    ['operatingIncome', operatingIncome, tags.operatingIncome, 'income', false],
    ['netIncome', netIncome, tags.netIncome, 'income', false],
  ];

  for (const [id, annualSeries, tagList, kind] of flowSpecs) {
    const quarters = deriveFourthQuarters(annualSeries, quarterFacts(facts, tagList, moneyUnit), kind);
    values[id] = sumFour(quarters, ends);
  }

  values.ocf = cashFlowTtm(facts, tags.ocf, moneyUnit, ttmEnd, false);
  values.capex = cashFlowTtm(facts, tags.capex, moneyUnit, ttmEnd, true);

  const reportedGrossQuarters = deriveFourthQuarters(
    reportedGross,
    quarterFacts(facts, tags.grossProfit, moneyUnit),
    'income',
  );
  let gross = sumFour(reportedGrossQuarters, ends);
  if (gross == null && values.revenue != null) {
    const costQuarters = deriveFourthQuarters(
      cost,
      quarterFacts(facts, tags.cost, moneyUnit),
      'income',
    );
    const costTtm = sumFour(costQuarters, ends);
    gross = costTtm == null ? null : values.revenue - costTtm;
  }
  values.grossProfit = gross;
  values.fcf =
    values.ocf == null || values.capex == null ? null : values.ocf - Math.abs(values.capex);

  const epsQuarters = perShareUnit
    ? deriveFourthQuarters(eps, quarterFacts(facts, tags.eps, perShareUnit), 'eps')
    : [];
  values.eps = sumFour(epsQuarters, ends);

  values.cash = instantAt(facts, tags.cash, moneyUnit, ttmEnd)?.value ?? null;
  values.shares = shareUnit ? instantAt(facts, tags.shares, shareUnit, ttmEnd)?.value ?? null : null;
  values.equity = instantAt(facts, tags.equity, moneyUnit, ttmEnd)?.value ?? null;
  values.debt = debtAt(facts, moneyUnit, ttmEnd, tags.debt);

  const ratio = (numerator, denominator) => {
    if (numerator == null || denominator == null || denominator === 0) return null;
    if (!Number.isFinite(numerator) || !Number.isFinite(denominator)) return null;
    return numerator / denominator;
  };
  values.grossMargin = ratio(values.grossProfit, values.revenue);
  values.operatingMargin = ratio(values.operatingIncome, values.revenue);
  values.netMargin = ratio(values.netIncome, values.revenue);
  values.fcfMargin = ratio(values.fcf, values.revenue);
  values.roe = ratio(values.netIncome, values.equity);

  return {
    ttmEnd,
    metrics: model.metrics.map((item) => ({
      ...item,
      ttm: Object.prototype.hasOwnProperty.call(values, item.id) ? values[item.id] : null,
      ttmEnd: values[item.id] == null ? null : ttmEnd,
    })),
  };
}

export function buildValuation(model, quote) {
  const unavailable = { status: 'unavailable' };
  if (!quote || !Number.isFinite(quote.price)) return unavailable;
  if (model.currency && model.currency !== 'USD') {
    return {
      status: 'mismatch',
      reason: `Price is in USD and the filings are in ${model.currency}, so valuation is n/a.`,
    };
  }

  const byId = new Map(model.metrics.map((item) => [item.id, item]));
  const shares = byId.get('shares')?.ttm;
  const netIncome = byId.get('netIncome')?.ttm;
  const eps = byId.get('eps')?.ttm;
  const fcf = byId.get('fcf')?.ttm;
  const revenue = byId.get('revenue')?.ttm;
  const ebit = byId.get('operatingIncome')?.ttm;
  const debt = byId.get('debt')?.ttm;
  const cash = byId.get('cash')?.ttm;
  const marketCap = Number.isFinite(shares) && shares > 0 ? quote.price * shares : null;

  const divide = (numerator, denominator) => {
    if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) return null;
    return numerator / denominator;
  };

  let pe = null;
  if (Number.isFinite(eps) && eps !== 0) pe = quote.price / eps;
  else if (marketCap != null) pe = divide(marketCap, netIncome);

  const enterpriseValue =
    marketCap == null || !Number.isFinite(debt) || !Number.isFinite(cash) ? null : marketCap + debt - cash;

  return {
    status: 'ok',
    marketCap,
    pe,
    pfcf: divide(marketCap, fcf),
    ps: Number.isFinite(revenue) && revenue > 0 ? divide(marketCap, revenue) : null,
    evEbit: divide(enterpriseValue, ebit),
    fcfYield: divide(fcf, marketCap),
    ttmEnd: model.ttmEnd,
  };
}
