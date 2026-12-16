import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowLeft, LucideStar, LucideTriangleAlert } from '@lucide/angular';
import {
  formatCompactCurrency,
  formatCurrency,
  formatPercent,
  formatSignedDelta,
  formatVolume,
  TIMEFRAMES,
  type Timeframe,
} from '@sarwa/shared';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { MarketSocketService } from '../../core/market-socket.service';
import {
  injectStockDetailQuery,
  injectStockHistoryQuery,
  injectToggleWatchlistMutation,
  injectWatchlistQuery,
} from '../../core/market.queries';
import { ThemeService } from '../../core/theme.service';
import { MarketStore } from '../../state/market.store';
import { StockChartComponent } from './stock-chart.component';

interface Scrub {
  price: number;
  time: number;
}

@Component({
  selector: 'app-stock-detail-page',
  imports: [
    RouterLink,
    LucideArrowLeft,
    LucideStar,
    LucideTriangleAlert,
    HlmBadgeImports,
    HlmButtonImports,
    HlmCardImports,
    HlmSeparatorImports,
    HlmSkeletonImports,
    StockChartComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-6">
      <div>
        <a hlmBtn variant="ghost" size="sm" routerLink="/" data-testid="back-to-markets">
          <svg lucideArrowLeft class="size-4"></svg>
          Back to Markets
        </a>
      </div>

      @if (detailQuery.isPending()) {
        <div class="flex flex-col gap-6" data-testid="detail-loading">
          <div class="flex flex-col gap-2">
            <div hlmSkeleton class="h-9 w-40"></div>
            <div hlmSkeleton class="h-5 w-64"></div>
          </div>
          <div hlmSkeleton class="h-12 w-56"></div>
          <div hlmSkeleton class="h-96 w-full rounded-xl"></div>
          <div hlmSkeleton class="h-64 w-full rounded-xl"></div>
        </div>
      } @else if (detailQuery.isError() || !detail()) {
        <section hlmCard class="items-center py-10 text-center" data-testid="detail-error">
          <svg lucideTriangleAlert class="size-8 text-muted-foreground"></svg>
          <h2 class="text-lg font-semibold">Stock not found</h2>
          <p class="max-w-sm text-sm text-muted-foreground">
            We could not load {{ normalizedSymbol() }}. It may not exist or the service is unavailable.
          </p>
          <div class="flex gap-2">
            <button hlmBtn variant="outline" type="button" data-testid="detail-retry" (click)="detailQuery.refetch()">
              Retry
            </button>
            <a hlmBtn routerLink="/">Back to Markets</a>
          </div>
        </section>
      } @else {
        @let d = detail()!;
        <section class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div class="flex flex-col gap-2">
            <div class="flex flex-wrap items-baseline gap-x-3">
              <h1 class="text-2xl font-bold tracking-tight sm:text-3xl" data-testid="detail-symbol">{{ d.symbol }}</h1>
              <span class="text-muted-foreground">{{ d.name }}</span>
            </div>
            <div class="flex gap-2">
              <span hlmBadge variant="secondary">{{ d.exchange }}</span>
              <span hlmBadge variant="secondary">{{ d.sector }}</span>
            </div>
          </div>
          <button
            hlmBtn
            variant="outline"
            type="button"
            data-testid="detail-star-btn"
            [attr.aria-pressed]="isStarred()"
            (click)="toggleWatch()"
          >
            <svg
              lucideStar
              class="size-4"
              [class.fill-amber-400]="isStarred()"
              [class.text-amber-400]="isStarred()"
            ></svg>
            {{ isStarred() ? 'Watching' : 'Add to Watchlist' }}
          </button>
        </section>

        <section class="flex flex-col gap-1">
          @for (seq of [tickSeq()]; track seq) {
            <span
              class="w-fit rounded-md px-1 text-4xl font-bold tracking-tight tabular-nums"
              [class.animate-tick-up]="!scrub() && tickDirection() === 'up'"
              [class.animate-tick-down]="!scrub() && tickDirection() === 'down'"
              data-testid="detail-price"
              >{{ formatPrice(heroPrice()) }}</span
            >
          }
          <div class="flex flex-wrap items-center gap-x-2 text-sm tabular-nums">
            <span class="font-medium" [class.text-gain]="heroDelta().change >= 0" [class.text-loss]="heroDelta().change < 0">
              {{ signedDelta(heroDelta().change) }} ({{ pct(heroDelta().percent) }})
            </span>
            <span class="text-muted-foreground">{{ caption() }}</span>
          </div>
        </section>

        <section hlmCard class="gap-3 p-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap gap-1" role="group" aria-label="Timeframe">
              @for (tf of timeframes; track tf) {
                <button
                  hlmBtn
                  size="sm"
                  type="button"
                  [variant]="selectedPeriod() === tf ? 'secondary' : 'ghost'"
                  [attr.aria-pressed]="selectedPeriod() === tf"
                  [attr.data-testid]="'period-' + tf"
                  (click)="selectedPeriod.set(tf)"
                >
                  {{ tf }}
                </button>
              }
            </div>
            <div class="flex gap-1" role="group" aria-label="Chart type">
              <button
                hlmBtn
                size="sm"
                type="button"
                [variant]="chartMode() === 'area' ? 'secondary' : 'ghost'"
                [attr.aria-pressed]="chartMode() === 'area'"
                data-testid="chart-mode-area"
                (click)="chartMode.set('area')"
              >
                Area
              </button>
              <button
                hlmBtn
                size="sm"
                type="button"
                [variant]="chartMode() === 'candles' ? 'secondary' : 'ghost'"
                [attr.aria-pressed]="chartMode() === 'candles'"
                data-testid="chart-mode-candles"
                (click)="chartMode.set('candles')"
              >
                Candles
              </button>
            </div>
          </div>

          @if (historyQuery.isPending()) {
            <div hlmSkeleton class="h-72 w-full sm:h-96" data-testid="chart-loading"></div>
          } @else if (historyQuery.isError() || candles().length === 0) {
            <div class="flex h-72 flex-col items-center justify-center gap-3 sm:h-96" data-testid="chart-error">
              <p class="text-sm text-muted-foreground">Could not load price history.</p>
              <button hlmBtn variant="outline" size="sm" type="button" (click)="historyQuery.refetch()">Retry</button>
            </div>
          } @else {
            <app-stock-chart
              [candles]="candles()"
              [period]="selectedPeriod()"
              [chartMode]="chartMode()"
              [positive]="periodPositive()"
              [isDark]="theme.isDark()"
              [liveQuote]="live()"
              (crosshairMove)="scrub.set($event)"
            />
          }
        </section>

        <section hlmCard class="gap-4 p-4 sm:p-6">
          <h2 class="text-base font-semibold">Key Market Stats</h2>
          <div class="grid gap-4 sm:grid-cols-2">
            @for (r of ranges(); track r.label) {
              <div class="flex flex-col gap-2">
                <span class="text-xs font-medium text-muted-foreground">{{ r.label }}</span>
                <div class="flex items-center gap-3 text-sm tabular-nums">
                  <span>{{ formatPrice(r.low) }}</span>
                  <div class="relative h-1.5 flex-1 rounded-full bg-muted">
                    <span
                      class="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-foreground"
                      [style.left.%]="r.pct"
                    ></span>
                  </div>
                  <span>{{ formatPrice(r.high) }}</span>
                </div>
              </div>
            }
          </div>
          <hr hlmSeparator />
          <dl class="grid grid-cols-2 gap-4 sm:grid-cols-4">
            @for (s of statItems(); track s.label) {
              <div class="flex flex-col gap-0.5">
                <dt class="text-xs text-muted-foreground">{{ s.label }}</dt>
                <dd class="text-sm font-medium tabular-nums">{{ s.value }}</dd>
              </div>
            }
          </dl>
          <hr hlmSeparator />
          <div class="flex flex-col gap-2">
            <h3 class="text-sm font-semibold">About {{ d.name }}</h3>
            <p class="text-sm leading-relaxed text-muted-foreground">{{ d.description }}</p>
          </div>
        </section>
      }
    </div>
  `,
})
export class StockDetailPage {
  readonly symbol = input.required<string>();
  readonly normalizedSymbol = computed(() => this.symbol().trim().toUpperCase());

  protected readonly timeframes = TIMEFRAMES;
  protected readonly selectedPeriod = signal<Timeframe>('1D');
  protected readonly chartMode = signal<'area' | 'candles'>('area');
  protected readonly scrub = signal<Scrub | null>(null);

  private readonly socket = inject(MarketSocketService);
  private readonly store = inject(MarketStore);
  protected readonly theme = inject(ThemeService);

  protected readonly detailQuery = injectStockDetailQuery(this.normalizedSymbol);
  protected readonly historyQuery = injectStockHistoryQuery(this.normalizedSymbol, this.selectedPeriod);
  private readonly watchlistQuery = injectWatchlistQuery();
  private readonly toggleMutation = injectToggleWatchlistMutation();

  protected readonly detail = computed(() => this.detailQuery.data());
  protected readonly candles = computed(() => this.historyQuery.data()?.candles ?? []);
  protected readonly live = computed(() => this.store.quotes()[this.normalizedSymbol()] ?? null);
  protected readonly tickDirection = computed(() => this.store.tickDirection()[this.normalizedSymbol()] ?? 'flat');
  protected readonly tickSeq = computed(() => this.store.tickSeq()[this.normalizedSymbol()] ?? 0);

  protected readonly isStarred = computed(() =>
    (this.watchlistQuery.data()?.symbols ?? []).some((s) => s.toUpperCase() === this.normalizedSymbol()),
  );

  private readonly livePrice = computed(() => this.live()?.price ?? this.detail()?.price ?? 0);

  protected readonly periodDelta = computed(() => {
    const ref = this.historyQuery.data()?.referenceClose;
    const price = this.livePrice();
    if (this.selectedPeriod() === '1D') {
      const q = this.live();
      const d = this.detail();
      return { change: q?.change ?? d?.change ?? 0, percent: q?.changePercent ?? d?.changePercent ?? 0 };
    }
    if (!ref) return { change: 0, percent: 0 };
    return { change: price - ref, percent: ((price - ref) / ref) * 100 };
  });

  protected readonly periodPositive = computed(() => this.periodDelta().change >= 0);

  protected readonly heroPrice = computed(() => this.scrub()?.price ?? this.livePrice());

  protected readonly heroDelta = computed(() => {
    const s = this.scrub();
    const ref = this.historyQuery.data()?.referenceClose;
    if (s && ref) return { change: s.price - ref, percent: ((s.price - ref) / ref) * 100 };
    return this.periodDelta();
  });

  protected readonly caption = computed(() => {
    const s = this.scrub();
    if (s) return this.formatTime(s.time);
    const p = this.selectedPeriod();
    return p === '1D' ? 'Today' : `Past ${p}`;
  });

  protected readonly ranges = computed(() => {
    const st = this.detail()?.stats;
    if (!st) return [];
    const price = this.livePrice();
    const q = this.live();
    const dayLow = q ? Math.min(st.dayLow, q.low || st.dayLow) : st.dayLow;
    const dayHigh = q ? Math.max(st.dayHigh, q.high || st.dayHigh) : st.dayHigh;
    const pos = (lo: number, hi: number) =>
      hi > lo ? Math.min(100, Math.max(0, ((price - lo) / (hi - lo)) * 100)) : 50;
    return [
      { label: 'Day Range', low: dayLow, high: dayHigh, pct: pos(dayLow, dayHigh) },
      { label: '52-Week Range', low: st.week52Low, high: st.week52High, pct: pos(st.week52Low, st.week52High) },
    ];
  });

  protected readonly statItems = computed(() => {
    const d = this.detail();
    if (!d) return [];
    const st = d.stats;
    return [
      { label: 'Open', value: formatCurrency(st.open, d.currency) },
      { label: 'Prev Close', value: formatCurrency(st.prevClose, d.currency) },
      { label: 'Volume', value: formatVolume(this.live()?.volume ?? st.volume) },
      { label: 'Avg Volume', value: formatVolume(st.avgVolume) },
      { label: 'Market Cap', value: formatCompactCurrency(st.marketCap, d.currency) },
      { label: 'P/E Ratio', value: st.peRatio == null ? '—' : st.peRatio.toFixed(1) },
      { label: 'Sector', value: d.sector },
      { label: 'Exchange', value: d.exchange },
    ];
  });

  constructor() {
    effect((onCleanup) => {
      const sym = this.normalizedSymbol();
      if (!sym) return;
      const unsub = this.socket.subscribeSymbols([sym]);
      onCleanup(unsub);
    });
    // a stale crosshair reading must not outlive its data
    effect(() => {
      this.selectedPeriod();
      this.chartMode();
      this.scrub.set(null);
    });
  }

  protected formatPrice(v: number): string {
    return formatCurrency(v, this.detail()?.currency);
  }
  protected signedDelta(v: number): string {
    return formatSignedDelta(v, this.detail()?.currency);
  }
  protected pct(v: number): string {
    return formatPercent(v);
  }

  protected toggleWatch(): void {
    this.toggleMutation.mutate({ symbol: this.normalizedSymbol(), isWatched: this.isStarred() });
  }

  private formatTime(seconds: number): string {
    const intraday = this.selectedPeriod() === '1D' || this.selectedPeriod() === '1W';
    return new Date(seconds * 1000).toLocaleString(
      'en-US',
      intraday
        ? { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }
        : { year: 'numeric', month: 'short', day: 'numeric' },
    );
  }
}
