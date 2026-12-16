import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import { WebSocket } from 'ws';
import type { LiveQuote } from '@sarwa/shared';
import type { MarketEngineService } from '../market/market-engine.service';
import { MarketStreamGateway } from './market-stream.gateway';

class FakeSocket extends EventEmitter {
  readyState: number = WebSocket.OPEN;
  sent: string[] = [];
  close = vi.fn();
  send(payload: string): void {
    this.sent.push(payload);
  }
}

const sampleQuote: LiveQuote = {
  symbol: 'AAPL',
  price: 230.5,
  change: 1.98,
  changePercent: 0.87,
  high: 231,
  low: 228,
  volume: 12_000_000,
  timestamp: 1_700_000_000_000,
};

function createGateway() {
  let tickListener: ((q: LiveQuote) => void) | null = null;
  const unsub = vi.fn();
  const market = {
    onTick: vi.fn((cb: (q: LiveQuote) => void) => {
      tickListener = cb;
      return unsub;
    }),
    getLiveQuotes: vi.fn((symbols?: string[]) =>
      !symbols || symbols.includes('AAPL') ? [sampleQuote] : [],
    ),
  } as unknown as MarketEngineService;

  const gateway = new MarketStreamGateway(market);
  gateway.onModuleInit();
  return {
    gateway,
    market,
    unsub,
    emitTick: (q: LiveQuote) => tickListener?.(q),
  };
}

describe('MarketStreamGateway', () => {
  it('sends snapshot on subscribe and broadcasts matching ticks only', () => {
    const { gateway, emitTick } = createGateway();
    const sockA = new FakeSocket();
    const sockB = new FakeSocket();

    gateway.handleConnection(sockA as unknown as WebSocket);
    gateway.handleConnection(sockB as unknown as WebSocket);

    sockA.emit('message', Buffer.from(JSON.stringify({ type: 'subscribe', symbols: ['aapl'] })));
    sockB.emit('message', Buffer.from(JSON.stringify({ type: 'subscribe', symbols: ['MSFT'] })));

    expect(JSON.parse(sockA.sent[0])).toMatchObject({ type: 'snapshot', quotes: [sampleQuote] });
    expect(JSON.parse(sockB.sent[0])).toMatchObject({ type: 'snapshot', quotes: [] });

    emitTick(sampleQuote);
    expect(sockA.sent).toHaveLength(2);
    expect(JSON.parse(sockA.sent[1])).toEqual({ type: 'quote_tick', quote: sampleQuote });
    expect(sockB.sent).toHaveLength(1);
  });

  it('handles ping, invalid JSON, invalid payloads, and disconnect cleanup', () => {
    const { gateway, emitTick, unsub } = createGateway();
    const sock = new FakeSocket();
    gateway.handleConnection(sock as unknown as WebSocket);

    sock.emit('message', Buffer.from(JSON.stringify({ type: 'ping' })));
    expect(JSON.parse(sock.sent[0])).toMatchObject({ type: 'pong' });

    sock.emit('message', Buffer.from('{bad-json'));
    expect(JSON.parse(sock.sent[1])).toEqual({ type: 'error', message: 'Invalid JSON' });

    sock.emit('message', Buffer.from(JSON.stringify({ type: 'unknown' })));
    expect(JSON.parse(sock.sent[2])).toEqual({ type: 'error', message: 'Invalid message' });

    sock.emit('message', Buffer.from(JSON.stringify({ type: 'subscribe', all: true })));
    gateway.handleDisconnect(sock as unknown as WebSocket);
    const countBefore = sock.sent.length;
    emitTick(sampleQuote);
    expect(sock.sent).toHaveLength(countBefore);

    gateway.onModuleDestroy();
    expect(unsub).toHaveBeenCalledTimes(1);
  });
});
