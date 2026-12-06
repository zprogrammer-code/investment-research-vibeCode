import { applyTrailingTwelveMonths } from './ttm.js';

const ANNUAL_FORMS = new Set(['10-K', '10-K/A', '20-F', '20-F/A', '40-F', '40-F/A']);

const REVENUE_TAGS = [
  'RevenueFromContractWithCustomerExcludingAssessedTax',
  'RevenueFromContractWithCustomerIncludingAssessedTax',
  'Revenues',
  'SalesRevenueNet',
  'SalesRevenueGoodsNet',
  'Revenue',
];

const GROSS_PROFIT_TAGS = ['GrossProfit'];

const COST_TAGS = ['CostOfRevenue', 'CostOfGoodsAndServicesSold', 'CostOfGoodsSold'];

const OPERATING_INCOME_TAGS = ['OperatingIncomeLoss'];

const NET_INCOME_TAGS = ['NetIncomeLoss', 'ProfitLoss'];

const EPS_TAGS = ['EarningsPerShareDiluted'];

const OCF_TAGS = [
  'NetCashProvidedByUsedInOperatingActivities',
  'NetCashProvidedByUsedInOperatingActivitiesContinuingOperations',
];

const CAPEX_TAGS = [
  'PaymentsToAcquirePropertyPlantAndEquipment',
  'PaymentsToAcquireProductiveAssets',
];

const CASH_TAGS = [
  'CashAndCashEquivalentsAtCarryingValue',
  'CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents',
  'Cash',
];

const MARKETABLE_SECURITIES_TAGS = ['MarketableSecuritiesCurrent'];

const SHARES_TAGS = ['CommonStockSharesOutstanding', 'EntityCommonStockSharesOutstanding'];

const DILUTED_SHARE_TAGS = ['WeightedAverageNumberOfDilutedSharesOutstanding'];

const EQUITY_TAGS = [
  'StockholdersEquity',
  'StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest',
];

const NONCURRENT_DEBT_TAGS = ['LongTermDebtNoncurrent'];
const CURRENT_DEBT_TAGS = ['LongTermDebtCurrent'];
const DEBT_CURRENT_TAGS = ['DebtCurrent'];
const LONG_TERM_DEBT_TAGS = ['LongTermDebt'];
const SHORT_TERM_BORROWING_TAGS = ['ShortTermBorrowings'];
const COMMERCIAL_PAPER_TAGS = ['CommercialPaper'];
const LTD_AND_LEASE_TAGS = ['LongTermDebtAndCapitalLeaseObligations'];
const DEBT_AND_LEASE_TAGS = ['DebtAndCapitalLeaseObligations'];
const FINANCE_LEASE_TAGS = ['FinanceLeaseLiability'];

function daysBetween(start, end) {
  const s = Date.parse(`${start}T00:00:00Z`);
  const e = Date.parse(`${end}T00:00:00Z`);
  if (Number.isNaN(s) || Number.isNaN(e)) return NaN;
  return (e - s) / 86400000;
}

function isFullYearFlow(row) {
  if (!row || !ANNUAL_FORMS.has(row.form)) return false;
  if (row.fp && row.fp !== 'FY') return false;
  if (!row.start || !row.end || !Number.isFinite(row.val)) return false;
  if (row.frame && /Q[1-4]/i.test(row.frame)) return false;
  const days = daysBetween(row.start, row.end);
  return days >= 300 && days <= 400;
}

function isAnnualInstant(row) {
  if (!row || !ANNUAL_FORMS.has(row.form)) return false;
  if (row.start) return false;
  if (!row.end || !Number.isFinite(row.val)) return false;
  return true;
}

function findConcept(facts, tag) {
  return (
    facts?.facts?.['us-gaap']?.[tag] ||
    facts?.facts?.['ifrs-full']?.[tag] ||
    facts?.facts?.dei?.[tag] ||
    null
  );
}

function toPoint(row, tag, year) {
  return {
    year,
    value: row.val,
    end: row.end,
    form: row.form,
    filed: row.filed || '',
    frame: row.frame || '',
    start: row.start || '',
    tag,
  };
}

