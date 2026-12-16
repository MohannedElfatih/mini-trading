import { Component, computed, input } from '@angular/core';

const WIDTH = 88;
const HEIGHT = 28;
const PAD = 2;

let nextId = 0;

@Component({
  selector: 'app-sparkline',
  host: {
    class: 'inline-block align-middle',
    '[class.text-gain]': 'positive()',
    '[class.text-loss]': '!positive()',
  },
  templateUrl: './sparkline.component.html',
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
