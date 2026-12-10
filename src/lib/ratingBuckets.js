const BUY = new Set([
  'buy',
  'strong buy',
  'overweight',
  'outperform',
  'market outperform',
  'sector outperform',
  'positive',
  'accumulate',
  'add',
  'top pick',
  'conviction buy',
]);

const HOLD = new Set([
  'hold',
  'neutral',
  'equal weight',
  'market perform',
  'sector perform',
  'in line',
  'peer perform',
]);

const SELL = new Set([
  'sell',
  'strong sell',
  'underweight',
  'underperform',
  'reduce',
  'negative',
]);

const loggedUnknown = new Set();

export function normalizeGrade(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

function bucketOfToken(token) {
  if (BUY.has(token)) return 'buy';
  if (HOLD.has(token)) return 'hold';
  if (SELL.has(token)) return 'sell';
  return 'unknown';
}

function logUnknown(grade) {
  if (!grade || loggedUnknown.has(grade)) return;
  loggedUnknown.add(grade);
  if (import.meta.env?.DEV) console.info(`[ratings] unmapped grade: ${grade}`);
}

export function ratingBucket(grade) {
  const raw = String(grade || '').trim();
  if (!raw) return 'unknown';
  const parts = raw
    .split('/')
    .map((part) => normalizeGrade(part))
    .filter(Boolean);
  if (!parts.length) return 'unknown';
  const buckets = parts.map(bucketOfToken);
  const shared = buckets[0];
  if (shared !== 'unknown' && buckets.every((bucket) => bucket === shared)) return shared;
  logUnknown(raw);
  return 'unknown';
}

export function bucketWord(bucket) {
  if (bucket === 'buy') return 'Buy';
  if (bucket === 'hold') return 'Hold';
  if (bucket === 'sell') return 'Sell';
  return 'Unknown';
}

export function sameAsBucket(grade, bucket) {
  return normalizeGrade(grade) === bucket;
}