function preferRow(candidate, incumbent) {
  const candidateFiled = candidate.filed || '';
  const incumbentFiled = incumbent.filed || '';
  if (candidateFiled !== incumbentFiled) return candidateFiled > incumbentFiled;
  const candidateFrame = candidate.frame && /^CY\d{4}$/.test(candidate.frame) ? 1 : 0;
  const incumbentFrame = incumbent.frame && /^CY\d{4}$/.test(incumbent.frame) ? 1 : 0;
  if (candidateFrame !== incumbentFrame) return candidateFrame > incumbentFrame;
  if (candidate.start && incumbent.start) {
    const candidateDays = Math.abs(daysBetween(candidate.start, candidate.end) - 365);
    const incumbentDays = Math.abs(daysBetween(incumbent.start, incumbent.end) - 365);
    return candidateDays < incumbentDays;
  }
  return false;
}

function buildTaggedSeries(facts, tags, unit, mode, anchors) {
  const byYear = new Map();
  const endToYear = anchors
    ? new Map([...anchors.entries()].map(([year, end]) => [end, year]))
    : null;

  for (const tag of tags) {
    const concept = findConcept(facts, tag);
    const rows = concept?.units?.[unit] || [];
    for (const row of rows) {
      let year;
      if (mode === 'flow') {
        if (!isFullYearFlow(row)) continue;
        // companyfacts often stamps comparative columns with the filing's fy.
        // The period end date is the fiscal year.
        year = Number(String(row.end).slice(0, 4));
      } else {
        if (!isAnnualInstant(row) || !endToYear) continue;
        year = endToYear.get(row.end);
      }
      if (!year) continue;
      const existing = byYear.get(year);
      if (existing && existing.tag !== tag) continue;
      if (!existing || preferRow(row, existing)) {
        byYear.set(year, toPoint(row, tag, year));
      }
    }
  }

  return [...byYear.values()].sort((a, b) => a.year - b.year);
}

function unitsFor(facts, tags, mode) {
  const units = new Set();
  for (const tag of tags) {
    const concept = findConcept(facts, tag);
    for (const unit of Object.keys(concept?.units || {})) {
      if (mode === 'money' && unit.includes('/')) continue;
      if (mode === 'perShare' && !unit.endsWith('/shares')) continue;
      if (mode === 'shares' && unit !== 'shares') continue;
      units.add(unit);
    }
  }
  return [...units];
}

function yearCount(facts, tags, unit, mode) {
  const years = new Set();
  for (const tag of tags) {
    const concept = findConcept(facts, tag);
    const rows = concept?.units?.[unit] || [];
    for (const row of rows) {
      if (mode === 'flow' ? isFullYearFlow(row) : isAnnualInstant(row)) {
        years.add(Number(String(row.end).slice(0, 4)));
      }
    }
  }
  return years.size;
}

function pickUnit(facts, tags, mode) {
  const units = unitsFor(facts, tags, mode);
  if (!units.length) return null;
  const factMode = mode === 'shares' ? 'instant' : 'flow';
  const ranked = units
    .map((unit) => ({ unit, years: yearCount(facts, tags, unit, factMode) }))
    .sort((a, b) => {
      if (b.years !== a.years) return b.years - a.years;
      if (a.unit === 'USD' || a.unit === 'USD/shares') return -1;
      if (b.unit === 'USD' || b.unit === 'USD/shares') return 1;
      return a.unit.localeCompare(b.unit);
    });
  return ranked[0].years > 0 ? ranked[0].unit : null;
}

function byYear(series) {
  return new Map(series.map((point) => [point.year, point]));
}

function pointMeta(point) {
  return {
    end: point?.end || '',
    form: point?.form || '',
    filed: point?.filed || '',
  };
}

function namedPart(point, name) {
  if (!point || !Number.isFinite(point.value) || point.value === 0) return null;
  return { ...point, name };
}

function shortTermPart(borrowings, paper) {
  if (borrowings && Number.isFinite(borrowings.value) && borrowings.value !== 0) {
    return namedPart(borrowings, 'ShortTermBorrowings');
  }
  return namedPart(paper, 'CommercialPaper');
}

