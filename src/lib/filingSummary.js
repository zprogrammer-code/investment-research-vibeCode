export const ITEM_LABELS = {
  '1.01': 'Material agreement',
  '2.02': 'Earnings release',
  '2.03': 'New debt / debt offering',
  '3.03': "Change to shareholders' rights",
  '5.02': 'Leadership or board change',
  '5.03': 'Bylaw or fiscal-year change',
  '5.07': 'Shareholder vote',
  '7.01': 'Reg FD disclosure',
  '8.01': 'Other events',
  '9.01': 'Exhibits',
};

export const EVENT_FILTERS = [
  { code: '2.02', label: 'Earnings' },
  { code: '1.01', label: 'Material agreement' },
  { code: '2.03', label: 'New debt / debt offering' },
  { code: '3.03', label: "Change to shareholders' rights" },
  { code: '5.02', label: 'Leadership or board change' },
  { code: '5.03', label: 'Bylaw or fiscal-year change' },
  { code: '5.07', label: 'Shareholder vote' },
  { code: '7.01', label: 'Reg FD disclosure' },
  { code: '8.01', label: 'Other events' },
  { code: '9.01', label: 'Exhibits' },
];

export function parseItemCodes(items) {
  return String(items || '')
    .split(',')
    .map((part) => part.match(/(\d+\.\d+)/)?.[1] || '')
    .filter(Boolean);
}

export function visibleItemCodes(items) {
  const codes = parseItemCodes(items);
  const others = codes.filter((code) => code !== '9.01');
  return others.length ? others : codes;
}

export function itemLabel(code) {
  return ITEM_LABELS[code] || code;
}

export function formatMoney(value, currency = 'USD') {
  if (!Number.isFinite(value)) return '';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  const symbol = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
  const suffix = currency && !['USD', 'EUR', 'GBP'].includes(currency) ? ` ${currency}` : '';
  const mark = suffix ? '' : symbol;
  if (abs >= 1e9) return `${sign}${mark}${(abs / 1e9).toFixed(2)}B${suffix}`;
  if (abs >= 1e6) return `${sign}${mark}${(abs / 1e6).toFixed(1)}M${suffix}`;
  if (abs >= 1e3) return `${sign}${mark}${Math.round(abs).toLocaleString('en-US')}${suffix}`;
  return `${sign}${mark}${abs.toFixed(2)}${suffix}`;
}

export function formatEps(value) {
  if (!Number.isFinite(value)) return '';
  const sign = value < 0 ? '-' : '';
  return `${sign}$${Math.abs(value).toFixed(2)}`;
}

export function formatYoy(value) {
  if (!Number.isFinite(value)) return '';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}% YoY`;
}
