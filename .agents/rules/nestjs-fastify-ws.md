# NestJS 12 + Fastify + WebSocket rules

- `apps/api` boots with `FastifyAdapter`, `@fastify/cors`, `WsAdapter` (`@nestjs/platform-ws`), global prefix `api`, and global `ValidationPipe({ whitelist: true, transform: true })` (see `apps/api/src/main.ts`).
- Request/response shapes are DTO classes decorated with `class-validator` / `class-transformer`; the wire contract types live in `@sarwa/shared`.
- One feature = one Nest module (`controller`/`gateway` + `service` + dtos). Keep controllers thin; logic in services.
- Health checks use `@nestjs/terminus` (`HealthModule`, `GET /api/health`).
- REST under `/api/*`. The live quote stream is a standard NestJS `@WebSocketGateway({ path: '/ws' })` (`MarketStreamGateway`) powered by `@nestjs/platform-ws` (the dev proxy forwards `/ws` to port 3000). Messages are typed discriminated unions from `@sarwa/shared`; validate inbound messages; clean up subscriptions in `handleDisconnect`.
- Watchlist persistence is a JSON file at `data/watchlist.json` (git-ignored); write atomically.
- Use Nest `Logger`, throw Nest HTTP exceptions with useful messages, never leak stack traces.
- Do not add `@nestjs/platform-express`.
