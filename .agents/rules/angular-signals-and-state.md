# Angular signals & state rules

- Standalone, zoneless (no NgModules, no `zone.js`). Angular 22 enables `OnPush` by default (omit redundant `changeDetection: ChangeDetectionStrategy.OnPush`) and uses `FetchBackend` by default in `provideHttpClient()` (do not use deprecated `withFetch()`).
- Use `input()`, `input.required()`, `output()`, `model()`, `computed()`, `effect()` (sparingly), `viewChild()`. No `@Input()` / `@Output()` decorators.
- Templates live in separate `.html` files (`templateUrl`) for all multi-line components (only single-line wrappers may use inline `template`). Templates use `@if`, `@for` (always with `track`), `@switch`. No `*ngIf` / `*ngFor`.
- Use `@web/*` path aliases (`@web/core/...`, `@web/state/...`) for cross-folder imports inside `apps/web` instead of deep `../../` relative paths.
- Inject with `inject()`, not constructors.
- State split:
  - `@ngrx/signals` (`signalStore`, `withState`, `withComputed`, `withMethods`) for live WebSocket quotes and UI state (selected symbol, connection status, theme).
  - `@tanstack/angular-query` for REST data: `injectQuery`, `injectMutation`, query keys per resource, optimistic updates with rollback in `onMutate` / `onError` / `onSettled`.
- **Store methods are plain TypeScript methods.** NO `rxMethod`. NO `@ngrx/store`, `@ngrx/effects`, actions or reducers.
- WebSocket handling: a plain service owns the socket (reconnect with backoff, resubscribe on open) and calls store methods such as `store.applyQuote(q)`.
- Deprecated packages are forbidden: `@tanstack/angular-query-experimental`, `lucide-angular`, `@ngrx/store`.
- Import shared types from `@sarwa/shared` only.
