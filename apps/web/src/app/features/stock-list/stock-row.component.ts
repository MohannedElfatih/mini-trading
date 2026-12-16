import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { LucideStar } from '@lucide/angular';
import {
  formatCompactCurrency,
  formatCurrency,
  formatPercent,
  formatSignedDelta,
  formatVolume,
  type StockSummary,
} from '@sarwa/shared';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { MarketStore } from '../../state/market.store';
import { SparklineComponent } from './sparkline.component';

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'tr[sarwaStockRow]',
  imports: [LucideStar, SparklineComponent, ...HlmButtonImports, ...HlmTableImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cursor-pointer border-b transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none',
    tabindex: '0',
    '[attr.data-testid]': '"stock-row-" + stock().symbol',
    '(click)': 'selectStock.emit(stock().symbol)',
    '(keydown.enter)': 'selectStock.emit(stock().symbol)',
    '(keydown.space)': 'onSpace($event)',
  },
  template: `
    <td hlmTd class="w-12 px-2">
      <button
        hlmBtn
        variant="ghost"
        size="icon"
        type="button"
        [attr.data-testid]="'star-btn-' + stock().symbol"
        [attr.aria-label]="(isWatched() ? 'Remove ' : 'Add ') + stock().symbol + (isWatched() ? ' from' : ' to') + ' watchlist'"
        [attr.aria-pressed]="isWatched()"
        (click)="$event.stopPropagation(); toggleWatch.emit(stock().symbol)"
        (keydown.enter)="$event.stopPropagation()"
        (keydown.space)="$event.stopPropagation()"
      >
        <svg lucideStar class="size-4" [class]="isWatched() ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground'"></svg>
      </button>
    </td>
    <td hlmTd>
      <div class="flex flex-col">
        <div class="flex items-center gap-2">
          <span class="font-semibold">{{ stock().symbol }}</span>
          <span class="hidden rounded border border-border px-1.5 py-px text-[10px] text-muted-foreground md:inline">
            {{ stock().sector }} · {{ stock().exchange }}
          </span>
        </div>
        <span class="max-w-48 truncate text-xs text-muted-foreground">{{ stock().name }}</span>
      </div>
    </td>
    <td hlmTd class="hidden sm:table-cell">
      <app-sparkline [points]="sparkPoints()" [positive]="changePercent() >= 0" />
    </td>
    <td hlmTd class="text-right font-medium tabular-nums">
      <span class="inline-block rounded px-1.5 py-0.5" [class]="flashClass()">{{ priceText() }}</span>
    </td>
    <td hlmTd class="text-right tabular-nums">
      <div class="flex items-center justify-end gap-2">
        <span class="hidden text-xs sm:inline" [class]="colorClass()">{{ deltaText() }}</span>
        <span class="rounded-md px-1.5 py-0.5 text-xs font-medium" [class]="pillClass()">{{ percentText() }}</span>
      </div>
    </td>
    <td hlmTd class="hidden text-right text-muted-foreground tabular-nums sm:table-cell">{{ volumeText() }}</td>
    <td hlmTd class="hidden text-right text-muted-foreground tabular-nums md:table-cell">{{ marketCapText() }}</td>
  `,
})
export class StockRowComponent {
  private readonly store = inject(MarketStore);

  readonly stock = input.required<StockSummary>();
  readonly isWatched = input.required<boolean>();
  readonly toggleWatch = output<string>();
  readonly selectStock = output<string>();

  protected readonly quote = computed(() => this.store.quotes()[this.stock().symbol]);
  protected readonly price = computed(() => this.quote()?.price ?? this.stock().price);
  protected readonly change = computed(() => this.quote()?.change ?? this.stock().change);
  protected readonly changePercent = computed(() => this.quote()?.changePercent ?? this.stock().changePercent);
  protected readonly volume = computed(() => this.quote()?.volume ?? this.stock().volume);

  protected readonly priceText = computed(() => formatCurrency(this.price(), this.stock().currency));
  protected readonly deltaText = computed(() => formatSignedDelta(this.change(), this.stock().currency));
  protected readonly percentText = computed(() => formatPercent(this.changePercent()));
  protected readonly volumeText = computed(() => formatVolume(this.volume()));
  protected readonly marketCapText = computed(() => formatCompactCurrency(this.stock().marketCap));

  protected readonly sparkPoints = computed(() => {
    const base = this.stock().sparkline;
    const live = this.quote()?.price;
    return live === undefined || base.length === 0 ? base : [...base.slice(0, -1), live];
  });

  protected readonly colorClass = computed(() => (this.changePercent() >= 0 ? 'text-gain' : 'text-loss'));
  protected readonly pillClass = computed(() =>
    this.changePercent() >= 0 ? 'bg-gain/15 text-gain' : 'bg-loss/15 text-loss',
  );

  protected readonly flash = signal<'up' | 'down' | null>(null);
  protected readonly flashClass = computed(() => {
    const f = this.flash();
    return f === 'up' ? 'animate-tick-up' : f === 'down' ? 'animate-tick-down' : '';
  });

  private readonly seq = computed(() => this.store.tickSeq()[this.stock().symbol]);
  private lastSeq: number | undefined;

  constructor() {
    effect((onCleanup) => {
      const seq = this.seq();
      if (seq === undefined || seq === this.lastSeq) return;
      const first = this.lastSeq === undefined;
      this.lastSeq = seq;
      const dir = untracked(() => this.store.tickDirection()[this.stock().symbol]);
      if (first || !dir || dir === 'flat') return;
      // Drop the class, then re-apply on a later task so the CSS animation restarts.
      this.flash.set(null);
      let clear: ReturnType<typeof setTimeout> | undefined;
      const start = setTimeout(() => {
        this.flash.set(dir);
        clear = setTimeout(() => this.flash.set(null), 750);
      }, 20);
      onCleanup(() => {
        clearTimeout(start);
        clearTimeout(clear);
      });
    });
  }

  protected onSpace(event: Event): void {
    event.preventDefault();
    this.selectStock.emit(this.stock().symbol);
  }
}
