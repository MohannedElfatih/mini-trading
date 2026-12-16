import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  MemoryHealthIndicator,
} from '@nestjs/terminus';
import { MarketHealthIndicator } from './market-health.indicator';

const MAX_HEAP_BYTES = 512 * 1024 * 1024;

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly memory: MemoryHealthIndicator,
    private readonly marketHealth: MarketHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.marketHealth.isHealthy('marketEngine'),
      () => this.memory.checkHeap('memoryHeap', MAX_HEAP_BYTES),
    ]);
  }
}
