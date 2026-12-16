import { Module } from '@nestjs/common';
import { MarketEngineService } from './market-engine.service';
import { StocksController } from './stocks.controller';

@Module({
  controllers: [StocksController],
  providers: [MarketEngineService],
  exports: [MarketEngineService],
})
export class MarketModule {}
