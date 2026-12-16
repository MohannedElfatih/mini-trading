import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  API_PREFIX,
  type StockDetail,
  type StockHistoryResponse,
  type StockListResponse,
  type Timeframe,
  type WatchlistResponse,
} from '@sarwa/shared';
import { firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class MarketApiService {
  private readonly http = inject(HttpClient);

  getStocks(query?: string): Promise<StockListResponse> {
    const params = query ? new HttpParams().set('q', query) : undefined;
    return firstValueFrom(this.http.get<StockListResponse>(`${API_PREFIX}/stocks`, { params }));
  }

  getStock(symbol: string): Promise<StockDetail> {
    return firstValueFrom(this.http.get<StockDetail>(`${API_PREFIX}/stocks/${encodeURIComponent(symbol)}`));
  }

  getStockHistory(symbol: string, period: Timeframe): Promise<StockHistoryResponse> {
    return firstValueFrom(
      this.http.get<StockHistoryResponse>(`${API_PREFIX}/stocks/${encodeURIComponent(symbol)}/history`, {
        params: { period },
      }),
    );
  }

  getWatchlist(): Promise<WatchlistResponse> {
    return firstValueFrom(this.http.get<WatchlistResponse>(`${API_PREFIX}/watchlist`));
  }

  addToWatchlist(symbol: string): Promise<WatchlistResponse> {
    return firstValueFrom(
      this.http.put<WatchlistResponse>(`${API_PREFIX}/watchlist/${encodeURIComponent(symbol)}`, null),
    );
  }

  removeFromWatchlist(symbol: string): Promise<WatchlistResponse> {
    return firstValueFrom(
      this.http.delete<WatchlistResponse>(`${API_PREFIX}/watchlist/${encodeURIComponent(symbol)}`),
    );
  }
}
