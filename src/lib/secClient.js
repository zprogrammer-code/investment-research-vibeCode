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

export async function fetchCompanyFacts(cik) {
  const padded = String(cik).padStart(10, '0');
  const response = await fetch(`/api/sec/companyfacts/${padded}`);
  if (!response.ok) {
    throw new Error(`SEC company facts failed (${response.status})`);
  }
  return response.json();
}
