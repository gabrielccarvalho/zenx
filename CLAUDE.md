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

## Application: spaced-repetition coding trainer

On top of the boilerplate, the app teaches coding (TypeScript & React) via
auto-generated flashcards scheduled with an SM-2-flavored algorithm.

**The loop:** `GET /cards/next` serves a due review (interleaved) or a freshly
Claude-generated problem targeting the user's rank → the learner submits code →
`POST /cards/:id/submit` has Claude grade it and returns the verdict plus
correctness-appropriate self-rating options → `POST /cards/:id/feedback` maps
(correctness + self-rating) to an SM-2 quality `0–5`, reschedules the card on an
interval ladder (`2h → 8h → 1d → 3d → 7d`, then **retired** when an easy pass
lands at the top), and awards XP that drives the rank
(`iron → … → legend → claude`).

**Where things live:**
- `@workspace/shared` — domain contracts + pure rank helpers (`deriveRank`,
  `rankToDifficulty`, `RANK_THRESHOLDS`, DTOs). No runtime deps, used by both ends.
- `apps/backend/src/lib/srs.ts` — pure scheduler (`gradeReview`,
  `qualityFromFeedback`); `ranking.ts` — XP awards. Both unit-tested.
- `apps/backend/src/lib/claude.ts` — `generateCard` / `gradeAnswer` (Anthropic
  SDK, structured outputs; client is injectable for tests).
- `apps/backend/src/db` — Drizzle schema (better-auth tables + `card`/`review`/
  `user_profile`), client, and `seed.ts`.
- `apps/backend/src/auth` — better-auth instance + `requireAuth` preHandler.
- `apps/web/app/{login,signup,practice}` — auth pages + the practice loop;
  `lib/{auth-client,api}.ts` hold the bearer token (localStorage) and call the API.

**Env:** see `apps/backend/.env.example` (`DATABASE_URL`, `ANTHROPIC_API_KEY`,
`ANTHROPIC_MODEL`, `BETTER_AUTH_SECRET`, `WEB_ORIGIN`, …) and
`apps/web/.env.example` (`NEXT_PUBLIC_API_URL`). All are declared in `turbo.json`
`globalEnv` for cache correctness.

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
| Database        | Postgres + Drizzle ORM (`drizzle-kit` migrations) |
| Auth            | better-auth (email/password) with JWT bearer tokens |
| AI              | Anthropic SDK (Claude) — card generation + answer grading |
| Tests           | Vitest (backend unit tests) |

## Commands

```bash
pnpm dev         # web :3000, backend :3001 (persistent, uncached)
pnpm build       # turbo build (web → .next, backend → dist)
pnpm lint        # turbo lint
pnpm format      # turbo format (prettier --write)
pnpm typecheck   # turbo typecheck (tsc --noEmit)

# backend-specific
pnpm --filter backend test         # vitest (srs + ranking unit tests)
pnpm --filter backend db:generate  # generate a Drizzle migration from schema
pnpm --filter backend db:migrate   # apply migrations (needs DATABASE_URL)
pnpm --filter backend db:seed      # create a demo user + sample cards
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
