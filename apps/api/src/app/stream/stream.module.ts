import { Module } from '@nestjs/common';
import { MarketModule } from '../market/market.module';
import { MarketStreamService } from './market-stream.service';

@Module({
  imports: [MarketModule],
  providers: [MarketStreamService],
  exports: [MarketStreamService],
})
export class StreamModule {}
