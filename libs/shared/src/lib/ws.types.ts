import type { LiveQuote } from './market.types';

export type ConnectionStatus = 'connecting' | 'live' | 'reconnecting' | 'disconnected';
export type TickDirection = 'up' | 'down' | 'flat';

export interface SubscribePayload {
  all?: boolean;
  symbols?: string[];
}

export interface PingPayload {
  ts?: number;
}

/** Standard NestJS WsAdapter `{ event, data }` envelope for client -> server messages. */
export type WsClientMessage =
  | { event: 'subscribe'; data: SubscribePayload }
  | { event: 'unsubscribe'; data: SubscribePayload }
  | { event: 'ping'; data?: PingPayload };

/** Standard NestJS WsAdapter `{ event, data }` envelope for server -> client messages. */
export type WsServerMessage =
  | { event: 'snapshot'; data: { quotes: LiveQuote[]; ts: number } }
  | { event: 'quote_tick'; data: LiveQuote }
  | { event: 'pong'; data: { ts: number } }
  | { event: 'error'; data: { message: string } };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === 'string');
}

export function isSubscribePayload(value: unknown): value is SubscribePayload {
  if (!isRecord(value)) return false;
  return (
    (value['all'] === undefined || typeof value['all'] === 'boolean') &&
    (value['symbols'] === undefined || isStringArray(value['symbols']))
  );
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
  switch (value['event']) {
    case 'subscribe':
    case 'unsubscribe':
      return isSubscribePayload(value['data']);
    case 'ping':
      return (
        value['data'] === undefined ||
        (isRecord(value['data']) &&
          (value['data']['ts'] === undefined || typeof value['data']['ts'] === 'number'))
      );
    default:
      return false;
  }
}

export function isWsServerMessage(value: unknown): value is WsServerMessage {
  if (!isRecord(value)) return false;
  const data = value['data'];
  switch (value['event']) {
    case 'snapshot':
      return (
        isRecord(data) &&
        typeof data['ts'] === 'number' &&
        Array.isArray(data['quotes']) &&
        data['quotes'].every(isLiveQuote)
      );
    case 'quote_tick':
      return isLiveQuote(data);
    case 'pong':
      return isRecord(data) && typeof data['ts'] === 'number';
    case 'error':
      return isRecord(data) && typeof data['message'] === 'string';
    default:
      return false;
  }
}
