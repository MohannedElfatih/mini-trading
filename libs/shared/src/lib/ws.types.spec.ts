import { describe, expect, it } from 'vitest';
import { isTimeframe, TIMEFRAMES } from './constants';
import type { LiveQuote } from './market.types';
import { isSubscribePayload, isWsClientMessage, isWsServerMessage } from './ws.types';

const validQuote: LiveQuote = {
  symbol: 'AAPL',
  price: 229.5,
  change: 1.2,
  changePercent: 0.52,
  high: 231,
  low: 227,
  volume: 1_000_000,
  timestamp: 1_700_000_000_000,
};

describe('isTimeframe', () => {
  it('accepts every configured timeframe', () => {
    for (const tf of TIMEFRAMES) {
      expect(isTimeframe(tf)).toBe(true);
    }
  });

  it('rejects unknown values', () => {
    expect(isTimeframe('1d')).toBe(false);
    expect(isTimeframe('5Y')).toBe(false);
    expect(isTimeframe('')).toBe(false);
  });
});

describe('isSubscribePayload', () => {
  it('accepts valid subscribe payloads', () => {
    expect(isSubscribePayload({ all: true })).toBe(true);
    expect(isSubscribePayload({ symbols: ['AAPL', 'MSFT'] })).toBe(true);
    expect(isSubscribePayload({})).toBe(true);
  });

  it('rejects malformed payloads', () => {
    expect(isSubscribePayload(null)).toBe(false);
    expect(isSubscribePayload({ all: 'yes' })).toBe(false);
    expect(isSubscribePayload({ symbols: [123] })).toBe(false);
  });
});

describe('isWsClientMessage', () => {
  it('accepts valid client messages', () => {
    expect(isWsClientMessage({ event: 'subscribe', data: { all: true } })).toBe(true);
    expect(isWsClientMessage({ event: 'subscribe', data: { symbols: ['AAPL'] } })).toBe(true);
    expect(isWsClientMessage({ event: 'unsubscribe', data: { all: true } })).toBe(true);
    expect(isWsClientMessage({ event: 'ping' })).toBe(true);
    expect(isWsClientMessage({ event: 'ping', data: { ts: 123 } })).toBe(true);
  });

  it('rejects invalid client messages', () => {
    expect(isWsClientMessage(null)).toBe(false);
    expect(isWsClientMessage([])).toBe(false);
    expect(isWsClientMessage({ event: 'subscribe' })).toBe(false);
    expect(isWsClientMessage({ event: 'subscribe', data: { all: 'yes' } })).toBe(false);
    expect(isWsClientMessage({ event: 'subscribe', data: { symbols: [123] } })).toBe(false);
    expect(isWsClientMessage({ event: 'ping', data: { ts: 'now' } })).toBe(false);
    expect(isWsClientMessage({ event: 'other', data: {} })).toBe(false);
  });
});

describe('isWsServerMessage', () => {
  it('accepts valid server messages', () => {
    expect(isWsServerMessage({ event: 'snapshot', data: { quotes: [validQuote], ts: 1 } })).toBe(true);
    expect(isWsServerMessage({ event: 'quote_tick', data: validQuote })).toBe(true);
    expect(isWsServerMessage({ event: 'pong', data: { ts: 1 } })).toBe(true);
    expect(isWsServerMessage({ event: 'error', data: { message: 'bad' } })).toBe(true);
  });

  it('rejects invalid server messages', () => {
    expect(isWsServerMessage(undefined)).toBe(false);
    expect(isWsServerMessage({ event: 'snapshot', data: { quotes: [{}], ts: 1 } })).toBe(false);
    expect(isWsServerMessage({ event: 'snapshot', data: { quotes: [] } })).toBe(false);
    expect(isWsServerMessage({ event: 'quote_tick', data: { ...validQuote, price: '1' } })).toBe(false);
    expect(isWsServerMessage({ event: 'pong', data: {} })).toBe(false);
    expect(isWsServerMessage({ event: 'error', data: { message: 42 } })).toBe(false);
    expect(isWsServerMessage({ event: 'unknown', data: {} })).toBe(false);
  });
});
