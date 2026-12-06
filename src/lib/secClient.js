import { normalizeTickers } from './tickers.js';

export async function fetchCompanyTickers() {
  const response = await fetch('/api/sec/company-tickers');
  if (!response.ok) {
    throw new Error(`SEC ticker list failed (${response.status})`);
  }
  const raw = await response.json();
  return normalizeTickers(raw);
}

export async function fetchQuote(ticker) {
  const response = await fetch(`/api/polygon/quote/${encodeURIComponent(ticker)}`);
  if (!response.ok) {
    throw new Error('price unavailable');
  }
  const quote = await response.json();
  if (!quote || !Number.isFinite(quote.price)) {
    throw new Error('price unavailable');
  }
  return quote;
}

export async function fetchSplits(ticker) {
  const response = await fetch(`/api/polygon/splits/${encodeURIComponent(ticker)}`);
  if (!response.ok) {
    throw new Error('splits unavailable');
  }
  const body = await response.json();
  if (!body || !Array.isArray(body.splits)) {
    throw new Error('splits unavailable');
  }
  return body.splits;
}

export async function fetchDailyPrices(ticker) {
  const response = await fetch(`/api/tiingo/prices/${encodeURIComponent(ticker)}`);
  if (!response.ok) {
    throw new Error('price history unavailable');
  }
  const body = await response.json();
  if (!body || !Array.isArray(body.prices)) {
    throw new Error('price history unavailable');
  }
  return body;
}

export async function fetchYearEndCloses(ticker, dates) {
  const list = (dates || []).filter(Boolean).join(',');
  const response = await fetch(
    `/api/polygon/closes/${encodeURIComponent(ticker)}?dates=${encodeURIComponent(list)}`,
  );
  if (!response.ok) {
    throw new Error('year-end prices unavailable');
  }
  const body = await response.json();
  if (!body || !Array.isArray(body.closes)) {
    throw new Error('year-end prices unavailable');
  }
  return body;
}

export async function fetchFilings(cik) {
  const padded = String(cik).padStart(10, '0');
  const response = await fetch(`/api/sec/filings/${padded}`);
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(body?.error || `SEC filings failed (${response.status})`);
  }
  return body;
}

export async function fetchCachedSummaries(cik) {
  const padded = String(cik).padStart(10, '0');
  const response = await fetch(`/api/gemini/summaries/${padded}`);
  const body = await response.json().catch(() => null);
  if (!response.ok) return [];
  return Array.isArray(body?.summaries) ? body.summaries : [];
}

export async function fetchGeminiConfig() {
  const response = await fetch('/api/gemini/config');
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.defaultModel) return { defaultModel: 'gemini-flash-latest', models: ['gemini-flash-latest', 'gemini-pro-latest'] };
  return body;
}

export async function summarizeFiling(filing, { model, regenerate = false } = {}) {
  const response = await fetch('/api/gemini/summarize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cik: filing.cik,
      accessionNumber: filing.accessionNumber,
      primaryDocument: filing.primaryDocument,
      form: filing.form,
      filingDate: filing.filingDate,
      reportDate: filing.reportDate,
      items: filing.items || '',
      model,
      regenerate,
    }),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(body?.error || 'Gemini request failed.');
  }
  return body;
}

export async function fetchCompanyFacts(cik) {
  const padded = String(cik).padStart(10, '0');
  const response = await fetch(`/api/sec/companyfacts/${padded}`);
  if (!response.ok) {
    throw new Error(`SEC company facts failed (${response.status})`);
  }
  return response.json();
}
