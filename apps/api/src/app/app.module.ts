import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { MarketModule } from './market/market.module';
import { StreamModule } from './stream/stream.module';
import { WatchlistModule } from './watchlist/watchlist.module';

@Module({
  imports: [MarketModule, StreamModule, WatchlistModule],
  controllers: [HealthController],
})
export class AppModule {}
