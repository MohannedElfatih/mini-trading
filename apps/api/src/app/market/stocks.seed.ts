export interface StockSeed {
  symbol: string;
  name: string;
  sector: string;
  exchange: string;
  currency: 'USD';
  description: string;
  prevClose: number;
  open: number;
  week52High: number;
  week52Low: number;
  avgVolume: number;
  marketCap: number;
  peRatio: number | null;
  /** Annualized volatility used by the GBM engine. */
  volatility: number;
}

export const STOCK_SEEDS: StockSeed[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', sector: 'Technology', exchange: 'NASDAQ', currency: 'USD', description: 'Designs and sells iPhone, Mac, iPad, wearables and services worldwide.', prevClose: 228.52, open: 229.1, week52High: 260.1, week52Low: 164.08, avgVolume: 54_000_000, marketCap: 3_450_000_000_000, peRatio: 36.2, volatility: 0.26 },
  { symbol: 'NVDA', name: 'NVIDIA Corporation', sector: 'Technology', exchange: 'NASDAQ', currency: 'USD', description: 'Leader in GPUs and accelerated computing platforms for AI and graphics.', prevClose: 138.25, open: 139.4, week52High: 152.89, week52Low: 75.61, avgVolume: 210_000_000, marketCap: 3_380_000_000_000, peRatio: 55.4, volatility: 0.52 },
  { symbol: 'MSFT', name: 'Microsoft Corporation', sector: 'Technology', exchange: 'NASDAQ', currency: 'USD', description: 'Software, cloud (Azure), productivity and gaming products.', prevClose: 421.5, open: 422.3, week52High: 468.35, week52Low: 385.58, avgVolume: 21_000_000, marketCap: 3_130_000_000_000, peRatio: 34.8, volatility: 0.24 },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', sector: 'Communication Services', exchange: 'NASDAQ', currency: 'USD', description: 'Parent of Google: search, advertising, YouTube, Android and Google Cloud.', prevClose: 175.8, open: 176.2, week52High: 193.31, week52Low: 130.67, avgVolume: 24_000_000, marketCap: 2_150_000_000_000, peRatio: 24.1, volatility: 0.29 },
  { symbol: 'AMZN', name: 'Amazon.com, Inc.', sector: 'Consumer Discretionary', exchange: 'NASDAQ', currency: 'USD', description: 'E-commerce, AWS cloud infrastructure, advertising and subscription services.', prevClose: 205.74, open: 206.5, week52High: 242.52, week52Low: 151.61, avgVolume: 38_000_000, marketCap: 2_160_000_000_000, peRatio: 44.7, volatility: 0.32 },
  { symbol: 'META', name: 'Meta Platforms, Inc.', sector: 'Communication Services', exchange: 'NASDAQ', currency: 'USD', description: 'Facebook, Instagram, WhatsApp and Reality Labs.', prevClose: 590.1, open: 592.0, week52High: 740.91, week52Low: 442.65, avgVolume: 13_000_000, marketCap: 1_500_000_000_000, peRatio: 27.9, volatility: 0.36 },
  { symbol: 'TSLA', name: 'Tesla, Inc.', sector: 'Consumer Discretionary', exchange: 'NASDAQ', currency: 'USD', description: 'Electric vehicles, energy storage and autonomous driving technology.', prevClose: 342.03, open: 345.6, week52High: 488.54, week52Low: 138.8, avgVolume: 85_000_000, marketCap: 1_100_000_000_000, peRatio: 112.3, volatility: 0.62 },
  { symbol: 'NFLX', name: 'Netflix, Inc.', sector: 'Communication Services', exchange: 'NASDAQ', currency: 'USD', description: 'Global subscription streaming service for films and series.', prevClose: 905.4, open: 910.0, week52High: 941.75, week52Low: 541.2, avgVolume: 3_200_000, marketCap: 387_000_000_000, peRatio: 50.6, volatility: 0.34 },
  { symbol: 'AMD', name: 'Advanced Micro Devices, Inc.', sector: 'Technology', exchange: 'NASDAQ', currency: 'USD', description: 'CPUs, GPUs and adaptive computing for data center, PC and gaming.', prevClose: 124.3, open: 125.1, week52High: 187.28, week52Low: 108.19, avgVolume: 42_000_000, marketCap: 202_000_000_000, peRatio: 98.5, volatility: 0.48 },
  { symbol: 'JPM', name: 'JPMorgan Chase & Co.', sector: 'Financials', exchange: 'NYSE', currency: 'USD', description: 'Largest US bank: investment banking, consumer and commercial banking.', prevClose: 243.8, open: 244.5, week52High: 280.25, week52Low: 183.35, avgVolume: 9_000_000, marketCap: 685_000_000_000, peRatio: 12.9, volatility: 0.22 },
  { symbol: 'V', name: 'Visa Inc.', sector: 'Financials', exchange: 'NYSE', currency: 'USD', description: 'Global payments network processing card transactions.', prevClose: 313.6, open: 314.2, week52High: 345.0, week52Low: 252.7, avgVolume: 6_500_000, marketCap: 610_000_000_000, peRatio: 32.1, volatility: 0.2 },
  { symbol: 'DIS', name: 'The Walt Disney Company', sector: 'Communication Services', exchange: 'NYSE', currency: 'USD', description: 'Media and entertainment: studios, parks, streaming and sports networks.', prevClose: 112.4, open: 113.0, week52High: 118.63, week52Low: 80.1, avgVolume: 10_000_000, marketCap: 203_000_000_000, peRatio: 38.4, volatility: 0.3 },
  { symbol: 'UBER', name: 'Uber Technologies, Inc.', sector: 'Industrials', exchange: 'NYSE', currency: 'USD', description: 'Ride-hailing, delivery and freight marketplace platform.', prevClose: 78.2, open: 78.9, week52High: 87.0, week52Low: 54.84, avgVolume: 20_000_000, marketCap: 163_000_000_000, peRatio: 16.8, volatility: 0.38 },
  { symbol: 'COIN', name: 'Coinbase Global, Inc.', sector: 'Financials', exchange: 'NASDAQ', currency: 'USD', description: 'Cryptocurrency exchange and custody platform.', prevClose: 285.6, open: 290.2, week52High: 349.75, week52Low: 142.58, avgVolume: 9_500_000, marketCap: 72_000_000_000, peRatio: 38.9, volatility: 0.75 },
  { symbol: 'PLTR', name: 'Palantir Technologies Inc.', sector: 'Technology', exchange: 'NASDAQ', currency: 'USD', description: 'Data analytics and AI software for government and enterprise.', prevClose: 72.9, open: 74.0, week52High: 125.41, week52Low: 20.33, avgVolume: 85_000_000, marketCap: 172_000_000_000, peRatio: 380.2, volatility: 0.7 },
  { symbol: 'SPY', name: 'SPDR S&P 500 ETF Trust', sector: 'ETF', exchange: 'NYSE Arca', currency: 'USD', description: 'Tracks the S&P 500 index of large-cap US equities.', prevClose: 598.2, open: 599.0, week52High: 610.5, week52Low: 494.5, avgVolume: 55_000_000, marketCap: 620_000_000_000, peRatio: null, volatility: 0.14 },
  { symbol: 'QQQ', name: 'Invesco QQQ Trust', sector: 'ETF', exchange: 'NASDAQ', currency: 'USD', description: 'Tracks the Nasdaq-100 index of large non-financial Nasdaq companies.', prevClose: 521.4, open: 522.6, week52High: 540.8, week52Low: 414.9, avgVolume: 38_000_000, marketCap: 320_000_000_000, peRatio: null, volatility: 0.19 },
  { symbol: 'VOO', name: 'Vanguard S&P 500 ETF', sector: 'ETF', exchange: 'NYSE Arca', currency: 'USD', description: 'Low-cost fund tracking the S&P 500 index.', prevClose: 549.3, open: 550.1, week52High: 560.9, week52Low: 454.2, avgVolume: 5_500_000, marketCap: 560_000_000_000, peRatio: null, volatility: 0.14 },
];
