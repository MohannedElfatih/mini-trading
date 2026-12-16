import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { CandlePoint, LiveQuote, Timeframe } from '@sarwa/shared';
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  createChart,
  CrosshairMode,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts';

type ChartMode = 'area' | 'candles';
type ChartSeries = ISeriesApi<'Area'> | ISeriesApi<'Candlestick'>;

const GAIN = '#10b981';
const LOSS = '#ef4444';

@Component({
  selector: 'app-stock-chart',
  template: `<div #chartContainer class="h-72 w-full sm:h-96" data-testid="stock-chart"></div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full' },
})
export class StockChartComponent {
  readonly candles = input.required<CandlePoint[]>();
  readonly period = input.required<Timeframe>();
  readonly chartMode = input.required<ChartMode>();
  readonly positive = input.required<boolean>();
  readonly isDark = input.required<boolean>();
  readonly liveQuote = input<LiveQuote | null>(null);
  readonly crosshairMove = output<{ price: number; time: number } | null>();

  private readonly container = viewChild.required<ElementRef<HTMLDivElement>>('chartContainer');
  private readonly destroyRef = inject(DestroyRef);
  private readonly ready = signal(false);

  private chart: IChartApi | null = null;
  private series: ChartSeries | null = null;
  private seriesMode: ChartMode | null = null;

  constructor() {
    afterNextRender(() => {
      const el = this.container().nativeElement;
      const chart = createChart(el, {
        autoSize: false,
        width: el.clientWidth,
        height: el.clientHeight,
        crosshair: { mode: CrosshairMode.Normal },
      });
      this.chart = chart;
      const observer = new ResizeObserver(() => {
        chart.applyOptions({ width: el.clientWidth, height: el.clientHeight });
      });
      observer.observe(el);
      chart.subscribeCrosshairMove((param) => {
        const series = this.series;
        const data = series && param.time !== undefined ? param.seriesData.get(series) : undefined;
        if (!data || typeof param.time !== 'number') {
          this.crosshairMove.emit(null);
          return;
        }
        const price = 'close' in data ? data.close : 'value' in data ? data.value : undefined;
        if (typeof price !== 'number') {
          this.crosshairMove.emit(null);
          return;
        }
        this.crosshairMove.emit({ price, time: param.time });
      });
      this.destroyRef.onDestroy(() => {
        observer.disconnect();
        chart.remove();
        this.chart = null;
        this.series = null;
      });
      this.ready.set(true);
    });

    // theme + timescale options
    effect(() => {
      if (!this.ready()) return;
      const dark = this.isDark();
      const intraday = this.period() === '1D' || this.period() === '1W';
      const text = dark ? '#a1a1aa' : '#52525b';
      const grid = dark ? 'rgba(161,161,170,0.10)' : 'rgba(82,82,91,0.10)';
      this.chart?.applyOptions({
        layout: {
          background: { type: ColorType.Solid, color: 'transparent' },
          textColor: text,
          attributionLogo: false,
        },
        grid: { vertLines: { color: grid }, horzLines: { color: grid } },
        rightPriceScale: { borderVisible: false },
        timeScale: { borderVisible: false, timeVisible: intraday, secondsVisible: false },
        crosshair: {
          vertLine: { color: text, labelBackgroundColor: dark ? '#3f3f46' : '#52525b' },
          horzLine: { color: text, labelBackgroundColor: dark ? '#3f3f46' : '#52525b' },
        },
      });
    });

    // series + data
    effect(() => {
      if (!this.ready()) return;
      const mode = this.chartMode();
      const candles = this.candles();
      const positive = this.positive();
      const chart = this.chart;
      if (!chart) return;
      if (this.seriesMode !== mode || !this.series) {
        if (this.series) chart.removeSeries(this.series);
        this.series =
          mode === 'area'
            ? chart.addSeries(AreaSeries, { lineWidth: 2, priceLineVisible: false })
            : chart.addSeries(CandlestickSeries, { priceLineVisible: false });
        this.seriesMode = mode;
      }
      const color = positive ? GAIN : LOSS;
      if (mode === 'area') {
        (this.series as ISeriesApi<'Area'>).applyOptions({
          lineColor: color,
          topColor: positive ? 'rgba(16,185,129,0.30)' : 'rgba(239,68,68,0.30)',
          bottomColor: positive ? 'rgba(16,185,129,0)' : 'rgba(239,68,68,0)',
        });
        (this.series as ISeriesApi<'Area'>).setData(
          candles.map((c) => ({ time: c.time as UTCTimestamp, value: c.close })),
        );
      } else {
        (this.series as ISeriesApi<'Candlestick'>).applyOptions({
          upColor: GAIN,
          downColor: LOSS,
          borderUpColor: GAIN,
          borderDownColor: LOSS,
          wickUpColor: GAIN,
          wickDownColor: LOSS,
        });
        (this.series as ISeriesApi<'Candlestick'>).setData(
          candles.map((c) => ({
            time: c.time as UTCTimestamp,
            open: c.open,
            high: c.high,
            low: c.low,
            close: c.close,
          })),
        );
      }
      chart.timeScale().fitContent();
    });

    // live 1D tick
    effect(() => {
      const quote = this.liveQuote();
      if (!this.ready() || !quote || this.period() !== '1D') return;
      untracked(() => {
        const candles = this.candles();
        const last = candles[candles.length - 1];
        const series = this.series;
        if (!last || !series) return;
        const time = last.time as UTCTimestamp;
        if (this.seriesMode === 'area') {
          (series as ISeriesApi<'Area'>).update({ time, value: quote.price });
        } else {
          (series as ISeriesApi<'Candlestick'>).update({
            time,
            open: last.open,
            high: Math.max(last.high, quote.price),
            low: Math.min(last.low, quote.price),
            close: quote.price,
          });
        }
      });
    });
  }
}
