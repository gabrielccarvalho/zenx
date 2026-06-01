# zenx

A full-stack TypeScript monorepo boilerplate — pnpm + Turborepo, a Next.js
frontend, a Fastify backend, and a shared design system.

## Layout

- `apps/web` — Next.js 16 app (App Router, RSC, Turbopack). Design system and
  theming wired in; nothing built yet.
- `apps/backend` — Fastify API. `buildApp()` factory + `GET /health`.
- `packages/ui` — `@workspace/ui`: shadcn (`base-nova`) on Base UI, Tailwind v4
  design tokens, and the blueprint-frame layout primitives.
- `packages/shared` — `@workspace/shared`: cross-app types/contracts.
- `packages/eslint-config`, `packages/typescript-config` — shared presets.

## Commands

Run from the repo root (Turbo fans out to workspaces):

```bash
pnpm dev         # web on :3000, backend on :3001
pnpm build       # build all workspaces
pnpm lint        # lint all workspaces
pnpm format      # prettier --write
pnpm typecheck   # tsc --noEmit
```

## Adding UI components

shadcn components land in the `ui` package, not the apps:

```bash
pnpm dlx shadcn@latest add button -c apps/web
```

```tsx
import { Button } from "@workspace/ui/components/button"
```

See `CLAUDE.md` (root and per-workspace) for architecture details.
