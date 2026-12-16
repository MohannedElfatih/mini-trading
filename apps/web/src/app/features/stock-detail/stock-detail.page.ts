import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-stock-detail-page',
  template: `<h1 class="text-xl font-semibold tracking-tight">{{ symbol() }}</h1>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockDetailPage {
  readonly symbol = input.required<string>();
}
