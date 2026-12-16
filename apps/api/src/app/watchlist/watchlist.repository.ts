export const WATCHLIST_REPOSITORY = Symbol('WATCHLIST_REPOSITORY');

export interface WatchlistRepository {
  getSymbols(): Promise<string[]>;
  addSymbol(symbol: string): Promise<string[]>;
  removeSymbol(symbol: string): Promise<string[]>;
}
