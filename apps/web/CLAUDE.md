# apps/web

Next.js 16 frontend (App Router, RSC, Turbopack). Hosts the auth pages and the
spaced-repetition practice loop (see root `CLAUDE.md` → Application).

## Structure

```
app/
├── layout.tsx   # Root layout: fonts (Figtree/Inter/Geist Mono) + ThemeProvider + globals.css
├── page.tsx     # Client redirect → /practice (authed) or /login
├── login/       # Sign-in page (better-auth client)
├── signup/      # Sign-up page
└── practice/    # The SR loop: fetch next card → submit → self-rate → advance
components/
├── theme-provider.tsx   # next-themes wrapper ("use client")
├── theme-toggle.tsx     # sun/moon toggle, class-driven (no hydration flash)
└── rank-badge.tsx       # colored rank chip
lib/
├── auth-client.ts       # better-auth React client; stores the bearer token (localStorage)
└── api.ts               # fetch wrapper that attaches the bearer token + parses JSON
```

Auth is bearer-token based: the better-auth client captures the `set-auth-token`
header on sign-in/up into localStorage, and `lib/api.ts` sends it as
`Authorization: Bearer` to the Fastify API at `NEXT_PUBLIC_API_URL`. The practice
page is a Client Component (token + fetching live in the browser).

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
