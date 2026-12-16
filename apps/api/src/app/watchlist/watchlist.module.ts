import { Module } from '@nestjs/common';
import { MarketModule } from '../market/market.module';
import { FileWatchlistRepository } from './file-watchlist.repository';
import { WatchlistController } from './watchlist.controller';
import { WATCHLIST_REPOSITORY } from './watchlist.repository';

@Module({
  imports: [MarketModule],
  controllers: [WatchlistController],
  providers: [{ provide: WATCHLIST_REPOSITORY, useClass: FileWatchlistRepository }],
})
export class WatchlistModule {}
