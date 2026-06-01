# packages/shared — @workspace/shared

Cross-app type contracts shared between `apps/web` and `apps/backend`.

## What belongs here

- API request/response shapes (e.g. `HealthResponse`).
- Domain types and enums used by both the frontend and backend.

What does **not** belong here: runtime code with heavy dependencies, framework-
specific types (React/Fastify), or anything only one app uses.

## Exports & usage

Single entry point, ships TS source (like `@workspace/ui`):

```ts
import type { HealthResponse } from "@workspace/shared"
```

- Backend imports these to shape responses (used now).
- Web lists it as a dependency and has it in `transpilePackages` (available for
  client fetches).

Because it ships source, consumers transpile/bundle it: Next.js via
`transpilePackages`, the Fastify backend via tsup's `noExternal: [/^@workspace\//]`.
Add new contracts to `src/index.ts`.
