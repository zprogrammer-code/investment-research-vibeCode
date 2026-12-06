import { averageWindow, growthCagr } from './fundamentals.js';

export function normalizeSplits(splits) {
  return (splits || [])
    .map((split) => ({
      executionDate: split.executionDate || split.execution_date || '',
      splitFrom: Number(split.splitFrom ?? split.split_from),
      splitTo: Number(split.splitTo ?? split.split_to),
    }))
    .filter(
      (split) =>
        /^\d{4}-\d{2}-\d{2}$/.test(split.executionDate) &&
        split.splitFrom > 0 &&
        split.splitTo > 0 &&
        split.splitTo !== split.splitFrom,
    )
    .sort((a, b) => a.executionDate.localeCompare(b.executionDate));
}

// Periods before the execution date are scaled. A fact filed on or after that
// date is already the post-split comparative, so it is left as reported.
export function splitFactor(splits, periodEnd, filed = '') {
  if (!periodEnd) return 1;
  let factor = 1;
  for (const split of splits) {
    if (periodEnd >= split.executionDate) continue;
    if (filed && filed >= split.executionDate) continue;
    factor *= split.splitTo / split.splitFrom;
  }
  return factor;
}

function recompute(metric, points) {
  const sorted = points.filter((point) => Number.isFinite(point.value)).sort((a, b) => a.year - b.year);
  const latest = sorted.at(-1) || null;
  return {
    ...metric,
    points: sorted,
    chart: sorted.slice(-10),
    latest: latest ? latest.value : null,
    latestYear: latest ? latest.year : null,
    avg1: averageWindow(sorted, 1),
    avg5: averageWindow(sorted, 5),
    avg10: averageWindow(sorted, 10),
    cagr5: growthCagr(sorted, 5),
    cagr10: growthCagr(sorted, 10),
  };
}

function adjustPoints(points, splits, mode) {
  return points.map((point) => {
    const factor = splitFactor(splits, point.end, point.filed);
    if (factor === 1) return point;
    const value = mode === 'perShare' ? point.value / factor : point.value * factor;
    return { ...point, value, splitFactor: factor };
  });
}

function adjustTrailing(metric, splits, periodEnd) {
  if (metric.ttm == null) return metric;
  const factor = splitFactor(splits, metric.ttmEnd || periodEnd, '');
  if (factor === 1) return metric;
  if (metric.id === 'eps') return { ...metric, ttm: metric.ttm / factor };
  if (metric.id === 'shares') return { ...metric, ttm: metric.ttm * factor };
  return metric;
}

export function applySplitAdjustments(model, splits) {
  const list = normalizeSplits(splits);
  const metrics = model.metrics
    .map((metric) => {
      if (metric.id === 'eps') return recompute(metric, adjustPoints(metric.points, list, 'perShare'));
      if (metric.id === 'shares') return recompute(metric, adjustPoints(metric.points, list, 'shares'));
      return metric;
    })
    .map((metric) => adjustTrailing(metric, list, model.ttmEnd));
  const dilutedShares = model.dilutedShares
    ? recompute(model.dilutedShares, adjustPoints(model.dilutedShares.points, list, 'shares'))
    : null;
  return {
    ...model,
    metrics,
    dilutedShares,
    splits: list,
    splitWarning: '',
  };
}
