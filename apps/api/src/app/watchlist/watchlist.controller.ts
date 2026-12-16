import { Controller, Delete, Get, Inject, NotFoundException, Param, Put } from '@nestjs/common';
import type { WatchlistResponse } from '@sarwa/shared';
import { MarketEngineService } from '../market/market-engine.service';
import { SymbolParamDto } from '../market/stocks.dto';
import { WATCHLIST_REPOSITORY, type WatchlistRepository } from './watchlist.repository';

@Controller('watchlist')
export class WatchlistController {
  constructor(
    @Inject(WATCHLIST_REPOSITORY) private readonly repo: WatchlistRepository,
    private readonly market: MarketEngineService,
  ) {}

  @Get()
  async list(): Promise<WatchlistResponse> {
    return this.respond(await this.repo.getSymbols());
  }

  @Put(':symbol')
  async add(@Param() { symbol }: SymbolParamDto): Promise<WatchlistResponse> {
    if (!this.market.hasSymbol(symbol)) throw new NotFoundException(`Unknown symbol: ${symbol}`);
    return this.respond(await this.repo.addSymbol(symbol));
  }

  @Delete(':symbol')
  async remove(@Param() { symbol }: SymbolParamDto): Promise<WatchlistResponse> {
    return this.respond(await this.repo.removeSymbol(symbol));
  }

  private respond(symbols: string[]): WatchlistResponse {
    return { symbols, updatedAt: Date.now() };
  }
}
