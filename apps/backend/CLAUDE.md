# apps/backend

Fastify API server.

## Structure

```
src/
├── index.ts          # Boot: build the app and listen (PORT env, default 3001)
├── app.ts            # buildApp() — configures a Fastify instance without listening
└── routes/
    └── health.ts     # GET /health → typed HealthResponse from @workspace/shared
```

The `buildApp()` factory is separate from `listen()` so the app can be imported
by tests and scripts. Register new route modules inside `buildApp()`.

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
