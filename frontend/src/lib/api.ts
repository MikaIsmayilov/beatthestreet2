const BASE = import.meta.env.DEV ? "" : "";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || res.statusText);
  }
  return res.json();
}

export interface Quote {
  ticker: string;
  price: number | null;
  chg_pct: number | null;
}

export interface PredictionResult {
  ticker: string;
  matched_query: string | null;
  company: {
    name: string;
    sector: string;
    market_cap: number | null;
    current_price: number | null;
    currency: string;
    next_earnings: string | null;
  };
  prediction: {
    label: "beat" | "meet" | "miss";
    confidence: number;
    probabilities: Record<string, number>;
  };
  shap: Array<{
    feature: string;
    label: string;
    value: number | null;
    shap_value: number | null;
  }>;
  features: Record<string, number | null>;
  debug: { available: number; total: number; missing: string[] };
  news: Array<{
    title: string;
    compound: number;
    sentiment: "positive" | "neutral" | "negative";
    publisher: string;
    url: string;
  }>;
}

export interface OHLCVBar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface ChartResult {
  ticker: string;
  period: string;
  interval: string;
  currency: string;
  name: string;
  ohlcv: OHLCVBar[];
}

export interface CalendarCompany {
  ticker: string;
  name: string;
  sector: string;
  earnings_date: string;
  price: number | null;
  eps_estimate: number | null;
  prediction: {
    label: "beat" | "meet" | "miss";
    confidence: number;
    probabilities: Record<string, number>;
  } | null;
}

export interface CalendarResult {
  weeks: Array<{ label: string; companies: CalendarCompany[] }>;
  total: number;
}

export interface BacktestResult {
  accuracy: { lgbm: number; lr: number };
  n_test: number;
  classes: string[];
  confusion_matrix: { normalized: number[][]; counts: number[][] };
  class_metrics: Array<{
    class: string;
    precision: number;
    recall: number;
    f1: number;
    support: number;
  }>;
  quarterly_accuracy: Array<{ quarter: string; accuracy: number }>;
  baselines: { random: number };
}

export interface SectorResult {
  totals: { n_earnings: number; beat_rate: number; meet_rate: number; miss_rate: number };
  yearly_rates: Array<{ year: number; beat: number; meet: number; miss: number }>;
  top_beaters: Array<{ ticker: string; rate: number; n_quarters: number }>;
  top_missers: Array<{ ticker: string; rate: number; n_quarters: number }>;
}

export const api = {
  quotes:      ()                                            => get<{ quotes: Quote[] }>("/api/quotes"),
  predict:     (ticker: string)                             => get<PredictionResult>(`/api/predict?ticker=${encodeURIComponent(ticker)}`),
  chart:       (ticker: string, period: string, interval: string) => get<ChartResult>(`/api/chart?ticker=${encodeURIComponent(ticker)}&period=${period}&interval=${interval}`),
  calendar:    ()                                            => get<CalendarResult>("/api/calendar"),
  backtesting: ()                                            => get<BacktestResult>("/api/backtesting"),
  sector:      ()                                            => get<SectorResult>("/api/sector"),
};
