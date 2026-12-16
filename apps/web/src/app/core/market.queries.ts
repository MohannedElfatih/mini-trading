import { inject } from '@angular/core';
import type { Timeframe, WatchlistResponse } from '@sarwa/shared';
import { injectMutation, injectQuery, QueryClient } from '@tanstack/angular-query';
import { MarketApiService } from './market-api.service';

export const marketKeys = {
  all: ['market'] as const,
  stocks: () => [...marketKeys.all, 'stocks'] as const,
  stock: (symbol: string) => [...marketKeys.all, 'stock', symbol.toUpperCase()] as const,
  history: (symbol: string, period: Timeframe) =>
    [...marketKeys.all, 'history', symbol.toUpperCase(), period] as const,
  watchlist: () => [...marketKeys.all, 'watchlist'] as const,
};

export function injectStocksQuery() {
  const api = inject(MarketApiService);
  return injectQuery(() => ({
    queryKey: marketKeys.stocks(),
    queryFn: () => api.getStocks(),
  }));
}

export function injectStockDetailQuery(symbol: () => string) {
  const api = inject(MarketApiService);
  return injectQuery(() => ({
    queryKey: marketKeys.stock(symbol()),
    queryFn: () => api.getStock(symbol()),
    enabled: !!symbol(),
  }));
}

export function injectStockHistoryQuery(symbol: () => string, period: () => Timeframe) {
  const api = inject(MarketApiService);
  return injectQuery(() => ({
    queryKey: marketKeys.history(symbol(), period()),
    queryFn: () => api.getStockHistory(symbol(), period()),
    enabled: !!symbol(),
  }));
}

export function injectWatchlistQuery() {
  const api = inject(MarketApiService);
  return injectQuery(() => ({
    queryKey: marketKeys.watchlist(),
    queryFn: () => api.getWatchlist(),
  }));
}

export function injectToggleWatchlistMutation() {
  const api = inject(MarketApiService);
  const queryClient = inject(QueryClient);

  return injectMutation(() => ({
    mutationFn: ({ symbol, isWatched }: { symbol: string; isWatched: boolean }) =>
      isWatched ? api.removeFromWatchlist(symbol) : api.addToWatchlist(symbol),
    onMutate: async ({ symbol, isWatched }: { symbol: string; isWatched: boolean }) => {
      const key = marketKeys.watchlist();
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<WatchlistResponse>(key);
      const sym = symbol.toUpperCase();
      const current = previous?.symbols ?? [];
      const symbols = isWatched
        ? current.filter((s) => s.toUpperCase() !== sym)
        : current.some((s) => s.toUpperCase() === sym)
          ? current
          : [...current, sym];
      queryClient.setQueryData<WatchlistResponse>(key, {
        updatedAt: previous?.updatedAt ?? Date.now(),
        symbols,
      });
      return { previous };
    },
    onError: (
      _err: Error,
      _vars: { symbol: string; isWatched: boolean },
      context: { previous: WatchlistResponse | undefined } | undefined,
    ) => {
      if (context?.previous) queryClient.setQueryData(marketKeys.watchlist(), context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: marketKeys.watchlist() }),
  }));
}
