import { DestroyRef, Injectable, inject } from '@angular/core';
import { isWsServerMessage, WS_PATH, type WsClientMessage } from '@sarwa/shared';
import { MarketStore } from '../state/market.store';

const PING_INTERVAL_MS = 25_000;
const BASE_DELAY_MS = 500;
const MAX_DELAY_MS = 10_000;

@Injectable({ providedIn: 'root' })
export class MarketSocketService {
  private readonly store = inject(MarketStore);

  private socket: WebSocket | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private attempt = 0;
  private intentionalClose = false;

  private allCount = 0;
  private readonly symbolCounts = new Map<string, number>();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.disconnect());
  }

  connect(): void {
    if (this.socket) return;
    this.intentionalClose = false;
    this.clearReconnect();
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${protocol}//${window.location.host}${WS_PATH}`);
    this.socket = socket;

    socket.addEventListener('open', () => {
      this.attempt = 0;
      this.store.setConnectionStatus('live');
      this.startPing();
      this.replaySubscriptions();
    });
    socket.addEventListener('message', (event) => this.handleMessage(event.data));
    socket.addEventListener('close', () => {
      if (this.socket !== socket) return;
      this.socket = null;
      this.stopPing();
      if (this.intentionalClose) {
        this.store.setConnectionStatus('disconnected');
        return;
      }
      this.store.setConnectionStatus('reconnecting');
      this.scheduleReconnect();
    });
    socket.addEventListener('error', () => socket.close());
  }

  disconnect(): void {
    this.intentionalClose = true;
    this.clearReconnect();
    this.stopPing();
    const socket = this.socket;
    this.socket = null;
    socket?.close();
    this.store.setConnectionStatus('disconnected');
  }

  subscribeAll(): () => void {
    this.allCount++;
    if (this.allCount === 1) this.send({ event: 'subscribe', data: { all: true } });
    this.connect();
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.allCount--;
      if (this.allCount === 0) this.send({ event: 'unsubscribe', data: { all: true } });
    };
  }

  subscribeSymbols(symbols: string[]): () => void {
    const list = [...new Set(symbols.map((s) => s.toUpperCase()))];
    const added: string[] = [];
    for (const s of list) {
      const n = this.symbolCounts.get(s) ?? 0;
      this.symbolCounts.set(s, n + 1);
      if (n === 0) added.push(s);
    }
    if (added.length) this.send({ event: 'subscribe', data: { symbols: added } });
    this.connect();
    let released = false;
    return () => {
      if (released) return;
      released = true;
      const removed: string[] = [];
      for (const s of list) {
        const n = (this.symbolCounts.get(s) ?? 0) - 1;
        if (n <= 0) {
          this.symbolCounts.delete(s);
          removed.push(s);
        } else {
          this.symbolCounts.set(s, n);
        }
      }
      if (removed.length) this.send({ event: 'unsubscribe', data: { symbols: removed } });
    };
  }

  private send(message: WsClientMessage): void {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
  }

  private replaySubscriptions(): void {
    if (this.allCount > 0) this.send({ event: 'subscribe', data: { all: true } });
    const symbols = [...this.symbolCounts.keys()];
    if (symbols.length) this.send({ event: 'subscribe', data: { symbols } });
  }

  private handleMessage(data: unknown): void {
    if (typeof data !== 'string') return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(data);
    } catch {
      return;
    }
    if (!isWsServerMessage(parsed)) return;
    switch (parsed.event) {
      case 'snapshot':
        this.store.applySnapshot(parsed.data.quotes);
        break;
      case 'quote_tick':
        this.store.applyTick(parsed.data);
        break;
      case 'pong':
        break;
      case 'error':
        console.warn('[market-socket] server error:', parsed.data.message);
        break;
    }
  }

  private startPing(): void {
    this.stopPing();
    this.pingTimer = setInterval(
      () => this.send({ event: 'ping', data: { ts: Date.now() } }),
      PING_INTERVAL_MS,
    );
  }

  private stopPing(): void {
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.pingTimer = null;
  }

  private scheduleReconnect(): void {
    const delay = Math.min(BASE_DELAY_MS * 2 ** this.attempt, MAX_DELAY_MS) + Math.random() * 250;
    this.attempt++;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private clearReconnect(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
  }
}
