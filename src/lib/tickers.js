export function normalizeTickers(raw) {
  if (!raw || typeof raw !== 'object') return [];
  return Object.values(raw)
    .filter((row) => row && row.ticker && row.cik_str != null)
    .map((row) => ({
      ticker: String(row.ticker).toUpperCase(),
      name: String(row.title || row.ticker),
      cik: String(row.cik_str).padStart(10, '0'),
    }));
}

export function searchTickers(list, query, limit = 8) {
  const q = query.trim().toLowerCase();
  if (!q || !list?.length) return [];

  const exact = [];
  const tickerPrefix = [];
  const nameStarts = [];
  const nameIncludes = [];

  for (const row of list) {
    const ticker = row.ticker.toLowerCase();
    const name = row.name.toLowerCase();
    if (ticker === q) exact.push(row);
    else if (ticker.startsWith(q)) tickerPrefix.push(row);
    else if (name.startsWith(q)) nameStarts.push(row);
    else if (name.includes(q)) nameIncludes.push(row);
  }

  return [...exact, ...tickerPrefix, ...nameStarts, ...nameIncludes].slice(0, limit);
}
