import type { Timeframe } from './constants';

export interface LiveQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  high: number;
  low: number;
  volume: number;
  /** Unix epoch milliseconds */
  timestamp: number;
}

export interface StockSummary {
  symbol: string;
  name: string;
  sector: string;
  exchange: string;
  currency: string;
  price: number;
  prevClose: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap: number;
  sparkline: number[];
}

export interface StockStats {
  open: number;
  prevClose: number;
  dayHigh: number;
  dayLow: number;
  week52High: number;
  week52Low: number;
  volume: number;
  avgVolume: number;
  marketCap: number;
  peRatio: number | null;
}

export interface StockDetail extends StockSummary {
  description: string;
  stats: StockStats;
}

export interface CandlePoint {
  /** Unix epoch seconds (lightweight-charts compatible) */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StockHistoryResponse {
  symbol: string;
  period: Timeframe;
  candles: CandlePoint[];
  referenceClose: number;
}

export interface StockListResponse {
  stocks: StockSummary[];
  timestamp: number;
}

export interface WatchlistResponse {
  symbols: string[];
  updatedAt: number;
}
