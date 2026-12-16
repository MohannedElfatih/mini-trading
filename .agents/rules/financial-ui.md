# Financial UI rules

- Every price, delta, percent and volume uses `tabular-nums` (Tailwind class) and is right-aligned in tables. Format with `Intl.NumberFormat` (fixed decimals per field, compact notation for volume).
- Gains use `text-gain`, losses `text-loss`, flat `text-muted-foreground`. Never rely on color alone: include a sign (+/−) or arrow icon.
- Live ticks flash briefly: toggle `animate-tick-up` / `animate-tick-down` (700ms, respects `prefers-reduced-motion`). Keep it subtle; never shift layout on update (fixed-width numeric cells).
- Every data view has explicit states: loading (Spartan `skeleton`), empty (explain + call to action), error (message + retry), and stale/disconnected (WS status badge).
- Charts use `lightweight-charts`; dispose them on destroy and resize with the container.
- Numbers are never invented in the UI: derive from API/WS data via `computed()`.
