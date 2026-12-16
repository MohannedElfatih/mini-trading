import { TIMEFRAMES } from '@sarwa/shared';
import { describe, expect, it } from 'vitest';
import { generateHistory, TIMEFRAME_SPECS } from './history-generator';

const NOW = Date.UTC(2025, 0, 15, 15, 30, 0);

describe('generateHistory', () => {
  it('is deterministic for the same inputs', () => {
    const a = generateHistory('AAPL', '1W', 228.5, 0.26, 54e6, NOW);
    const b = generateHistory('AAPL', '1W', 228.5, 0.26, 54e6, NOW);
    expect(a).toEqual(b);
  });

  it('differs per symbol', () => {
    const a = generateHistory('AAPL', '1M', 100, 0.3, 1e6, NOW);
    const b = generateHistory('MSFT', '1M', 100, 0.3, 1e6, NOW);
    expect(a).not.toEqual(b);
  });

  it.each(TIMEFRAMES)(
    '%s: ascending unique integer second timestamps ending at currentPrice',
    (tf) => {
      const candles = generateHistory('NVDA', tf, 139.4, 0.5, 2e8, NOW);
      expect(candles).toHaveLength(TIMEFRAME_SPECS[tf].count);
      const times = candles.map((c) => c.time);
      expect(times.every(Number.isInteger)).toBe(true);
      expect(new Set(times).size).toBe(times.length);
      for (let i = 1; i < times.length; i++)
        expect(times[i]).toBeGreaterThan(times[i - 1]);
      // seconds, not milliseconds
      expect(times[times.length - 1]).toBeLessThanOrEqual(NOW / 1000);
      expect(candles[candles.length - 1].close).toBe(139.4);
      for (const c of candles) {
        expect(c.high).toBeGreaterThanOrEqual(Math.max(c.open, c.close));
        expect(c.low).toBeLessThanOrEqual(Math.min(c.open, c.close));
      }
    },
  );
});
