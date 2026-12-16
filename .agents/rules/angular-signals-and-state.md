# Angular signals & state rules

- Standalone, zoneless, `ChangeDetectionStrategy.OnPush` on every component. No NgModules, no `zone.js`.
- Use `input()`, `input.required()`, `output()`, `model()`, `computed()`, `effect()` (sparingly), `viewChild()`. No `@Input()` / `@Output()` decorators.
- Templates use `@if`, `@for` (always with `track`), `@switch`. No `*ngIf` / `*ngFor`.
- Inject with `inject()`, not constructors.
- State split:
  - `@ngrx/signals` (`signalStore`, `withState`, `withComputed`, `withMethods`) for live WebSocket quotes and UI state (selected symbol, connection status, theme).
  - `@tanstack/angular-query` for REST data: `injectQuery`, `injectMutation`, query keys per resource, optimistic updates with rollback in `onMutate` / `onError` / `onSettled`.
- **Store methods are plain TypeScript methods.** NO `rxMethod`. NO `@ngrx/store`, `@ngrx/effects`, actions or reducers.
- WebSocket handling: a plain service owns the socket (reconnect with backoff, resubscribe on open) and calls store methods such as `store.applyQuote(q)`.
- Deprecated packages are forbidden: `@tanstack/angular-query-experimental`, `lucide-angular`, `@ngrx/store`.
- Import shared types from `@sarwa/shared` only.
