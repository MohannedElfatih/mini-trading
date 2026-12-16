import { HealthIndicatorService } from '@nestjs/terminus';
import { describe, expect, it, vi } from 'vitest';
import type { MarketEngineService } from '../market/market-engine.service';
import { MarketHealthIndicator } from './market-health.indicator';

describe('MarketHealthIndicator', () => {
  it('reports up with loaded symbol count when engine has quotes', () => {
    const market = {
      getLiveQuotes: vi.fn(() => [{ symbol: 'AAPL' }, { symbol: 'NVDA' }]),
    } as unknown as MarketEngineService;
    const indicator = new MarketHealthIndicator(new HealthIndicatorService(), market);

    expect(indicator.isHealthy('marketEngine')).toEqual({
      marketEngine: { status: 'up', symbols: 2 },
    });
  });

  it('reports down when no symbols are loaded', () => {
    const market = {
      getLiveQuotes: vi.fn(() => []),
    } as unknown as MarketEngineService;
    const indicator = new MarketHealthIndicator(new HealthIndicatorService(), market);

    expect(indicator.isHealthy('marketEngine')).toEqual({
      marketEngine: { status: 'down', reason: 'No symbols loaded' },
    });
  });
});
