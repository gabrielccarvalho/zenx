# packages/eslint-config — @workspace/eslint-config

Shared flat ESLint configs. All rules are downgraded to warnings via
`eslint-plugin-only-warn` (lint never blocks; fix warnings before commit).

## Exports

- `@workspace/eslint-config/base` — `base.js`. JS + TypeScript recommended +
  Prettier + Turbo plugin. Use for non-React packages (`shared`, `backend`).
- `@workspace/eslint-config/next-js` — `next.js`. Base + React + Next.js rules.
  Use for the Next.js app (`web`).
- `@workspace/eslint-config/react-internal` — `react-internal.js`. Base + React
  rules for internal React libraries (`ui`).

Each workspace's `eslint.config.js` re-exports the matching preset.
