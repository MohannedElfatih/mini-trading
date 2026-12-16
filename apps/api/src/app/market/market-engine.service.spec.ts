import type { LiveQuote } from '@sarwa/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MarketEngineService } from './market-engine.service';

describe('MarketEngineService', () => {
  let engine: MarketEngineService;

  beforeEach(() => {
    vi.useFakeTimers();
    engine = new MarketEngineService();
  });

  afterEach(() => {
    engine.onModuleDestroy();
    vi.useRealTimers();
  });

  it('seeds 18 stocks', () => {
    expect(engine.getAllSummaries()).toHaveLength(18);
    expect(engine.getLiveQuotes()).toHaveLength(18);
  });

  it('filters by symbol or name, case-insensitively', () => {
    expect(engine.getAllSummaries('apple').map((s) => s.symbol)).toEqual([
      'AAPL',
    ]);
    expect(engine.getAllSummaries('  msft ').map((s) => s.symbol)).toEqual([
      'MSFT',
    ]);
    expect(engine.getAllSummaries('zzzz')).toEqual([]);
  });

  it('getDetail is case-insensitive and null for unknown symbols', () => {
    expect(engine.getDetail('aapl')?.symbol).toBe('AAPL');
    expect(engine.getDetail('NOPE')).toBeNull();
    expect(engine.hasSymbol('msft')).toBe(true);
    expect(engine.hasSymbol('NOPE')).toBe(false);
  });

  it('getHistory returns null for unknown symbols and a series otherwise', () => {
    expect(engine.getHistory('NOPE', '1D')).toBeNull();
    const h = engine.getHistory('aapl', '1M');
    expect(h?.symbol).toBe('AAPL');
    expect(h?.candles.length).toBeGreaterThan(0);
  });

  it('ticks mutate state and notify listeners until unsubscribed', () => {
    const before = new Map(engine.getLiveQuotes().map((q) => [q.symbol, q]));
    const received: LiveQuote[] = [];
    const off = engine.onTick((q) => received.push(q));
    engine.onModuleInit();

    vi.advanceTimersByTime(750 * 20);

    expect(received.length).toBeGreaterThan(0);
    const after = [...engine.getLiveQuotes()];
    expect(after.some((q) => q.volume > before.get(q.symbol)!.volume)).toBe(
      true,
    );
    expect(after.some((q) => q.price !== before.get(q.symbol)!.price)).toBe(
      true,
    );
    for (const q of after) {
      const b = before.get(q.symbol)!;
      expect(q.high).toBeGreaterThanOrEqual(b.high);
      expect(q.low).toBeLessThanOrEqual(b.low);
      expect(q.high).toBeGreaterThanOrEqual(q.price);
      expect(q.low).toBeLessThanOrEqual(q.price);
    }

    off();
    const count = received.length;
    vi.advanceTimersByTime(750 * 5);
    expect(received.length).toBe(count);
  });

  it('a throwing listener does not break ticking', () => {
    const good = vi.fn();
    engine.onTick(() => {
      throw new Error('bad listener');
    });
    engine.onTick(good);
    engine.onModuleInit();
    vi.advanceTimersByTime(750);
    expect(good).toHaveBeenCalled();
  });

  it('onModuleDestroy stops the timer and clears listeners', () => {
    const listener = vi.fn();
    engine.onTick(listener);
    engine.onModuleInit();
    expect(vi.getTimerCount()).toBe(1);
    engine.onModuleDestroy();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(5000);
    expect(listener).not.toHaveBeenCalled();
  });
});
