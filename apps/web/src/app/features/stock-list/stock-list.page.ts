import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  LucideArrowDown,
  LucideArrowUp,
  LucideArrowUpDown,
  LucideSearch,
  LucideStar,
  LucideTriangleExclamationPoint,
  LucideX,
} from '@lucide/angular';
import type { StockSummary } from '@sarwa/shared';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';
import { MarketSocketService } from '@web/core/market-socket.service';
import {
  injectStocksQuery,
  injectToggleWatchlistMutation,
  injectWatchlistQuery,
} from '@web/core/market.queries';
import { MarketStore } from '@web/state/market.store';
import { StockRowComponent } from './stock-row.component';

type SortKey = 'symbol' | 'price' | 'changePercent' | 'volume' | 'marketCap';
type SortDir = 'asc' | 'desc';
type Filter = 'all' | 'watchlist';

interface Column {
  key: SortKey;
  label: string;
  class: string;
}

@Component({
  selector: 'app-stock-list-page',
  imports: [
    StockRowComponent,
    LucideArrowDown,
    LucideArrowUp,
    LucideArrowUpDown,
    LucideSearch,
    LucideStar,
    LucideTriangleExclamationPoint,
    LucideX,
    ...HlmButtonImports,
    ...HlmCardImports,
    ...HlmInputImports,
    ...HlmSkeletonImports,
    ...HlmTableImports,
    ...HlmTabsImports,
  ],
  templateUrl: './stock-list.page.html',
})
export class StockListPage {
  private readonly socket = inject(MarketSocketService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly store = inject(MarketStore);

  protected readonly stocksQuery = injectStocksQuery();
  private readonly watchlistQuery = injectWatchlistQuery();
  private readonly toggleMutation = injectToggleWatchlistMutation();

  protected readonly skeletonRows = Array.from({ length: 9 }, (_, i) => i);
  protected readonly columns: Column[] = [
    { key: 'symbol', label: 'Stock', class: '' },
    { key: 'price', label: 'Price', class: 'text-right' },
    { key: 'changePercent', label: '1D Change', class: 'text-right' },
    { key: 'volume', label: 'Volume', class: 'hidden text-right sm:table-cell' },
    { key: 'marketCap', label: 'Market Cap', class: 'hidden text-right md:table-cell' },
  ];

  protected readonly filter = signal<Filter>('all');
  protected readonly search = signal('');
  protected readonly sortKey = signal<SortKey>('marketCap');
  protected readonly sortDir = signal<SortDir>('desc');

  protected readonly stocks = computed(() => this.stocksQuery.data()?.stocks ?? []);
  protected readonly watchedSet = computed(
    () => new Set((this.watchlistQuery.data()?.symbols ?? []).map((s) => s.toUpperCase())),
  );
  protected readonly watchedCount = computed(
    () => this.stocks().filter((s) => this.watchedSet().has(s.symbol)).length,
  );

  protected readonly breadth = computed(() => {
    const quotes = this.store.quotes();
    let advancing = 0;
    let declining = 0;
    for (const s of this.stocks()) {
      const pct = quotes[s.symbol]?.changePercent ?? s.changePercent;
      if (pct > 0) advancing++;
      else if (pct < 0) declining++;
    }
    return { advancing, declining };
  });

  protected readonly rows = computed<StockSummary[]>(() => {
    const term = this.search().trim().toLowerCase();
    const watched = this.watchedSet();
    const onlyWatched = this.filter() === 'watchlist';
    const filtered = this.stocks().filter(
      (s) =>
        (!onlyWatched || watched.has(s.symbol)) &&
        (!term ||
          s.symbol.toLowerCase().includes(term) ||
          s.name.toLowerCase().includes(term) ||
          s.sector.toLowerCase().includes(term)),
    );
    const quotes = this.store.quotes();
    const key = this.sortKey();
    const dir = this.sortDir() === 'asc' ? 1 : -1;
    const value = (s: StockSummary): number | string => {
      const q = quotes[s.symbol];
      switch (key) {
        case 'symbol':
          return s.symbol;
        case 'price':
          return q?.price ?? s.price;
        case 'changePercent':
          return q?.changePercent ?? s.changePercent;
        case 'volume':
          return q?.volume ?? s.volume;
        case 'marketCap':
          return s.marketCap;
      }
    };
    return filtered.sort((a, b) => {
      const av = value(a);
      const bv = value(b);
      const cmp = typeof av === 'string' ? av.localeCompare(bv as string) : av - (bv as number);
      return cmp * dir;
    });
  });

  constructor() {
    const unsub = this.socket.subscribeAll();
    this.destroyRef.onDestroy(unsub);
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  protected toggleSort(key: SortKey): void {
    if (this.sortKey() === key) {
      this.sortDir.update((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortKey.set(key);
      this.sortDir.set(key === 'symbol' ? 'asc' : 'desc');
    }
  }

  protected ariaSort(key: SortKey): 'ascending' | 'descending' | 'none' {
    if (this.sortKey() !== key) return 'none';
    return this.sortDir() === 'asc' ? 'ascending' : 'descending';
  }

  protected toggleWatch(symbol: string): void {
    this.toggleMutation.mutate({ symbol, isWatched: this.watchedSet().has(symbol) });
  }

  protected open(symbol: string): void {
    void this.router.navigate(['/stocks', symbol]);
  }
}
