import { Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
} from '@nestjs/websockets';
import {
  isWsClientMessage,
  WS_PATH,
  type LiveQuote,
  type WsServerMessage,
} from '@sarwa/shared';
import { WebSocket, type RawData } from 'ws';
import { MarketEngineService } from '../market/market-engine.service';

interface ClientState {
  all: boolean;
  symbols: Set<string>;
}

@WebSocketGateway({ path: WS_PATH })
export class MarketStreamGateway
  implements
    OnGatewayConnection<WebSocket>,
    OnGatewayDisconnect<WebSocket>,
    OnModuleInit,
    OnModuleDestroy
{
  private readonly logger = new Logger(MarketStreamGateway.name);
  private readonly clients = new Map<WebSocket, ClientState>();
  private unsubscribe: (() => void) | null = null;

  constructor(private readonly market: MarketEngineService) {}

  onModuleInit(): void {
    this.unsubscribe = this.market.onTick((quote) => this.broadcast(quote));
  }

  onModuleDestroy(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
    for (const socket of this.clients.keys()) socket.close();
    this.clients.clear();
  }

  handleConnection(client: WebSocket): void {
    this.clients.set(client, { all: false, symbols: new Set() });
    this.logger.log(`Client connected (${this.clients.size} total)`);

    client.on('message', (data: RawData) =>
      this.handleMessage(client, data.toString()),
    );
    client.on('error', () => this.handleDisconnect(client));
  }

  handleDisconnect(client: WebSocket): void {
    if (this.clients.delete(client)) {
      this.logger.log(`Client disconnected (${this.clients.size} total)`);
    }
  }

  private handleMessage(socket: WebSocket, raw: string): void {
    const state = this.clients.get(socket);
    if (!state) return;

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return this.send(socket, { type: 'error', message: 'Invalid JSON' });
    }
    if (!isWsClientMessage(parsed)) {
      return this.send(socket, { type: 'error', message: 'Invalid message' });
    }

    switch (parsed.type) {
      case 'subscribe': {
        if (parsed.all) state.all = true;
        for (const s of parsed.symbols ?? []) {
          state.symbols.add(s.trim().toUpperCase());
        }
        const quotes = state.all
          ? this.market.getLiveQuotes()
          : this.market.getLiveQuotes([...state.symbols]);
        return this.send(socket, { type: 'snapshot', quotes, ts: Date.now() });
      }
      case 'unsubscribe':
        if (parsed.all) state.all = false;
        for (const s of parsed.symbols ?? []) {
          state.symbols.delete(s.trim().toUpperCase());
        }
        return;
      case 'ping':
        return this.send(socket, { type: 'pong', ts: Date.now() });
    }
  }

  private broadcast(quote: LiveQuote): void {
    const payload = JSON.stringify({
      type: 'quote_tick',
      quote,
    } satisfies WsServerMessage);
    for (const [socket, state] of this.clients) {
      if (
        socket.readyState === WebSocket.OPEN &&
        (state.all || state.symbols.has(quote.symbol))
      ) {
        socket.send(payload);
      }
    }
  }

  private send(socket: WebSocket, message: WsServerMessage): void {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  }
}
