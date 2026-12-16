import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';
import { MarketModule } from './market/market.module';
import { StreamModule } from './stream/stream.module';
import { WatchlistModule } from './watchlist/watchlist.module';

@Module({
  imports: [HealthModule, MarketModule, StreamModule, WatchlistModule],
})
export class AppModule {}
