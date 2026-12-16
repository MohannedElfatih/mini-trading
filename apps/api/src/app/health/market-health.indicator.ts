import { Injectable } from '@nestjs/common';
import {
  HealthIndicatorResult,
  HealthIndicatorService,
} from '@nestjs/terminus';
import { MarketEngineService } from '../market/market-engine.service';

@Injectable()
export class MarketHealthIndicator {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    private readonly market: MarketEngineService,
  ) {}

  isHealthy(key: string): HealthIndicatorResult {
    const indicator = this.healthIndicatorService.check(key);
    const symbols = this.market.getLiveQuotes().length;
    if (symbols > 0) {
      return indicator.up({ symbols });
    }
    return indicator.down({ reason: 'No symbols loaded' });
  }
}
