import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const WIDTH = 88;
const HEIGHT = 28;
const PAD = 2;

let nextId = 0;

@Component({
  selector: 'app-sparkline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-block align-middle', '[class.text-gain]': 'positive()', '[class.text-loss]': '!positive()' },
  template: `
    <svg [attr.width]="width" [attr.height]="height" [attr.viewBox]="'0 0 ' + width + ' ' + height" aria-hidden="true" class="overflow-visible">
      @if (geometry(); as g) {
        <defs>
          <linearGradient [attr.id]="gradientId" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0.28" />
            <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
          </linearGradient>
        </defs>
        <path [attr.d]="g.area" [attr.fill]="'url(#' + gradientId + ')'" />
        <polyline
          [attr.points]="g.line"
          fill="none"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          [class]="positive() ? 'stroke-gain' : 'stroke-loss'"
        />
      } @else {
        <line [attr.x1]="pad" [attr.x2]="width - pad" [attr.y1]="height / 2" [attr.y2]="height / 2" class="stroke-muted-foreground/40" stroke-dasharray="2 3" />
      }
    </svg>
  `,
})
export class SparklineComponent {
  readonly points = input.required<number[]>();
  readonly positive = input.required<boolean>();

  protected readonly width = WIDTH;
  protected readonly height = HEIGHT;
  protected readonly pad = PAD;
  protected readonly gradientId = `sarwa-spark-${nextId++}`;

  protected readonly geometry = computed(() => {
    const pts = this.points().filter((p) => Number.isFinite(p));
    if (pts.length < 2) return null;
    const min = Math.min(...pts);
    const range = Math.max(...pts) - min || 1;
    const step = (WIDTH - PAD * 2) / (pts.length - 1);
    const coords = pts.map((p, i) => [
      +(PAD + i * step).toFixed(2),
      +(HEIGHT - PAD - ((p - min) / range) * (HEIGHT - PAD * 2)).toFixed(2),
    ]);
    const line = coords.map(([x, y]) => `${x},${y}`).join(' ');
    const area = `M${coords[0][0]},${HEIGHT} L${coords.map(([x, y]) => `${x},${y}`).join(' L')} L${coords[coords.length - 1][0]},${HEIGHT} Z`;
    return { line, area };
  });
}
