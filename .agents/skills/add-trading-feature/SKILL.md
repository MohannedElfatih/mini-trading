---
name: add-trading-feature
description: Add a new REST endpoint, WebSocket message, or Angular signal-based feature to the Sarwa Nx workspace following project rules. Use when adding a trading/watchlist/quote capability end to end.
---

# Add a trading feature

Read first: `AGENTS.md` and the four files in `.agents/rules/`.

## 1. Contract (`libs/shared`)
1. Add request/response interfaces and any WS message union member in `libs/shared/src/` and export from `src/index.ts`.
2. `pnpm exec nx build shared` must pass.

## 2. REST endpoint (`apps/api`)
1. Generate: `pnpm exec nx g @nx/nest:resource <name> --project=api --directory=apps/api/src/app/<name>` (check `--help`).
2. Make DTOs classes with `class-validator` decorators; the global `ValidationPipe` (whitelist + transform) enforces them.
3. Controller routes inherit the `/api` prefix. Keep logic in the service.
4. Verify: `pnpm exec nx build api`, then `curl localhost:3000/api/<route>`.

## 3. WebSocket message (`/ws`)
1. Add the message type to the shared union.
2. Handle it in `MarketStreamGateway` (`@WebSocketGateway({ path: WS_PATH })` via `@nestjs/platform-ws`): validate payload, track per-socket subscriptions, remove them in `handleDisconnect`.
3. Never block the event loop in tick generation.

## 4. Angular feature (`apps/web`)
1. Generate: `pnpm exec nx g @nx/angular:component <path> --standalone --changeDetection=OnPush --inline-style` — then delete any `styles:` block; templates use inline Tailwind.
2. REST data: a `@tanstack/angular-query` `injectQuery` / `injectMutation`; for mutations use optimistic update + rollback.
3. Live/UI state: an `@ngrx/signals` `signalStore` with plain methods (no `rxMethod`).
4. Compose with Spartan primitives from `@spartan-ng/helm/*`; show loading/empty/error states; numbers get `tabular-nums`.
5. Add the route to `apps/web/src/app/app.routes.ts` (lazy `loadComponent`).

## 5. Verify
`pnpm exec nx build api`, `pnpm exec nx build web`, `pnpm lint`. Confirm no `@tanstack/angular-query-experimental`, `lucide-angular` or `@ngrx/store` in `package.json`.
