import type { LiveQuote } from './market.types';

export type ConnectionStatus = 'connecting' | 'live' | 'reconnecting' | 'disconnected';
export type TickDirection = 'up' | 'down' | 'flat';

export type WsClientMessage =
  | { type: 'subscribe'; all?: boolean; symbols?: string[] }
  | { type: 'unsubscribe'; all?: boolean; symbols?: string[] }
  | { type: 'ping'; ts?: number };

export type WsServerMessage =
  | { type: 'snapshot'; quotes: LiveQuote[]; ts: number }
  | { type: 'quote_tick'; quote: LiveQuote }
  | { type: 'pong'; ts: number }
  | { type: 'error'; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === 'string');
}

function isLiveQuote(value: unknown): value is LiveQuote {
  if (!isRecord(value)) return false;
  return (
    typeof value['symbol'] === 'string' &&
    (['price', 'change', 'changePercent', 'high', 'low', 'volume', 'timestamp'] as const).every(
      (k) => typeof value[k] === 'number',
    )
  );
}

export function isWsClientMessage(value: unknown): value is WsClientMessage {
  if (!isRecord(value)) return false;
  switch (value['type']) {
    case 'subscribe':
    case 'unsubscribe':
      return (
        (value['all'] === undefined || typeof value['all'] === 'boolean') &&
        (value['symbols'] === undefined || isStringArray(value['symbols']))
      );
    case 'ping':
      return value['ts'] === undefined || typeof value['ts'] === 'number';
    default:
      return false;
  }
}

export function isWsServerMessage(value: unknown): value is WsServerMessage {
  if (!isRecord(value)) return false;
  switch (value['type']) {
    case 'snapshot':
      return (
        typeof value['ts'] === 'number' &&
        Array.isArray(value['quotes']) &&
        value['quotes'].every(isLiveQuote)
      );
    case 'quote_tick':
      return isLiveQuote(value['quote']);
    case 'pong':
      return typeof value['ts'] === 'number';
    case 'error':
      return typeof value['message'] === 'string';
    default:
      return false;
  }
}
