import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-stock-list-page',
  template: `<h1 class="text-xl font-semibold tracking-tight">Markets</h1>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockListPage {}
