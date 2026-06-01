# apps/backend

Fastify API server.

## Structure

```
src/
├── index.ts          # Boot: build the app and listen (PORT env, default 3001)
├── app.ts            # buildApp() — CORS + better-auth handler + route registration
├── config.ts         # validated env (zod); throws early if misconfigured
├── auth/
│   ├── auth.ts         # better-auth instance (Drizzle adapter + jwt/bearer)
│   └── require-auth.ts # preHandler: verify bearer/session, attach request.user
├── db/
│   ├── schema.ts       # Drizzle schema (better-auth tables + card/review/user_profile)
│   ├── client.ts       # singleton Drizzle client (node-postgres pool)
│   └── seed.ts         # demo user + sample cards (db:seed)
├── lib/
│   ├── srs.ts          # pure SM-2-flavored scheduler (+ srs.test.ts)
│   ├── ranking.ts      # XP awards (+ ranking.test.ts)
│   └── claude.ts       # generateCard / gradeAnswer (Anthropic, injectable client)
└── routes/
    ├── health.ts     # GET /health → typed HealthResponse
    └── cards.ts      # GET /cards/next, POST /cards/:id/{submit,feedback}, GET /me
```

The `buildApp()` factory is separate from `listen()` so the app can be imported
by tests and scripts. Register new route modules inside `buildApp()`.

`/api/auth/*` is delegated to better-auth via its Fetch-style `auth.handler`
(rebuilding a `Request` from the parsed Fastify request). The SR routes register
`requireAuth` as a `preHandler`. Pure logic (`lib/srs.ts`, `lib/ranking.ts`) has
no env/DB dependency so Vitest runs it without configuration; `lib/claude.ts` and
the routes take an injectable client / hit the DB.

## Tooling

- **dev:** `tsx watch src/index.ts` — runs TS directly with watch reload.
- **build:** `tsup` (see `tsup.config.ts`) — bundles to `dist/` as ESM,
  `target: node20`, with `noExternal: [/^@workspace\//]` so workspace packages
  that ship TS source (e.g. `@workspace/shared`) are bundled in.
- **start:** `node dist/index.js`.
- **typecheck:** `tsc --noEmit` against `@workspace/typescript-config/node.json`.

## Conventions

- `tsconfig` extends `@workspace/typescript-config/node.json` (`module: NodeNext`).
  Relative ESM imports therefore need explicit `.js` extensions (TypeScript maps
  them back to the `.ts` source) — e.g. `import { buildApp } from "./app.js"`.
- ESLint uses `@workspace/eslint-config/base`.
- Shape responses with types from `@workspace/shared` so the contract stays in
  sync with the frontend.
