# apps/web

Next.js 16 frontend (App Router, RSC, Turbopack). The design system and theming
are wired in; the app itself is a blank slate.

## Structure

```
app/
├── layout.tsx   # Root layout: fonts (Figtree/Inter/Geist Mono) + ThemeProvider + globals.css
└── page.tsx     # Blank placeholder home page
components/
├── theme-provider.tsx   # next-themes wrapper ("use client")
└── theme-toggle.tsx     # sun/moon toggle, class-driven (no hydration flash)
```

## Wiring

- `next.config.ts` sets `transpilePackages: ["@workspace/ui", "@workspace/shared"]`
  so workspace TS source compiles in the app.
- Tailwind v4 is configured entirely in `@workspace/ui` — `postcss.config.mjs`
  re-exports `@workspace/ui/postcss.config`, and `app/layout.tsx` imports
  `@workspace/ui/globals.css` (the single source of design tokens).
- Path aliases: `@/*` → app root, `@workspace/ui/*` → `packages/ui/src/*`.

## Conventions

- Default to Server Components; `"use client"` only when needed.
- Consume the design system via subpath imports:
  `import { Button } from "@workspace/ui/components/button"`.
  The blueprint-frame primitives (`Frame`, `FrameDivider`, `Crosshair`) live in
  `@workspace/ui` — see `packages/ui/CLAUDE.md` for composition rules.
- Consume shared contracts via `import type { HealthResponse } from "@workspace/shared"`.
- New shadcn components land in **`packages/ui`**, not here:
  `pnpm dlx shadcn@latest add <name> -c apps/web`.
- Base UI polymorphism uses the `render` prop, not `asChild`.
