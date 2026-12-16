import { Module } from '@nestjs/common';
import { MarketModule } from '../market/market.module';
import { MarketStreamGateway } from './market-stream.gateway';

@Module({
  imports: [MarketModule],
  providers: [MarketStreamGateway],
})
export class StreamModule {}
