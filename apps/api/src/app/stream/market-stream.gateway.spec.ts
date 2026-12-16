import { describe, expect, it, vi } from 'vitest';
import { WebSocket } from 'ws';
import type { LiveQuote } from '@sarwa/shared';
import type { MarketEngineService } from '../market/market-engine.service';
import { MarketStreamGateway } from './market-stream.gateway';

class FakeSocket {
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
    unsub,
    emitTick: (q: LiveQuote) => tickListener?.(q),
  };
}

describe('MarketStreamGateway', () => {
  it('returns snapshot on subscribe and broadcasts matching ticks only', () => {
    const { gateway, emitTick } = createGateway();
    const sockA = new FakeSocket();
    const sockB = new FakeSocket();

    gateway.handleConnection(sockA as unknown as WebSocket);
    gateway.handleConnection(sockB as unknown as WebSocket);

    const resA = gateway.handleSubscribe(sockA as unknown as WebSocket, { symbols: ['aapl'] });
    const resB = gateway.handleSubscribe(sockB as unknown as WebSocket, { symbols: ['MSFT'] });

    expect(resA).toMatchObject({ event: 'snapshot', data: { quotes: [sampleQuote] } });
    expect(resB).toMatchObject({ event: 'snapshot', data: { quotes: [] } });

    emitTick(sampleQuote);
    expect(sockA.sent).toHaveLength(1);
    expect(JSON.parse(sockA.sent[0])).toEqual({ event: 'quote_tick', data: sampleQuote });
    expect(sockB.sent).toHaveLength(0);
  });

  it('handles ping, invalid payloads, unsubscribe, and disconnect cleanup', () => {
    const { gateway, emitTick, unsub } = createGateway();
    const sock = new FakeSocket();
    gateway.handleConnection(sock as unknown as WebSocket);

    expect(gateway.handlePing()).toMatchObject({ event: 'pong', data: { ts: expect.any(Number) } });
    expect(gateway.handleSubscribe(sock as unknown as WebSocket, { all: 'yes' })).toEqual({
      event: 'error',
      data: { message: 'Invalid subscribe payload' },
    });

    gateway.handleSubscribe(sock as unknown as WebSocket, { all: true });
    gateway.handleUnsubscribe(sock as unknown as WebSocket, { all: true });
    emitTick(sampleQuote);
    expect(sock.sent).toHaveLength(0);

    gateway.handleSubscribe(sock as unknown as WebSocket, { all: true });
    gateway.handleDisconnect(sock as unknown as WebSocket);
    emitTick(sampleQuote);
    expect(sock.sent).toHaveLength(0);

    gateway.onModuleDestroy();
    expect(unsub).toHaveBeenCalledTimes(1);
  });
});