function sumParts(parts) {
  const present = parts.filter(Boolean);
  if (!present.length) return null;
  return {
    value: present.reduce((sum, part) => sum + part.value, 0),
    tag: present.map((part) => part.name).join(' + '),
    meta: pointMeta(present[0]),
  };
}

function combineDebt(series) {
  const lookup = Object.fromEntries(Object.entries(series).map(([key, points]) => [key, byYear(points)]));
  const years = new Set(Object.values(series).flatMap((points) => points.map((point) => point.year)));
  const points = [];

  for (const year of [...years].sort((a, b) => a - b)) {
    const noncurrent = lookup.noncurrent.get(year);
    const currentPortion = lookup.currentPortion.get(year);
    const debtCurrent = lookup.debtCurrent.get(year);
    const longTerm = lookup.longTerm.get(year);
    const leasesInDebt = lookup.ltdAndLeases.get(year);
    const debtAndLeases = lookup.debtAndLeases.get(year);
    const financeLease = lookup.financeLease.get(year);
    const shortTerm = shortTermPart(lookup.shortTerm.get(year), lookup.commercialPaper.get(year));
    let chosen = null;

    if (noncurrent && debtCurrent) {
      chosen = sumParts([
        namedPart(noncurrent, 'LongTermDebtNoncurrent'),
        namedPart(debtCurrent, 'DebtCurrent'),
      ]);
    } else if (noncurrent) {
      chosen = sumParts([
        namedPart(noncurrent, 'LongTermDebtNoncurrent'),
        namedPart(currentPortion, 'LongTermDebtCurrent'),
        shortTerm,
      ]);
    } else if (longTerm) {
      chosen = sumParts([namedPart(longTerm, 'LongTermDebt'), shortTerm]);
    } else if (leasesInDebt) {
      chosen = sumParts([
        namedPart(leasesInDebt, 'LongTermDebtAndCapitalLeaseObligations'),
        namedPart(debtCurrent, 'DebtCurrent'),
      ]);
    } else if (debtAndLeases) {
      chosen = sumParts([namedPart(debtAndLeases, 'DebtAndCapitalLeaseObligations')]);
    } else if (debtCurrent) {
      chosen = sumParts([namedPart(debtCurrent, 'DebtCurrent')]);
    } else if (currentPortion) {
      chosen = sumParts([namedPart(currentPortion, 'LongTermDebtCurrent')]);
    }

    if (
      chosen &&
      financeLease &&
      financeLease.value !== 0 &&
      !/Lease/i.test(chosen.tag) &&
      (debtAndLeases == null ||
        Math.abs(chosen.value + financeLease.value - debtAndLeases.value) <= Math.abs(chosen.value - debtAndLeases.value))
    ) {
      chosen = {
        value: chosen.value + financeLease.value,
        tag: `${chosen.tag} + FinanceLeaseLiability`,
        meta: chosen.meta,
      };
    }

    if (!chosen?.meta || !Number.isFinite(chosen.value)) continue;
    points.push({ year, value: chosen.value, tag: chosen.tag, ...chosen.meta, frame: '', start: '' });
  }

  return points;
}

function deriveGrossProfit(reported, revenue, cost) {
  const years = new Set([
    ...reported.map((point) => point.year),
    ...revenue.map((point) => point.year),
  ]);
  const reportedBy = byYear(reported);
  const revenueBy = byYear(revenue);
  const costBy = byYear(cost);
  const points = [];

  for (const year of [...years].sort((a, b) => a - b)) {
    const reportedPoint = reportedBy.get(year);
    if (reportedPoint) {
      points.push(reportedPoint);
      continue;
    }
    const revenuePoint = revenueBy.get(year);
    const costPoint = costBy.get(year);
    if (!revenuePoint || !costPoint) continue;
    points.push({
      ...pointMeta(revenuePoint),
      year,
      value: revenuePoint.value - costPoint.value,
      tag: `${revenuePoint.tag} − ${costPoint.tag}`,
      frame: '',
      start: revenuePoint.start || '',
      filed: revenuePoint.filed || '',
    });
  }

  return points;
}

