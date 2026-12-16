# Developer Notes (Handwritten)

A table below already explains the architectural decisions but I wanted to expand a bit more.

- "Quicker" frameworks like React are flexible but unclear architecturally and require gathering community packages for core features like form validation. Opinionated frameworks also help AI agents as they struggle with architecture, and have ready made MCPs.

- Monorepo might be overkill for a simple application, but it helps in the long run. I thought of using Bun instead of pnpm, but pnpm is mature and with Nx caching we don't need Bun's speed.

- NgRx redux pattern is tedious to work with, so I chose ngrx/signals instead.


I also want to document some of the pitfalls AI fell into. These are small scale, but emphasize why AI-generated code can add technical debt.

 
- Constantly using deprecated packages, even after given MCP and access to latest docs e.g. Angular withFetch().
- Writing Health/WebSocket implementations instead of using NestJS provided packages (Terminus & platform-ws).
- Using **document** and **localStorage** in ThemeService, which would break future SSR compatibility.

# Mini Trading App

A small trading app: a live-updating stock list, a stock detail page with an interactive chart, and a persisted watchlist. Angular 22 web app, NestJS 12 API, one Nx monorepo.

## Overview

- **Stock list** – 18 US stocks and ETFs streamed over WebSocket. Rows flash on each tick (green/red) and show a sparkline. Sortable, searchable, with a watchlist star per row.
- **Stock detail** – [`lightweight-charts`](https://github.com/tradingview/lightweight-charts) v5 chart over `1D` / `1W` / `1M` / `3M` / `1Y` / `ALL`, Area/Candlestick toggle, crosshair price scrubbing, live updates on `1D`, key stats and range bars.
- **Watchlist** – persisted on the server; toggles update the UI optimistically and roll back on error.

Market data is simulated: a deterministic OHLCV history generator plus a live GBM (geometric Brownian motion) tick simulator. No external data provider or API key is needed.

## Quick start

Prerequisites: Node.js 24+, pnpm 9+.

```bash
pnpm install
pnpm dev
```

| Service | URL |
| --- | --- |
| Web UI | http://localhost:4200 |
| API | http://localhost:3000/api |
| WebSocket | ws://localhost:3000/ws |

The web dev server proxies `/api` and `/ws` to port 3000 (`apps/web/proxy.conf.json`), so the browser only talks to `:4200`.

Other commands (all run through Nx):

```bash
pnpm build   # nx run-many -t build
pnpm lint    # nx run-many -t lint
pnpm test    # nx run-many -t test
pnpm e2e     # Playwright E2E smoke test
```

**Windows:** if Nx fails with a socket/daemon error caused by a long `%TEMP%` path, set a short directory first, e.g. `$env:NX_SOCKET_DIR = "C:\tmp\nx"` (PowerShell).

## Architecture and key decisions

| Area | Choice | Why |
| --- | --- | --- |
| Frameworks | Angular 22 (signals-first, zoneless, OnPush) + NestJS 12 on Fastify | Opinionated, standardized frameworks keep code quality consistent across developers, and both have official MCP/tooling that AI agents can use well |
| Monorepo | Nx 24 + pnpm | First-class Angular/NestJS generators, caching, module boundaries. pnpm is mature, stable on Windows, strict about dependencies and disk-efficient |
| UI | Spartan UI (Helm components in `libs/ui/*`) + Tailwind CSS v4 | Accessible ready-made primitives so basic controls aren't hand-styled; inline Tailwind utilities, no component `.css` files |
| State | `@ngrx/signals` `signalStore` for live quotes; `@tanstack/angular-query` for REST | The store is plain TypeScript methods only (no `rxMethod`, no classic NgRx boilerplate) for high-frequency WebSocket ticks. Query handles REST caching and optimistic watchlist mutations |
| Packages | No deprecated packages | `@tanstack/angular-query` (not `-experimental`), `@lucide/angular` (not `lucide-angular`), `@spartan-ng/cli` + `@spartan-ng/brain`, `lightweight-charts@5` |
| Backend | NestJS 12 + Fastify, `class-validator`/`class-transformer` DTOs, `@nestjs/platform-ws`, `@nestjs/terminus` | Validated REST, standard `@WebSocketGateway({ path: '/ws' })` via `WsAdapter`, and standardized `/api/health` checks via Terminus |
| Persistence | `WatchlistRepository` interface (DI token `WATCHLIST_REPOSITORY`) backed by atomic JSON file writes to `data/watchlist.json` (git-ignored) | Works with zero setup; moving to Postgres/Redis means providing another implementation |
| Contracts | `@sarwa/shared` (`libs/shared`) | One source of truth for DTOs, WS message unions and runtime type guards (`isWsClientMessage`, `isWsServerMessage`) used by both apps |

## Project layout

```
apps/
  api/src/app/
    market/       stocks controller + DTOs, market engine, history generator, seed data
    stream/       /ws gateway (MarketStreamGateway via @nestjs/platform-ws)
    watchlist/    controller, repository interface, JSON file repository
    health/       @nestjs/terminus health module, controller & market indicator
  web/src/app/
    core/         API client, TanStack queries, WebSocket service, theme
    state/        market.store.ts (@ngrx/signals)
    features/
      stock-list/    page, row, sparkline
      stock-detail/  page, chart
libs/
  shared/         @sarwa/shared: types, constants, formatters, WS guards
  ui/             Spartan Helm primitives (badge, button, card, input, separator,
                  skeleton, table, tabs, tooltip, utils)
.agents/          rules/ and skills/ for AI agents
.github/          workflows/ci.yml
e2e/              Playwright end-to-end smoke test
docs/             ai-workflow.md
AGENTS.md  PLAN.md  .mcp.json  .vscode/mcp.json
```

## API reference

Base URL `http://localhost:3000/api`. Symbols are case-insensitive (upper-cased server-side); unknown symbols return `404`.

| Method | Path | Description |
| --- | --- | --- |
| GET | `/health` | Liveness check |
| GET | `/stocks?q=` | All stocks, optional text filter → `{ stocks, timestamp }` |
| GET | `/stocks/:symbol` | Detail with stats → `StockDetail` |
| GET | `/stocks/:symbol/history?period=` | Candles; `period` is one of `1D 1W 1M 3M 1Y ALL` (default `1D`) |
| GET | `/watchlist` | → `{ symbols, updatedAt }` |
| PUT | `/watchlist/:symbol` | Add a symbol |
| DELETE | `/watchlist/:symbol` | Remove a symbol |

### WebSocket `/ws`

Types live in `libs/shared/src/lib/ws.types.ts`.

| Direction | Message | Shape |
| --- | --- | --- |
| client → server | `subscribe` | `{ event: 'subscribe', data: { all?: boolean, symbols?: string[] } }` |
| client → server | `unsubscribe` | `{ event: 'unsubscribe', data: { all?: boolean, symbols?: string[] } }` |
| client → server | `ping` | `{ event: 'ping', data?: { ts?: number } }` |
| server → client | `snapshot` | `{ event: 'snapshot', data: { quotes: LiveQuote[], ts } }` – returned by `@SubscribeMessage('subscribe')` |
| server → client | `quote_tick` | `{ event: 'quote_tick', data: LiveQuote }` |
| server → client | `pong` | `{ event: 'pong', data: { ts } }` |
| server → client | `error` | `{ event: 'error', data: { message } }` |

## AI workflow

This repo was built with an orchestrator agent dispatching worker agents into isolated Git worktrees, guided by committed rules, a skill, and MCP servers. See:

- [`docs/ai-workflow.md`](docs/ai-workflow.md) – how it worked and what the verification gates caught
- [`AGENTS.md`](AGENTS.md) – architecture rationale and strict rules for agents
- [`PLAN.md`](PLAN.md) – phase DAG, gates and execution status
- [`.mcp.json`](.mcp.json) – Nx, Angular CLI and Spartan UI MCP servers
- [`.agents/`](.agents) – topic rules and the `add-trading-feature` skill
