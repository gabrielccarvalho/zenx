# zenx

A full-stack TypeScript monorepo boilerplate, built as a pnpm + Turborepo
workspace with a shared design system and shared type contracts.

## Architecture

```
zenx/
├── apps/
│   ├── web/        # Next.js 16 frontend (App Router, RSC, Turbopack)
│   └── backend/    # Fastify API
├── packages/
│   ├── ui/                 # @workspace/ui — design system + blueprint-frame primitives
│   ├── shared/             # @workspace/shared — cross-app types/contracts
│   ├── eslint-config/      # @workspace/eslint-config
│   └── typescript-config/  # @workspace/typescript-config
├── turbo.json              # task pipeline (build, lint, format, typecheck, dev)
└── pnpm-workspace.yaml
```

Workspaces are `apps/*` and `packages/*`. Internal packages are referenced via
`workspace:*` under the `@workspace/*` scope.

**Why this shape:** the frontend and backend are deployable independently but
share a single source of truth for API contracts via `@workspace/shared`. The
design system lives in `@workspace/ui` so it can be reused across any number of
frontends. Config is centralized in `eslint-config`/`typescript-config` so every
workspace lints and compiles the same way.

**Type flow:** `@workspace/shared` defines contracts (e.g. `HealthResponse`).
`apps/backend` imports them to shape responses; `apps/web` has the package in its
`transpilePackages`, so client fetches can import the same types for end-to-end
type safety. Turbo's `^build` ordering builds dependencies before dependents.

## Tech stack

| Concern         | Choice |
| --------------- | ------ |
| Package manager | pnpm `10.33.4` (Node `>=20`) |
| Monorepo        | Turborepo `^2.9` |
| Frontend        | Next.js `16.2.6` (App Router, Turbopack, RSC) + React `19.2.4` |
| Backend         | Fastify `^5` (tsx dev, tsup build) |
| Language        | TypeScript `^5` |
| Styling         | Tailwind CSS v4 (CSS-first) |
| Components      | shadcn (`base-nova`) on Base UI (not Radix) |
| Icons           | Phosphor |
| Theming         | next-themes (class strategy, default `light`) |
| Formatting      | Prettier + `prettier-plugin-tailwindcss` |

## Commands

```bash
pnpm dev         # web :3000, backend :3001 (persistent, uncached)
pnpm build       # turbo build (web → .next, backend → dist)
pnpm lint        # turbo lint
pnpm format      # turbo format (prettier --write)
pnpm typecheck   # turbo typecheck (tsc --noEmit)
```

## Conventions

- **Imports:** group external → `@workspace/*` → `@/*`, blank line between groups.
- **Exports:** function declarations with a named export at the bottom
  (`export { Foo }`), not `export default` (except Next.js route/layout files,
  which require default exports).
- **Components:** default to Server Components; add `"use client"` only when
  needed. For icons in server components import from
  `@phosphor-icons/react/dist/ssr`.
- **Base UI (not Radix):** polymorphism uses the `render` prop, not `asChild`.
- **Styling:** compose classes with `cn(...)`; reference semantic token
  utilities (`bg-primary`, `text-muted-foreground`, `border-border`).

## Commit messages

Conventional Commits: `type(scope): summary` where type ∈ {chore, docs, feat,
fix, refactor, style, test} and scope is the area (`web`, `backend`, `ui`,
`shared`, `deps`). Present tense, focused on the *what*.
