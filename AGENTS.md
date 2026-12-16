# AGENTS.md — Sarwa Mini Trading App

Guidance for every AI agent and developer working in this repo. Detailed, topic-scoped rules live in `.agents/rules/`; task playbooks live in `.agents/skills/`. Read the relevant rule file before touching that area.

## Architectural Rationale

- **Angular 22 (signals-first, zoneless) + NestJS 12 (Fastify).** Both are opinionated, standardized frameworks built for scalable applications. They prevent fragmented stacks where different developers ship vastly different quality, and both offer strong AI-friendliness through official MCP servers (Angular CLI MCP, Nx MCP).
- **Nx + pnpm.** Nx has first-class support for Angular and NestJS (generators, caching, module boundaries). **pnpm** gives maturity and stability (especially on Windows), strict dependency isolation and disk-space efficiency.
- **Spartan UI + Tailwind CSS v4.** Ready-made accessible UI components mean we never hand-style basic controls. Readable inline Tailwind utility classes mean we never write separate component `.css` files.

## Strict Engineering Rules

1. **Zero deprecated packages.** `@tanstack/angular-query` (never `@tanstack/angular-query-experimental`); `@lucide/angular` (never `lucide-angular`); `@ngrx/signals` only (never `@ngrx/store`, `@ngrx/effects`, classic NgRx).
2. **`@ngrx/signals` with plain TypeScript methods ONLY.** NO `rxMethod`. NO classic NgRx store/actions/effects/reducers.
3. **State split.** `@ngrx/signals` stores = live WebSocket quotes and UI state. `@tanstack/angular-query` = REST caching and optimistic mutations (watchlist).
4. **Angular 22:** standalone components, zoneless (no `zone.js`), `OnPush` is enabled by default (do not add redundant `ChangeDetectionStrategy.OnPush`), `provideHttpClient()` (do not use deprecated `withFetch()`), signal `input()` / `output()` / `computed()`, `@if` / `@for` control flow, **separate `.html` template files for every multi-line component** (inline `template` only for single-line wrappers), **no component `.css` files** (only global `apps/web/src/styles.css`).
5. **NestJS 12 + Fastify:** DTOs with `class-validator` + `class-transformer`, global `ValidationPipe({ whitelist: true, transform: true })`, `@nestjs/platform-ws` (`WsAdapter` + `@WebSocketGateway`) for `/ws`, `@nestjs/terminus` for `/api/health`, global prefix `/api`.
6. **Financial UI precision:** `tabular-nums` on every price/delta/volume, subtle green/red tick flash, crisp loading / empty / error states.
7. Shared contracts (DTOs, WS message types) live only in `@sarwa/shared`; never duplicate them in apps.
8. Use Nx generators / `pnpm exec nx ...`; never guess CLI flags — check `--help` or the Nx MCP.

## Workspace Layout

```
apps/web        Angular 22 app (port 4200, proxy.conf.json -> /api and /ws to :3000)
apps/api        NestJS 12 + Fastify app (port 3000, global prefix /api, GET /api/health)
libs/shared     @sarwa/shared — contracts shared by web and api
libs/ui/<name>  Spartan Helm primitives, one Nx lib each (generated, editable)
```

## Path Aliases (`tsconfig.base.json`)

| Alias | Target |
| --- | --- |
| `@sarwa/shared` | `libs/shared/src/index.ts` |
| `@web/*` | `apps/web/src/app/*` (internal to `apps/web` only; enforced by Nx module boundaries) |
| `@spartan-ng/helm/button` | `libs/ui/button/src/index.ts` |
| `@spartan-ng/helm/card` | `libs/ui/card/src/index.ts` |
| `@spartan-ng/helm/input` | `libs/ui/input/src/index.ts` |
| `@spartan-ng/helm/tabs` | `libs/ui/tabs/src/index.ts` |
| `@spartan-ng/helm/badge` | `libs/ui/badge/src/index.ts` |
| `@spartan-ng/helm/table` | `libs/ui/table/src/index.ts` |
| `@spartan-ng/helm/skeleton` | `libs/ui/skeleton/src/index.ts` |
| `@spartan-ng/helm/separator` | `libs/ui/separator/src/index.ts` |
| `@spartan-ng/helm/tooltip` | `libs/ui/tooltip/src/index.ts` |
| `@spartan-ng/helm/utils` | `libs/ui/utils/src/index.ts` (`hlm()` class merger) |

Import e.g. `import { HlmButtonImports } from '@spartan-ng/helm/button';`. Spartan config: `components.json` (`importAlias: @spartan-ng/helm`, `componentsPath: libs/ui`, non-buildable). Note: the generated `tabs` paginated-list was removed because it required `@ng-icons`; use `@lucide/angular` for icons.

Add another primitive: `pnpm exec nx g @spartan-ng/cli:ui --name=<primitive> --directory=libs/ui --no-interactive` (pass `--name`; never `all`).

## Commands

```
pnpm install
pnpm dev                       # api (3000) + web (4200) concurrently
pnpm build | lint | test       # nx run-many -t <target>
pnpm exec nx build api|web|shared
pnpm exec nx serve api|web
pnpm exec nx g @nx/angular:component ...   # prefer generators
```

## MCP Servers (committed in `.mcp.json` and `.vscode/mcp.json`)

- Nx: `npx nx mcp`
- Angular CLI: `npx -y @angular/cli mcp`
- Spartan UI: `npx -y @spartan-ng/mcp`

## Rules & Skills

- `.agents/rules/angular-signals-and-state.md`
- `.agents/rules/ui-spartan-tailwind.md`
- `.agents/rules/nestjs-fastify-ws.md`
- `.agents/rules/financial-ui.md`
- `.agents/skills/add-trading-feature/SKILL.md`
- Plan and gates: `PLAN.md`