function deriveFreeCashFlow(operatingCashFlow, capex) {
  const capexBy = byYear(capex);
  return operatingCashFlow
    .map((point) => {
      const capexPoint = capexBy.get(point.year);
      if (!capexPoint) return null;
      return {
        ...pointMeta(point),
        year: point.year,
        value: point.value - Math.abs(capexPoint.value),
        tag: `${point.tag} − ${capexPoint.tag}`,
        frame: '',
        start: point.start || '',
        filed: point.filed || '',
      };
    })
    .filter(Boolean);
}

function deriveRatio(numerator, denominator) {
  const denominatorBy = byYear(denominator);
  return numerator
    .map((point) => {
      const base = denominatorBy.get(point.year);
      if (!base || base.value === 0 || !Number.isFinite(point.value) || !Number.isFinite(base.value)) {
        return null;
      }
      return {
        year: point.year,
        value: point.value / base.value,
        end: point.end,
        form: point.form,
        filed: point.filed,
        frame: '',
        start: '',
        tag: 'ratio',
      };
    })
    .filter(Boolean);
}

export function averageWindow(series, years) {
  if (!series?.length || years < 1) return null;
  const latest = series[series.length - 1];
  let total = 0;
  const lookup = byYear(series);
  for (let year = latest.year - (years - 1); year <= latest.year; year += 1) {
    const point = lookup.get(year);
    if (!point || !Number.isFinite(point.value)) return null;
    total += point.value;
  }
  return total / years;
}

export function growthCagr(series, years) {
  if (!series?.length || years < 1) return null;
  const latest = series[series.length - 1];
  const start = byYear(series).get(latest.year - years);
  if (!start || !Number.isFinite(start.value) || !Number.isFinite(latest.value)) return null;
  if (start.value === 0) return null;
  const ratio = latest.value / start.value;
  if (!(ratio > 0)) return null;
  return ratio ** (1 / years) - 1;
}

function sourceLabel(points) {
  const tags = [...new Set(points.map((point) => point.tag).filter(Boolean))];
  return tags.join('; ');
}

function metric(id, label, kind, points, currency) {
  const sorted = [...points]
    .filter((point) => Number.isFinite(point.value))
    .sort((a, b) => a.year - b.year);
  const latestPoint = sorted.at(-1) || null;
  return {
    id,
    label,
    kind,
    currency,
    source: sourceLabel(sorted),
    points: sorted,
    chart: sorted.slice(-10),
    latest: latestPoint ? latestPoint.value : null,
    latestYear: latestPoint ? latestPoint.year : null,
    avg1: averageWindow(sorted, 1),
    avg5: averageWindow(sorted, 5),
    avg10: averageWindow(sorted, 10),
    cagr5: growthCagr(sorted, 5),
    cagr10: growthCagr(sorted, 10),
  };
}

function collectAnchors(seriesList) {
  const anchors = new Map();
  for (const series of seriesList) {
    for (const point of series) {
      if (point.end && !anchors.has(point.year)) anchors.set(point.year, point.end);
    }
  }
  return anchors;
}

function withCashAlternate(cash, carrying, marketable) {
  const filled = new Set(cash.map((point) => point.year));
  const marketableBy = byYear(marketable);
  const extra = [];
  for (const point of carrying) {
    if (filled.has(point.year)) continue;
    const securities = marketableBy.get(point.year);
    if (!securities) continue;
    extra.push({
      ...point,
      value: point.value + securities.value,
      tag: 'CashAndCashEquivalentsAtCarryingValue + MarketableSecuritiesCurrent',
    });
  }
  return [...cash, ...extra].sort((a, b) => a.year - b.year);
}

function absSeries(series) {
  return series.map((point) => ({ ...point, value: Math.abs(point.value) }));
}

function dominantForm(seriesList) {
  const counts = new Map();
  for (const series of seriesList) {
    const latest = series.at(-1);
    if (!latest?.form) continue;
    counts.set(latest.form, (counts.get(latest.form) || 0) + 1);
  }
  let best = '';
  let bestCount = -1;
  for (const [form, count] of counts) {
    if (count > bestCount) {
      best = form;
      bestCount = count;
    }
  }
  return best.replace(/\/A$/, '');
}

