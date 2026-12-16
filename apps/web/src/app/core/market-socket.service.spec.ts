import { TestBed } from '@angular/core/testing';
import type { LiveQuote } from '@sarwa/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MarketStore } from '../state/market.store';
import { MarketSocketService } from './market-socket.service';

class FakeWebSocket extends EventTarget {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSED = 3;
  static instances: FakeWebSocket[] = [];

  readyState = FakeWebSocket.CONNECTING;
  sent: unknown[] = [];

  constructor(readonly url: string) {
    super();
    FakeWebSocket.instances.push(this);
  }

  send(data: string): void {
    this.sent.push(JSON.parse(data));
  }

  close(): void {
    this.readyState = FakeWebSocket.CLOSED;
    this.dispatchEvent(new Event('close'));
  }

  open(): void {
    this.readyState = FakeWebSocket.OPEN;
    this.dispatchEvent(new Event('open'));
  }

  receive(message: unknown): void {
    this.dispatchEvent(
      new MessageEvent('message', { data: JSON.stringify(message) }),
    );
  }
}

const quote = (symbol: string, price: number): LiveQuote => ({
  symbol,
  price,
  change: 0,
  changePercent: 0,
  high: price,
  low: price,
  volume: 1,
  timestamp: 1,
});

describe('MarketSocketService', () => {
  let service: MarketSocketService;
  let store: InstanceType<typeof MarketStore>;
  const last = () =>
    FakeWebSocket.instances[FakeWebSocket.instances.length - 1];

  beforeEach(() => {
    vi.useFakeTimers();
    FakeWebSocket.instances = [];
    vi.stubGlobal('WebSocket', FakeWebSocket);
    TestBed.resetTestingModule();
    store = TestBed.inject(MarketStore);
    service = TestBed.inject(MarketSocketService);
  });

  afterEach(() => {
    service.disconnect();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('connects once and goes live on open', () => {
    service.connect();
    service.connect();
    expect(FakeWebSocket.instances).toHaveLength(1);
    expect(last().url).toMatch(/^ws:\/\/.+\/ws$/);
    last().open();
    expect(store.connectionStatus()).toBe('live');
  });

  it('ref-counts subscribeAll', () => {
    const a = service.subscribeAll();
    const b = service.subscribeAll();
    last().open();
    last().sent = [];
    a();
    a();
    expect(last().sent).toEqual([]);
    b();
    expect(last().sent).toEqual([{ event: 'unsubscribe', data: { all: true } }]);
  });

  it('ref-counts subscribeSymbols and uppercases', () => {
    service.connect();
    last().open();
    const a = service.subscribeSymbols(['aapl', 'msft']);
    const b = service.subscribeSymbols(['AAPL']);
    expect(last().sent).toEqual([
      { event: 'subscribe', data: { symbols: ['AAPL', 'MSFT'] } },
    ]);
    last().sent = [];
    a();
    expect(last().sent).toEqual([{ event: 'unsubscribe', data: { symbols: ['MSFT'] } }]);
    last().sent = [];
    b();
    expect(last().sent).toEqual([{ event: 'unsubscribe', data: { symbols: ['AAPL'] } }]);
  });

  it('applies snapshot and quote_tick messages to the store and ignores junk', () => {
    service.connect();
    last().open();
    last().receive({ event: 'snapshot', data: { quotes: [quote('AAPL', 10)], ts: 1 } });
    expect(store.quotes()['AAPL'].price).toBe(10);
    last().receive({ event: 'quote_tick', data: quote('AAPL', 12) });
    expect(store.quotes()['AAPL'].price).toBe(12);
    expect(store.tickDirection()['AAPL']).toBe('up');
    last().dispatchEvent(new MessageEvent('message', { data: 'not json' }));
    last().receive({ event: 'bogus' });
    expect(store.quoteCount()).toBe(1);
  });

  it('sends keepalive pings while open', () => {
    service.connect();
    last().open();
    vi.advanceTimersByTime(25_000);
    expect(last().sent).toContainEqual(
      expect.objectContaining({ event: 'ping' }),
    );
  });

  it('reconnects with exponential backoff and resubscribes', () => {
    service.subscribeAll();
    service.subscribeSymbols(['AAPL']);
    const first = last();
    first.open();

    first.close();
    expect(store.connectionStatus()).toBe('reconnecting');
    // base delay 500ms (+ up to 250ms jitter)
    vi.advanceTimersByTime(750);
    expect(FakeWebSocket.instances).toHaveLength(2);

    last().close(); // never opened: attempt 1 -> 1000ms (+ jitter)
    vi.advanceTimersByTime(999);
    expect(FakeWebSocket.instances).toHaveLength(2);
    vi.advanceTimersByTime(251);
    expect(FakeWebSocket.instances).toHaveLength(3);

    const third = last();
    third.open();
    expect(store.connectionStatus()).toBe('live');
    expect(third.sent).toEqual([
      { event: 'subscribe', data: { all: true } },
      { event: 'subscribe', data: { symbols: ['AAPL'] } },
    ]);
  });

  it('does not reconnect after an intentional disconnect', () => {
    service.connect();
    last().open();
    service.disconnect();
    expect(store.connectionStatus()).toBe('disconnected');
    vi.advanceTimersByTime(60_000);
    expect(FakeWebSocket.instances).toHaveLength(1);
  });
});
