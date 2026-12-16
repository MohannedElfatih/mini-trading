import type { CandlePoint, Timeframe } from '@sarwa/shared';

interface TimeframeSpec {
  /** Candle width in seconds */
  step: number;
  count: number;
}

export const TIMEFRAME_SPECS: Record<Timeframe, TimeframeSpec> = {
  '1D': { step: 300, count: 78 },
  '1W': { step: 3600, count: 100 },
  '1M': { step: 14_400, count: 120 },
  '3M': { step: 86_400, count: 65 },
  '1Y': { step: 86_400, count: 252 },
  ALL: { step: 604_800, count: 260 },
};

const SECONDS_PER_YEAR = 365 * 24 * 3600;

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal sample via Box-Muller. */
export function gaussian(rand: () => number = Math.random): number {
  const u = Math.max(rand(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function bucketStart(nowMs: number, stepSeconds: number): number {
  return Math.floor(nowMs / 1000 / stepSeconds) * stepSeconds;
}

/**
 * Deterministic OHLCV series for a symbol/timeframe. The shape is fixed by the
 * seeded PRNG and rescaled so the final close equals `currentPrice`.
 */
export function generateHistory(
  symbol: string,
  timeframe: Timeframe,
  currentPrice: number,
  volatility: number,
  avgVolume: number,
  nowMs: number = Date.now(),
): CandlePoint[] {
  const { step, count } = TIMEFRAME_SPECS[timeframe];
  const rand = mulberry32(hashString(`${symbol}:${timeframe}`));
  // Inflate intraday vol slightly so short timeframes still look lively.
  const sigma = volatility * Math.sqrt(step / SECONDS_PER_YEAR) * (step < 86_400 ? 3 : 1.2);
  const drift = (rand() - 0.5) * sigma * 0.15;
  const endTime = bucketStart(nowMs, step);
  const perCandleVolume = Math.max(1, avgVolume / (86_400 / Math.min(step, 86_400)));

  const raw: { o: number; h: number; l: number; c: number; v: number }[] = [];
  let prev = 100;
  for (let i = 0; i < count; i++) {
    const o = prev;
    const c = o * Math.exp(drift + sigma * gaussian(rand));
    const wick = sigma * 0.5;
    const h = Math.max(o, c) * (1 + rand() * wick);
    const l = Math.min(o, c) * (1 - rand() * wick);
    const v = perCandleVolume * (0.5 + rand());
    raw.push({ o, h, l, c, v });
    prev = c;
  }

  const scale = currentPrice / raw[count - 1].c;
  return raw.map((r, i) => {
    const open = round2(r.o * scale);
    const close = i === count - 1 ? round2(currentPrice) : round2(r.c * scale);
    return {
      time: endTime - (count - 1 - i) * step,
      open,
      high: round2(Math.max(r.h * scale, open, close)),
      low: round2(Math.min(r.l * scale, open, close)),
      close,
      volume: Math.round(r.v),
    };
  });
}
