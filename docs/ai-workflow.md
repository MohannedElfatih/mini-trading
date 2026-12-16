# AI workflow

How this app was built with AI assistance, and what was committed so the process is reproducible.

## Roles

**Human engineer.** Made every architecture call: Angular 22 + NestJS 12, Nx + pnpm, Spartan UI with inline Tailwind classes, `@ngrx/signals` with plain methods only, no deprecated packages, and deferring tests to Phase 5.

**Orchestrator agent.** Split the work into a five-phase sequential/parallel task DAG ([`PLAN.md`](../PLAN.md)), wrote self-contained worker specs, dispatched Claude workers through Orca orchestration into isolated Git worktrees, reviewed their diffs, merged at each verification gate, and checked the running app in Orca's embedded browser.

**Worker agents.** Each received one spec (one phase or sub-phase), worked only in its own worktree and file scope, and committed to its own branch. Parallel phases (3A/3B, 4A/4B, 5A/5B) were scoped to disjoint files so merges stayed clean.

## Committed AI configuration

- [`AGENTS.md`](../AGENTS.md) – single source of truth for architectural rationale and strict rules.
- [`.agents/rules/`](../.agents/rules) – four topic rules: `angular-signals-and-state.md`, `ui-spartan-tailwind.md`, `nestjs-fastify-ws.md`, `financial-ui.md`.
- [`.agents/skills/add-trading-feature/SKILL.md`](../.agents/skills/add-trading-feature/SKILL.md) – repeatable end-to-end playbook for adding a feature. Nx workspace skills sit alongside it in `.agents/skills/`.
- MCP servers, in [`.mcp.json`](../.mcp.json) and [`.vscode/mcp.json`](../.vscode/mcp.json): Nx MCP (`nx mcp`), Angular CLI MCP (`@angular/cli mcp`), Spartan UI MCP (`@spartan-ng/mcp`).

## Verification gates and what they caught

Gates are defined in `PLAN.md`. Issues found along the way:

1. **Gate 1 (workspace).** Nx failed on Windows because of a long socket path (fixed with `NX_SOCKET_DIR`); removed Spartan's `@ng-icons` paginated-list extra; renamed the default `@org/api` scope to `@sarwa/api`.
2. **Gate 2 (contracts).** Locked `@sarwa/shared` types and runtime WS type guards before fanning out to parallel workers, so API and web agreed on message shapes.
3. **Gate 3 (API + web core).** `provideTanStackQuery` needed a different factory signature in `@tanstack/angular-query@5.108`; API and web core merged in parallel with no conflicts. In a post-review cleanup, `/ws` was refactored from raw `@fastify/websocket` route registration to an idiomatic NestJS `@WebSocketGateway({ path: '/ws' })` via `@nestjs/platform-ws` (`WsAdapter`), and `/api/health` was upgraded to `@nestjs/terminus`.
4. **Gate 4 (views).** Checked live in the browser: WebSocket status `Live`, 18 ticking rows, watchlist persisting across reloads, candlestick chart rendering. This caught the detail page's watchlist star icon fill class, fixed in commit `82946f4`.
5. **Gate 5 (tests, CI, docs).** Vitest unit tests, a Playwright E2E smoke test, a GitHub Actions workflow (`.github/workflows/ci.yml`), and these docs.

## Limits

Agents wrote most of the code, but the human set the constraints and the gates were run against the live app, not only the build. Market data is simulated; nothing here was tested against a real feed.