function formatFiscalYearEnd(iso) {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function moneyCurrency(unit) {
  if (!unit) return null;
  return unit.split('/')[0];
}

export function buildFundamentals(companyfacts, meta = {}) {
  const moneyUnit = pickUnit(
    companyfacts,
    [...REVENUE_TAGS, ...OPERATING_INCOME_TAGS, ...NET_INCOME_TAGS, ...OCF_TAGS],
    'money',
  );
  const perShareUnit = pickUnit(companyfacts, EPS_TAGS, 'perShare');
  const shareUnit = pickUnit(companyfacts, SHARES_TAGS, 'shares') || 'shares';

  const revenue = moneyUnit ? buildTaggedSeries(companyfacts, REVENUE_TAGS, moneyUnit, 'flow') : [];
  const reportedGross = moneyUnit
    ? buildTaggedSeries(companyfacts, GROSS_PROFIT_TAGS, moneyUnit, 'flow')
    : [];
  const cost = moneyUnit ? buildTaggedSeries(companyfacts, COST_TAGS, moneyUnit, 'flow') : [];
  const grossProfit = deriveGrossProfit(reportedGross, revenue, cost);
  const operatingIncome = moneyUnit
    ? buildTaggedSeries(companyfacts, OPERATING_INCOME_TAGS, moneyUnit, 'flow')
    : [];
  const netIncome = moneyUnit
    ? buildTaggedSeries(companyfacts, NET_INCOME_TAGS, moneyUnit, 'flow')
    : [];
  const eps = perShareUnit
    ? buildTaggedSeries(companyfacts, EPS_TAGS, perShareUnit, 'flow')
    : [];
  const operatingCashFlow = moneyUnit
    ? buildTaggedSeries(companyfacts, OCF_TAGS, moneyUnit, 'flow')
    : [];
  const capex = moneyUnit
    ? absSeries(buildTaggedSeries(companyfacts, CAPEX_TAGS, moneyUnit, 'flow'))
    : [];
  const freeCashFlow = deriveFreeCashFlow(operatingCashFlow, capex);

  const anchors = collectAnchors([
    revenue,
    grossProfit,
    operatingIncome,
    netIncome,
    operatingCashFlow,
    capex,
  ]);

  const cash = moneyUnit
    ? withCashAlternate(
        buildTaggedSeries(companyfacts, CASH_TAGS, moneyUnit, 'instant', anchors),
        buildTaggedSeries(companyfacts, ['CashAndCashEquivalentsAtCarryingValue'], moneyUnit, 'instant', anchors),
        buildTaggedSeries(companyfacts, MARKETABLE_SECURITIES_TAGS, moneyUnit, 'instant', anchors),
      )
    : [];
  const shares = buildTaggedSeries(companyfacts, SHARES_TAGS, shareUnit, 'instant', anchors);
  const dilutedUnit = pickUnit(companyfacts, DILUTED_SHARE_TAGS, 'shares') || 'shares';
  const dilutedShares = buildTaggedSeries(companyfacts, DILUTED_SHARE_TAGS, dilutedUnit, 'flow');
  const equity = moneyUnit
    ? buildTaggedSeries(companyfacts, EQUITY_TAGS, moneyUnit, 'instant', anchors)
    : [];
  const debt = moneyUnit
    ? combineDebt({
        noncurrent: buildTaggedSeries(companyfacts, NONCURRENT_DEBT_TAGS, moneyUnit, 'instant', anchors),
        currentPortion: buildTaggedSeries(companyfacts, CURRENT_DEBT_TAGS, moneyUnit, 'instant', anchors),
        debtCurrent: buildTaggedSeries(companyfacts, DEBT_CURRENT_TAGS, moneyUnit, 'instant', anchors),
        longTerm: buildTaggedSeries(companyfacts, LONG_TERM_DEBT_TAGS, moneyUnit, 'instant', anchors),
        shortTerm: buildTaggedSeries(companyfacts, SHORT_TERM_BORROWING_TAGS, moneyUnit, 'instant', anchors),
        commercialPaper: buildTaggedSeries(companyfacts, COMMERCIAL_PAPER_TAGS, moneyUnit, 'instant', anchors),
        ltdAndLeases: buildTaggedSeries(companyfacts, LTD_AND_LEASE_TAGS, moneyUnit, 'instant', anchors),
        debtAndLeases: buildTaggedSeries(companyfacts, DEBT_AND_LEASE_TAGS, moneyUnit, 'instant', anchors),
        financeLease: buildTaggedSeries(companyfacts, FINANCE_LEASE_TAGS, moneyUnit, 'instant', anchors),
      })
    : [];

  const currency = moneyCurrency(moneyUnit);
  const grossMargin = deriveRatio(grossProfit, revenue);
  const operatingMargin = deriveRatio(operatingIncome, revenue);
  const netMargin = deriveRatio(netIncome, revenue);
  const fcfMargin = deriveRatio(freeCashFlow, revenue);
  const roe = deriveRatio(netIncome, equity);

  const flowForForm = [revenue, operatingIncome, netIncome, operatingCashFlow];
  const latestEnd = revenue.at(-1)?.end || operatingIncome.at(-1)?.end || netIncome.at(-1)?.end || null;

  const draft = {
    entityName: companyfacts?.entityName || meta.name || meta.ticker || 'Unknown company',
    ticker: meta.ticker || '',
    name: meta.name || companyfacts?.entityName || '',
    cik: meta.cik || '',
    currency,
    fiscalYearEnd: formatFiscalYearEnd(latestEnd),
    fiscalYearEndIso: latestEnd,
    latestFiscalYear: revenue.at(-1)?.year || operatingIncome.at(-1)?.year || null,
    annualForm: dominantForm(flowForForm),
    ttmEnd: null,
    dilutedShares: metric('dilutedShares', 'Diluted weighted-average shares', 'shares', dilutedShares, null),
    splits: [],
    splitWarning: '',
    shareFlags: [],
    metrics: [
      metric('revenue', 'Revenue', 'money', revenue, currency),
      metric('grossProfit', 'Gross profit', 'money', grossProfit, currency),
      metric('operatingIncome', 'Operating income', 'money', operatingIncome, currency),
      metric('netIncome', 'Net income', 'money', netIncome, currency),
      metric('eps', 'EPS diluted', 'perShare', eps, moneyCurrency(perShareUnit)),
      metric('ocf', 'Operating cash flow', 'money', operatingCashFlow, currency),
      metric('capex', 'Capex', 'money', capex, currency),
      metric('fcf', 'Free cash flow', 'money', freeCashFlow, currency),
      metric('debt', 'Total debt', 'money', debt, currency),
      metric('cash', 'Cash', 'money', cash, currency),
      metric('shares', 'Shares outstanding', 'shares', shares, null),
      metric('equity', "Stockholders' equity", 'money', equity, currency),
      metric('grossMargin', 'Gross margin', 'percent', grossMargin, null),
      metric('operatingMargin', 'Operating margin', 'percent', operatingMargin, null),
      metric('netMargin', 'Net margin', 'percent', netMargin, null),
      metric('fcfMargin', 'FCF margin', 'percent', fcfMargin, null),
      metric('roe', 'ROE', 'percent', roe, null),
    ],
  };

  const trailing = applyTrailingTwelveMonths(draft, companyfacts, {
    moneyUnit,
    perShareUnit,
    shareUnit,
    revenue,
    cost,
    reportedGross,
    operatingIncome,
    netIncome,
    eps,
    operatingCashFlow,
    capex,
    tags: {
      revenue: REVENUE_TAGS,
      grossProfit: GROSS_PROFIT_TAGS,
      cost: COST_TAGS,
      operatingIncome: OPERATING_INCOME_TAGS,
      netIncome: NET_INCOME_TAGS,
      eps: EPS_TAGS,
      ocf: OCF_TAGS,
      capex: CAPEX_TAGS,
      cash: CASH_TAGS,
      shares: SHARES_TAGS,
      equity: EQUITY_TAGS,
      debt: {
        noncurrent: NONCURRENT_DEBT_TAGS,
        current: CURRENT_DEBT_TAGS,
        debtCurrent: DEBT_CURRENT_TAGS,
        longTerm: LONG_TERM_DEBT_TAGS,
      },
    },
  });

  return {
    ...draft,
    ttmEnd: trailing.ttmEnd,
    metrics: trailing.metrics,
  };
}
