import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { MarketModule } from '../market/market.module';
import { HealthController } from './health.controller';
import { MarketHealthIndicator } from './market-health.indicator';

@Module({
  imports: [TerminusModule, MarketModule],
  controllers: [HealthController],
  providers: [MarketHealthIndicator],
})
export class HealthModule {}
