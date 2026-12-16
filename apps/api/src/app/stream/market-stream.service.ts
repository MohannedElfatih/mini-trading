import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import type { WebSocket } from '@fastify/websocket';
import { isWsClientMessage, WS_PATH, type LiveQuote, type WsServerMessage } from '@sarwa/shared';
import { MarketEngineService } from '../market/market-engine.service';

/** Minimal view of the Fastify instance that has @fastify/websocket registered. */
interface WebsocketRouter {
  get(path: string, opts: { websocket: true }, handler: (socket: WebSocket) => void): unknown;
}

interface ClientState {
  all: boolean;
  symbols: Set<string>;
}

const OPEN = 1;

@Injectable()
export class MarketStreamService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MarketStreamService.name);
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

  registerRoutes(fastify: WebsocketRouter): void {
    fastify.get(WS_PATH, { websocket: true }, (socket) => this.handleConnection(socket));
  }

  private handleConnection(socket: WebSocket): void {
    this.clients.set(socket, { all: false, symbols: new Set() });
    this.logger.log(`Client connected (${this.clients.size} total)`);

    socket.on('message', (data) => this.handleMessage(socket, data.toString()));
    const cleanup = () => {
      if (this.clients.delete(socket)) {
        this.logger.log(`Client disconnected (${this.clients.size} total)`);
      }
    };
    socket.on('close', cleanup);
    socket.on('error', cleanup);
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
        for (const s of parsed.symbols ?? []) state.symbols.add(s.trim().toUpperCase());
        const quotes = state.all
          ? this.market.getLiveQuotes()
          : this.market.getLiveQuotes([...state.symbols]);
        return this.send(socket, { type: 'snapshot', quotes, ts: Date.now() });
      }
      case 'unsubscribe':
        if (parsed.all) state.all = false;
        for (const s of parsed.symbols ?? []) state.symbols.delete(s.trim().toUpperCase());
        return;
      case 'ping':
        return this.send(socket, { type: 'pong', ts: Date.now() });
    }
  }

  private broadcast(quote: LiveQuote): void {
    const payload = JSON.stringify({ type: 'quote_tick', quote } satisfies WsServerMessage);
    for (const [socket, state] of this.clients) {
      if (socket.readyState === OPEN && (state.all || state.symbols.has(quote.symbol))) {
        socket.send(payload);
      }
    }
  }

  private send(socket: WebSocket, message: WsServerMessage): void {
    if (socket.readyState === OPEN) socket.send(JSON.stringify(message));
  }
}
