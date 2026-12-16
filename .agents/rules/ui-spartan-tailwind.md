# UI: Spartan + Tailwind v4 rules

- Use Spartan Helm primitives from `@spartan-ng/helm/<name>` (button, card, input, tabs, badge, table, skeleton, separator, tooltip, utils). Do not hand-style basic controls. Check the Spartan MCP before building a new primitive; generate with `pnpm exec nx g @spartan-ng/cli:ui --name=<x> --directory=libs/ui --no-interactive`.
- Style with inline Tailwind utility classes in templates. **No component `.css` / `.scss` files and no `styles:` blocks.** The only stylesheet is `apps/web/src/styles.css` (Tailwind v4 via `@import`, theme tokens, tick-flash utilities).
- Use semantic theme tokens (`bg-background`, `text-muted-foreground`, `border-border`, `text-gain`, `text-loss`) — never hard-coded hex colors.
- Theme is dark-first (`<html class="dark">`); light tokens live under `:root.light`. Every view must look right in both.
- Icons: `@lucide/angular` only.
- Merge conditional classes with `hlm()` from `@spartan-ng/helm/utils`.
- Tailwind is wired through `apps/web/.postcssrc.json` (`@tailwindcss/postcss`). No `tailwind.config.js`.
