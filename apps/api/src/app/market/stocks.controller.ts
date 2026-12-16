import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import type { StockDetail, StockHistoryResponse, StockListResponse } from '@sarwa/shared';
import { MarketEngineService } from './market-engine.service';
import { ListStocksQueryDto, StockHistoryQueryDto, SymbolParamDto } from './stocks.dto';

@Controller('stocks')
export class StocksController {
  constructor(private readonly market: MarketEngineService) {}

  @Get()
  list(@Query() query: ListStocksQueryDto): StockListResponse {
    return { stocks: this.market.getAllSummaries(query.q), timestamp: Date.now() };
  }

  @Get(':symbol')
  detail(@Param() { symbol }: SymbolParamDto): StockDetail {
    const detail = this.market.getDetail(symbol);
    if (!detail) throw new NotFoundException(`Unknown symbol: ${symbol}`);
    return detail;
  }

  @Get(':symbol/history')
  history(
    @Param() { symbol }: SymbolParamDto,
    @Query() { period }: StockHistoryQueryDto,
  ): StockHistoryResponse {
    const history = this.market.getHistory(symbol, period);
    if (!history) throw new NotFoundException(`Unknown symbol: ${symbol}`);
    return history;
  }
}
