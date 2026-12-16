import { computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import type { ConnectionStatus, LiveQuote, TickDirection } from '@sarwa/shared';

export interface MarketState {
  quotes: Record<string, LiveQuote>;
  tickDirection: Record<string, TickDirection>;
  tickSeq: Record<string, number>;
  connectionStatus: ConnectionStatus;
  lastTickAt: number | null;
}

const initialState: MarketState = {
  quotes: {},
  tickDirection: {},
  tickSeq: {},
  connectionStatus: 'connecting',
  lastTickAt: null,
};

export const MarketStore = signalStore(
  { providedIn: 'root' },
  withState<MarketState>(initialState),
  withComputed(({ connectionStatus, quotes }) => ({
    isLive: computed(() => connectionStatus() === 'live'),
    quoteCount: computed(() => Object.keys(quotes()).length),
  })),
  withMethods((store) => ({
    applySnapshot(incoming: LiveQuote[]): void {
      const quotes = { ...store.quotes() };
      const tickDirection = { ...store.tickDirection() };
      let lastTickAt = store.lastTickAt();
      for (const q of incoming) {
        quotes[q.symbol] = q;
        tickDirection[q.symbol] ??= 'flat';
        lastTickAt = Math.max(lastTickAt ?? 0, q.timestamp);
      }
      patchState(store, { quotes, tickDirection, lastTickAt });
    },
    applyTick(quote: LiveQuote): void {
      const prev = store.quotes()[quote.symbol];
      const direction: TickDirection =
        prev && quote.price > prev.price ? 'up' : prev && quote.price < prev.price ? 'down' : 'flat';
      patchState(store, {
        quotes: { ...store.quotes(), [quote.symbol]: quote },
        tickDirection: { ...store.tickDirection(), [quote.symbol]: direction },
        tickSeq: { ...store.tickSeq(), [quote.symbol]: (store.tickSeq()[quote.symbol] ?? 0) + 1 },
        lastTickAt: quote.timestamp,
      });
    },
    setConnectionStatus(status: ConnectionStatus): void {
      patchState(store, { connectionStatus: status });
    },
    reset(): void {
      patchState(store, initialState);
    },
  })),
);
