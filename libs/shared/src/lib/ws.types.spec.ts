import { describe, expect, it } from 'vitest';
import { isTimeframe, TIMEFRAMES } from './constants';
import type { LiveQuote } from './market.types';
import { isWsClientMessage, isWsServerMessage } from './ws.types';

const quote: LiveQuote = {
  symbol: 'AAPL',
  price: 1,
  change: 0,
  changePercent: 0,
  high: 1,
  low: 1,
  volume: 1,
  timestamp: 1,
};

describe('isTimeframe', () => {
  it('accepts every known timeframe', () => {
    for (const t of TIMEFRAMES) expect(isTimeframe(t)).toBe(true);
  });
  it('rejects unknown values', () => {
    for (const v of ['1d', '5Y', '', 'ALL '])
      expect(isTimeframe(v)).toBe(false);
  });
});

describe('isWsClientMessage', () => {
  it('accepts valid messages', () => {
    expect(isWsClientMessage({ type: 'subscribe', all: true })).toBe(true);
    expect(isWsClientMessage({ type: 'unsubscribe', symbols: ['AAPL'] })).toBe(
      true,
    );
    expect(isWsClientMessage({ type: 'ping' })).toBe(true);
    expect(isWsClientMessage({ type: 'ping', ts: 5 })).toBe(true);
  });
  it('rejects invalid shapes', () => {
    for (const v of [
      null,
      'subscribe',
      [],
      {},
      { type: 'nope' },
      { type: 'subscribe', all: 'yes' },
      { type: 'subscribe', symbols: [1] },
      { type: 'ping', ts: '1' },
    ]) {
      expect(isWsClientMessage(v)).toBe(false);
    }
  });
});

describe('isWsServerMessage', () => {
  it('accepts valid messages', () => {
    expect(
      isWsServerMessage({ type: 'snapshot', quotes: [quote], ts: 1 }),
    ).toBe(true);
    expect(isWsServerMessage({ type: 'quote_tick', quote })).toBe(true);
    expect(isWsServerMessage({ type: 'pong', ts: 1 })).toBe(true);
    expect(isWsServerMessage({ type: 'error', message: 'boom' })).toBe(true);
  });
  it('rejects invalid shapes', () => {
    for (const v of [
      null,
      42,
      { type: 'snapshot', quotes: [{ symbol: 'A' }], ts: 1 },
      { type: 'snapshot', quotes: [quote] },
      { type: 'quote_tick', quote: { ...quote, price: '1' } },
      { type: 'pong' },
      { type: 'error', message: 1 },
      { type: 'other' },
    ]) {
      expect(isWsServerMessage(v)).toBe(false);
    }
  });
});
