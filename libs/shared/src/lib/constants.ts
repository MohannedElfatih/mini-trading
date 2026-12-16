export const TIMEFRAMES = ['1D', '1W', '1M', '3M', '1Y', 'ALL'] as const;

export type Timeframe = (typeof TIMEFRAMES)[number];

export function isTimeframe(value: string): value is Timeframe {
  return (TIMEFRAMES as readonly string[]).includes(value);
}

export const WS_PATH = '/ws';
export const API_PREFIX = '/api';
