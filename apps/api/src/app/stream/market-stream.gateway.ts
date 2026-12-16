import { Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import {
  isSubscribePayload,
  WS_PATH,
  type LiveQuote,
  type WsServerMessage,
} from '@sarwa/shared';
import { WebSocket } from 'ws';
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
  }

  handleDisconnect(client: WebSocket): void {
    if (this.clients.delete(client)) {
      this.logger.log(`Client disconnected (${this.clients.size} total)`);
    }
  }

  @SubscribeMessage('subscribe')
  handleSubscribe(
    @ConnectedSocket() client: WebSocket,
    @MessageBody() payload: unknown,
  ): WsServerMessage {
    const state = this.clients.get(client);
    if (!state || !isSubscribePayload(payload)) {
      return { event: 'error', data: { message: 'Invalid subscribe payload' } };
    }
    if (payload.all) state.all = true;
    for (const s of payload.symbols ?? []) {
      state.symbols.add(s.trim().toUpperCase());
    }
    const quotes = state.all
      ? this.market.getLiveQuotes()
      : this.market.getLiveQuotes([...state.symbols]);
    return { event: 'snapshot', data: { quotes, ts: Date.now() } };
  }

  @SubscribeMessage('unsubscribe')
  handleUnsubscribe(
    @ConnectedSocket() client: WebSocket,
    @MessageBody() payload: unknown,
  ): WsServerMessage | void {
    const state = this.clients.get(client);
    if (!state || !isSubscribePayload(payload)) {
      return { event: 'error', data: { message: 'Invalid unsubscribe payload' } };
    }
    if (payload.all) state.all = false;
    for (const s of payload.symbols ?? []) {
      state.symbols.delete(s.trim().toUpperCase());
    }
  }

  @SubscribeMessage('ping')
  handlePing(): WsServerMessage {
    return { event: 'pong', data: { ts: Date.now() } };
  }

  private broadcast(quote: LiveQuote): void {
    const payload = JSON.stringify({
      event: 'quote_tick',
      data: quote,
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
}
