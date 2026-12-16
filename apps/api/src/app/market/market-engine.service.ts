import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import type {
  CandlePoint,
  LiveQuote,
  StockDetail,
  StockHistoryResponse,
  StockSummary,
  Timeframe,
} from '@sarwa/shared';
import { bucketStart, gaussian, generateHistory, TIMEFRAME_SPECS } from './history-generator';
import { STOCK_SEEDS, type StockSeed } from './stocks.seed';

interface StockState {
  seed: StockSeed;
  price: number;
  dayHigh: number;
  dayLow: number;
  volume: number;
  candles: CandlePoint[];
}

const TICK_INTERVAL_MS = 750;
const SPARKLINE_POINTS = 24;
const SECONDS_PER_TRADING_YEAR = 252 * 6.5 * 3600;
/** Amplifies per-tick moves so the demo feed is visibly alive. */
const TICK_SPEED_FACTOR = 60;
const round2 = (n: number) => Math.round(n * 100) / 100;

@Injectable()
export class MarketEngineService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MarketEngineService.name);
  private readonly states = new Map<string, StockState>();
  private readonly listeners = new Set<(quote: LiveQuote) => void>();
  private timer: NodeJS.Timeout | null = null;

  constructor() {
    const now = Date.now();
    for (const seed of STOCK_SEEDS) {
      const price = seed.open;
      const candles = generateHistory(seed.symbol, '1D', price, seed.volatility, seed.avgVolume, now);
      this.states.set(seed.symbol, {
        seed,
        price,
        dayHigh: Math.max(...candles.map((c) => c.high)),
        dayLow: Math.min(...candles.map((c) => c.low)),
        volume: candles.reduce((sum, c) => sum + c.volume, 0),
        candles,
      });
    }
  }

  onModuleInit(): void {
    this.timer = setInterval(() => this.tick(), TICK_INTERVAL_MS);
    this.logger.log(`Market engine started with ${this.states.size} symbols`);
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.listeners.clear();
  }

  hasSymbol(symbol: string): boolean {
    return this.states.has(symbol.toUpperCase());
  }

  onTick(listener: (quote: LiveQuote) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getAllSummaries(query?: string): StockSummary[] {
    const q = query?.trim().toLowerCase();
    return [...this.states.values()]
      .filter(
        (s) => !q || s.seed.symbol.toLowerCase().includes(q) || s.seed.name.toLowerCase().includes(q),
      )
      .map((s) => this.toSummary(s));
  }

  getDetail(symbol: string): StockDetail | null {
    const s = this.states.get(symbol.toUpperCase());
    if (!s) return null;
    const { seed } = s;
    return {
      ...this.toSummary(s),
      description: seed.description,
      stats: {
        open: seed.open,
        prevClose: seed.prevClose,
        dayHigh: s.dayHigh,
        dayLow: s.dayLow,
        week52High: Math.max(seed.week52High, s.dayHigh),
        week52Low: Math.min(seed.week52Low, s.dayLow),
        volume: s.volume,
        avgVolume: seed.avgVolume,
        marketCap: seed.marketCap,
        peRatio: seed.peRatio,
      },
    };
  }

  getHistory(symbol: string, period: Timeframe): StockHistoryResponse | null {
    const s = this.states.get(symbol.toUpperCase());
    if (!s) return null;
    const candles =
      period === '1D'
        ? s.candles.map((c) => ({ ...c }))
        : generateHistory(s.seed.symbol, period, s.price, s.seed.volatility, s.seed.avgVolume);
    return {
      symbol: s.seed.symbol,
      period,
      candles,
      referenceClose: period === '1D' ? s.seed.prevClose : candles[0].open,
    };
  }

  getLiveQuotes(symbols?: string[]): LiveQuote[] {
    const list = symbols
      ? symbols.map((sym) => this.states.get(sym.toUpperCase())).filter((s): s is StockState => !!s)
      : [...this.states.values()];
    return list.map((s) => this.toQuote(s));
  }

  private toQuote(s: StockState): LiveQuote {
    const change = round2(s.price - s.seed.prevClose);
    return {
      symbol: s.seed.symbol,
      price: s.price,
      change,
      changePercent: round2((change / s.seed.prevClose) * 100),
      high: s.dayHigh,
      low: s.dayLow,
      volume: s.volume,
      timestamp: Date.now(),
    };
  }

  private toSummary(s: StockState): StockSummary {
    const q = this.toQuote(s);
    const { seed } = s;
    return {
      symbol: seed.symbol,
      name: seed.name,
      sector: seed.sector,
      exchange: seed.exchange,
      currency: seed.currency,
      price: s.price,
      prevClose: seed.prevClose,
      change: q.change,
      changePercent: q.changePercent,
      volume: s.volume,
      marketCap: seed.marketCap,
      sparkline: s.candles.slice(-SPARKLINE_POINTS).map((c) => c.close),
    };
  }

  private tick(): void {
    const symbols = [...this.states.keys()];
    const count = 3 + Math.floor(Math.random() * 3);
    const dt = (TICK_INTERVAL_MS / 1000 / SECONDS_PER_TRADING_YEAR) * TICK_SPEED_FACTOR;
    const bucket = bucketStart(Date.now(), TIMEFRAME_SPECS['1D'].step);

    for (let i = 0; i < count; i++) {
      const idx = Math.floor(Math.random() * symbols.length);
      const s = this.states.get(symbols.splice(idx, 1)[0]);
      if (!s) continue;
      const { volatility } = s.seed;
      const next = s.price * Math.exp(-0.5 * volatility ** 2 * dt + volatility * Math.sqrt(dt) * gaussian());
      s.price = Math.max(0.01, round2(next));
      s.dayHigh = Math.max(s.dayHigh, s.price);
      s.dayLow = Math.min(s.dayLow, s.price);
      const tradeVolume = Math.max(1, Math.round((s.seed.avgVolume / 20_000) * (0.5 + Math.random())));
      s.volume += tradeVolume;

      const last = s.candles[s.candles.length - 1];
      if (bucket > last.time) {
        s.candles.push({
          time: bucket,
          open: last.close,
          high: Math.max(last.close, s.price),
          low: Math.min(last.close, s.price),
          close: s.price,
          volume: tradeVolume,
        });
        if (s.candles.length > TIMEFRAME_SPECS['1D'].count) s.candles.shift();
      } else {
        last.high = Math.max(last.high, s.price);
        last.low = Math.min(last.low, s.price);
        last.close = s.price;
        last.volume += tradeVolume;
      }

      const quote = this.toQuote(s);
      for (const listener of this.listeners) {
        try {
          listener(quote);
        } catch (err) {
          this.logger.warn(`Tick listener failed: ${(err as Error).message}`);
        }
      }
    }
  }
}
