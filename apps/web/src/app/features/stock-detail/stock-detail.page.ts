import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowLeft, LucideStar, LucideTriangleExclamationPoint } from '@lucide/angular';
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
import { MarketSocketService } from '@web/core/market-socket.service';
import {
  injectStockDetailQuery,
  injectStockHistoryQuery,
  injectToggleWatchlistMutation,
  injectWatchlistQuery,
} from '@web/core/market.queries';
import { ThemeService } from '@web/core/theme.service';
import { MarketStore } from '@web/state/market.store';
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
    LucideTriangleExclamationPoint,
    HlmBadgeImports,
    HlmButtonImports,
    HlmCardImports,
    HlmSeparatorImports,
    HlmSkeletonImports,
    StockChartComponent,
  ],
  templateUrl: './stock-detail.page.html',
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
  protected readonly historyQuery = injectStockHistoryQuery(
    this.normalizedSymbol,
    this.selectedPeriod,
  );
  private readonly watchlistQuery = injectWatchlistQuery();
  private readonly toggleMutation = injectToggleWatchlistMutation();

  protected readonly detail = computed(() => this.detailQuery.data());
  protected readonly candles = computed(() => this.historyQuery.data()?.candles ?? []);
  protected readonly live = computed(() => this.store.quotes()[this.normalizedSymbol()] ?? null);
  protected readonly tickDirection = computed(
    () => this.store.tickDirection()[this.normalizedSymbol()] ?? 'flat',
  );
  protected readonly tickSeq = computed(() => this.store.tickSeq()[this.normalizedSymbol()] ?? 0);

  protected readonly isStarred = computed(() =>
    (this.watchlistQuery.data()?.symbols ?? []).some(
      (s) => s.toUpperCase() === this.normalizedSymbol(),
    ),
  );

  private readonly livePrice = computed(() => this.live()?.price ?? this.detail()?.price ?? 0);

  protected readonly periodDelta = computed(() => {
    const ref = this.historyQuery.data()?.referenceClose;
    const price = this.livePrice();
    if (this.selectedPeriod() === '1D') {
      const q = this.live();
      const d = this.detail();
      return {
        change: q?.change ?? d?.change ?? 0,
        percent: q?.changePercent ?? d?.changePercent ?? 0,
      };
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
      {
        label: '52-Week Range',
        low: st.week52Low,
        high: st.week52High,
        pct: pos(st.week52Low, st.week52High),
      },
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
