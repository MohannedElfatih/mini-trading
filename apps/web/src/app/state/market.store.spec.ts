import { TestBed } from '@angular/core/testing';
import type { LiveQuote } from '@sarwa/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { MarketStore } from './market.store';

const q = (symbol: string, price: number, timestamp = 1): LiveQuote => ({
  symbol,
  price,
  change: 0,
  changePercent: 0,
  high: price,
  low: price,
  volume: 1,
  timestamp,
});

describe('MarketStore', () => {
  let store: InstanceType<typeof MarketStore>;

  beforeEach(() => {
    TestBed.resetTestingModule();
    store = TestBed.inject(MarketStore);
  });

  it('starts connecting and empty', () => {
    expect(store.connectionStatus()).toBe('connecting');
    expect(store.isLive()).toBe(false);
    expect(store.quoteCount()).toBe(0);
  });

  it('applySnapshot loads quotes with flat direction and tracks lastTickAt', () => {
    store.applySnapshot([q('AAPL', 10, 5), q('MSFT', 20, 9)]);
    expect(store.quoteCount()).toBe(2);
    expect(store.tickDirection()['AAPL']).toBe('flat');
    expect(store.lastTickAt()).toBe(9);
    expect(store.tickSeq()['AAPL']).toBeUndefined();
  });

  it('applyTick computes direction and increments tickSeq', () => {
    store.applySnapshot([q('AAPL', 10)]);
    store.applyTick(q('AAPL', 11, 2));
    expect(store.tickDirection()['AAPL']).toBe('up');
    store.applyTick(q('AAPL', 9, 3));
    expect(store.tickDirection()['AAPL']).toBe('down');
    store.applyTick(q('AAPL', 9, 4));
    expect(store.tickDirection()['AAPL']).toBe('flat');
    expect(store.tickSeq()['AAPL']).toBe(3);
    expect(store.quotes()['AAPL'].price).toBe(9);
    expect(store.lastTickAt()).toBe(4);
  });

  it('a first tick for an unknown symbol is flat', () => {
    store.applyTick(q('NEW', 5));
    expect(store.tickDirection()['NEW']).toBe('flat');
    expect(store.tickSeq()['NEW']).toBe(1);
  });

  it('setConnectionStatus drives isLive', () => {
    store.setConnectionStatus('live');
    expect(store.isLive()).toBe(true);
    store.setConnectionStatus('reconnecting');
    expect(store.isLive()).toBe(false);
  });

  it('reset restores the initial state', () => {
    store.applyTick(q('AAPL', 10));
    store.setConnectionStatus('live');
    store.reset();
    expect(store.quoteCount()).toBe(0);
    expect(store.connectionStatus()).toBe('connecting');
    expect(store.lastTickAt()).toBeNull();
  });
});
