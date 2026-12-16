import { Route } from '@angular/router';

export const appRoutes: Route[] = [
  {
    path: '',
    loadComponent: () => import('./features/stock-list/stock-list.page').then((m) => m.StockListPage),
  },
  {
    path: 'stocks/:symbol',
    loadComponent: () =>
      import('./features/stock-detail/stock-detail.page').then((m) => m.StockDetailPage),
  },
  { path: '**', redirectTo: '' },
];
