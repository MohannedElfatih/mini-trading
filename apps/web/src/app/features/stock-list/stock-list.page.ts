import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  LucideArrowDown,
  LucideArrowUp,
  LucideArrowUpDown,
  LucideSearch,
  LucideStar,
  LucideTriangleAlert,
  LucideX,
} from '@lucide/angular';
import type { StockSummary } from '@sarwa/shared';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';
import { MarketSocketService } from '../../core/market-socket.service';
import { injectStocksQuery, injectToggleWatchlistMutation, injectWatchlistQuery } from '../../core/market.queries';
import { MarketStore } from '../../state/market.store';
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
    LucideTriangleAlert,
    LucideX,
    ...HlmButtonImports,
    ...HlmCardImports,
    ...HlmInputImports,
    ...HlmSkeletonImports,
    ...HlmTableImports,
    ...HlmTabsImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="flex flex-col gap-6">
      <div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight">Market Overview</h1>
          <p class="text-sm text-muted-foreground">Live US equities &amp; ETFs</p>
        </div>
        @if (stocks().length > 0) {
          <p class="flex items-center gap-2 text-sm tabular-nums" data-testid="market-breadth">
            <span class="text-gain">{{ breadth().advancing }} Advancing</span>
            <span class="text-muted-foreground">·</span>
            <span class="text-loss">{{ breadth().declining }} Declining</span>
          </p>
        }
      </div>

      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div hlmTabs [tab]="filter()" (tabActivated)="filter.set($any($event))">
          <div hlmTabsList aria-label="Filter stocks">
            <button hlmTabsTrigger="all" data-testid="tab-all" type="button">All Stocks ({{ stocks().length }})</button>
            <button hlmTabsTrigger="watchlist" data-testid="tab-watchlist" type="button">Watchlist ({{ watchedCount() }})</button>
          </div>
        </div>
        <div class="relative w-full sm:max-w-xs">
          <svg lucideSearch class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"></svg>
          <input
            hlmInput
            type="search"
            class="w-full pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
            placeholder="Search symbol, name or sector"
            aria-label="Search stocks"
            data-testid="stock-search"
            [value]="search()"
            (input)="onSearch($event)"
          />
          @if (search()) {
            <button
              hlmBtn
              variant="ghost"
              size="icon"
              type="button"
              class="absolute top-1/2 right-1 size-7 -translate-y-1/2"
              aria-label="Clear search"
              (click)="search.set('')"
            >
              <svg lucideX class="size-4"></svg>
            </button>
          }
        </div>
      </div>

      @if (stocksQuery.isPending()) {
        <div class="overflow-hidden rounded-lg border" data-testid="stock-list-loading" aria-busy="true">
          @for (i of skeletonRows; track i) {
            <div class="flex items-center gap-4 border-b px-4 py-3 last:border-b-0">
              <hlm-skeleton class="size-8 rounded-md" />
              <div class="flex flex-1 flex-col gap-1.5">
                <hlm-skeleton class="h-4 w-16" />
                <hlm-skeleton class="h-3 w-32" />
              </div>
              <hlm-skeleton class="hidden h-6 w-20 sm:block" />
              <hlm-skeleton class="h-4 w-20" />
              <hlm-skeleton class="h-5 w-16" />
            </div>
          }
        </div>
      } @else if (stocksQuery.isError()) {
        <section hlmCard class="items-center py-10 text-center" data-testid="stock-list-error" role="alert">
          <div hlmCardContent class="flex flex-col items-center gap-3">
            <svg lucideTriangleAlert class="size-8 text-loss"></svg>
            <h2 hlmCardTitle>Couldn't load stocks</h2>
            <p hlmCardDescription>{{ stocksQuery.error().message || 'Something went wrong.' }}</p>
            <button hlmBtn type="button" (click)="stocksQuery.refetch()">Try again</button>
          </div>
        </section>
      } @else if (filter() === 'watchlist' && watchedCount() === 0) {
        <section hlmCard class="items-center py-12 text-center" data-testid="empty-watchlist">
          <div hlmCardContent class="flex flex-col items-center gap-3">
            <svg lucideStar class="size-8 text-muted-foreground"></svg>
            <h2 hlmCardTitle>No stocks in your watchlist yet</h2>
            <p hlmCardDescription>Tap the star next to any stock to track it here.</p>
            <button hlmBtn variant="outline" type="button" (click)="filter.set('all')">Browse All Stocks</button>
          </div>
        </section>
      } @else if (rows().length === 0) {
        <section hlmCard class="items-center py-12 text-center" data-testid="empty-search">
          <div hlmCardContent class="flex flex-col items-center gap-3">
            <svg lucideSearch class="size-8 text-muted-foreground"></svg>
            <h2 hlmCardTitle>No results for "{{ search() }}"</h2>
            <p hlmCardDescription>Try a different symbol, company or sector.</p>
            <button hlmBtn variant="outline" type="button" (click)="search.set('')">Clear search</button>
          </div>
        </section>
      } @else {
        <div hlmTableContainer class="rounded-lg border">
          <table hlmTable data-testid="stock-list-table">
            <thead hlmTHead>
              <tr hlmTr>
                <th hlmTh class="w-12"><span class="sr-only">Watchlist</span></th>
                @for (col of columns; track col.key) {
                  <th hlmTh [class]="col.class" [attr.aria-sort]="ariaSort(col.key)">
                    <button
                      type="button"
                      class="inline-flex items-center gap-1 font-medium hover:text-foreground"
                      [class.text-foreground]="sortKey() === col.key"
                      [attr.data-testid]="'sort-' + col.key"
                      (click)="toggleSort(col.key)"
                    >
                      {{ col.label }}
                      @if (sortKey() !== col.key) {
                        <svg lucideArrowUpDown class="size-3.5 opacity-50"></svg>
                      } @else if (sortDir() === 'asc') {
                        <svg lucideArrowUp class="size-3.5"></svg>
                      } @else {
                        <svg lucideArrowDown class="size-3.5"></svg>
                      }
                    </button>
                  </th>
                  @if (col.key === 'symbol') {
                    <th hlmTh class="hidden sm:table-cell">Trend</th>
                  }
                }
              </tr>
            </thead>
            <tbody hlmTBody>
              @for (stock of rows(); track stock.symbol) {
                <tr
                  sarwaStockRow
                  [stock]="stock"
                  [isWatched]="watchedSet().has(stock.symbol)"
                  (toggleWatch)="toggleWatch($event)"
                  (selectStock)="open($event)"
                ></tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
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
