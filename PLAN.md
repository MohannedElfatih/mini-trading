# PLAN.md — Sarwa Mini Trading App

Nx 24 + pnpm monorepo: Angular 22 (zoneless, signals) web, NestJS 12 (Fastify) API, shared contracts, Spartan UI + Tailwind v4.

## Architectural decisions

| Decision | Choice | Why |
| --- | --- | --- |
| Monorepo | Nx 24 + pnpm | Generators, caching, boundaries; pnpm is mature/strict, stable on Windows |
| Frontend | Angular 22 standalone, zoneless, OnPush, signals | Opinionated, consistent quality, Angular CLI MCP |
| Backend | NestJS 12 on Fastify | Opinionated structure, DTO validation, `@nestjs/platform-ws` (`WsAdapter`) for `/ws`, `@nestjs/terminus` for `/api/health` |
| UI | Spartan Helm in `libs/ui` + Tailwind v4 | Accessible primitives, inline utilities, no component CSS |
| Live state | `@ngrx/signals`, plain methods (no `rxMethod`) | Simple, signal-native |
| REST state | `@tanstack/angular-query` | Caching + optimistic mutations |
| Icons / charts | `@lucide/angular` / `lightweight-charts` | Non-deprecated packages |
| Persistence | `data/watchlist.json` (git-ignored) | Simple, no DB needed |

## Phases

### Phase 1 — Workspace, MCPs, Spartan UI
Nx workspace, apps (`web`, `api`), `libs/shared`, `libs/ui/*` Helm primitives, Tailwind v4 theme, `.mcp.json` + `.vscode/mcp.json`, `AGENTS.md`, `PLAN.md`, `.agents/`.

### Phase 2 — Shared contracts
`@sarwa/shared`: stock/quote/candle/watchlist DTO interfaces, WS message unions, constants.

### Phase 3A — NestJS API
Stocks (list/detail/history), watchlist (CRUD persisted to JSON), simulated quote engine, `/ws` streaming, validation.

### Phase 3B — Angular core
App shell + routes, API client, TanStack Query setup, WS service + `@ngrx/signals` quote store, theme toggle, error/loading primitives.

### Phase 4A — Stock list view
Table with live ticks + flash, search, watchlist toggle (optimistic), skeleton/empty/error states.

### Phase 4B — Stock detail view
Header quote, `lightweight-charts` chart, stats, tabs, watchlist action.

### Phase 5A — Tests & CI
Unit tests (api services, stores), component tests, e2e smoke, CI workflow (lint, test, build).

### Phase 5B — Docs
README (run instructions, architecture, decisions), polishing.

## Task DAG

```
P1 ──► P2 ──┬──► P3A ──┬──► P4A ──┐
            │          └──► P4B ──┼──► P5A ──┐
            └──► P3B ──┬──► P4A   │          ├──► P5B
                       └──► P4B ──┘──────────┘
```

Parallel: P3A ∥ P3B (both depend only on P2); P4A ∥ P4B (need P3A + P3B); P5A ∥ P5B drafting (P5B finalizes after P5A).

## Gates

| Gate | After | Criteria |
| --- | --- | --- |
| 1 | P1 | `nx build api/web/shared` succeed; MCP JSON valid with 3 servers; no deprecated packages; docs + rules + skill present |
| 2 | P2 | `@sarwa/shared` builds; contracts cover REST + WS |
| 3 | P3A+P3B | API endpoints + `/ws` work via curl/ws client; web shell runs against proxy |
| 4 | P4A+P4B | Both views functional with live data, all UI states, light/dark OK |
| 5 | P5 | `pnpm lint`, `pnpm test`, `pnpm build` green; README complete |

## Execution Status

| Phase | Status | Deliverables |
| --- | --- | --- |
| 1 | Done | Nx workspace, `apps/web`, `apps/api`, `libs/shared`, `libs/ui/*`, `.mcp.json`, `.vscode/mcp.json`, `AGENTS.md`, `.agents/` |
| 2 | Done | `libs/shared/src/lib/` (`market.types.ts`, `ws.types.ts`, `constants.ts`, `formatters.ts`) |
| 3A | Done | `apps/api/src/app/` (market, stream, watchlist, health) |
| 3B | Done | `apps/web/src/app/core/`, `state/market.store.ts`, app shell and routes |
| 4A | Done | `apps/web/src/app/features/stock-list/` |
| 4B | Done | `apps/web/src/app/features/stock-detail/` |
| 5A | Done | Vitest unit tests (`shared`, `api`, `web`), Playwright E2E smoke (`e2e/`), `.github/workflows/ci.yml` |
| 5B | Done | `README.md`, `docs/ai-workflow.md`, this section |

Gates 1–5 passed; the issues each one caught are listed in [`docs/ai-workflow.md`](docs/ai-workflow.md).
