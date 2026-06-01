# packages/typescript-config — @workspace/typescript-config

Shared `tsconfig` presets. Extend the one that matches the workspace.

## Presets

- `base.json` — strict defaults (`strict`, `noUncheckedIndexedAccess`,
  `isolatedModules`, `module: NodeNext`, `target/lib ES2022`). The common base.
- `nextjs.json` — extends base; `module: ESNext`, `moduleResolution: Bundler`,
  `jsx: preserve`, `noEmit`, Next plugin. For the Next.js app (`web`).
- `react-library.json` — extends base; `jsx: react-jsx`. For internal React
  libraries (`ui`, which overrides to Bundler resolution for source shipping).
- `node.json` — extends base; `lib: ["ES2022"]` (no DOM), emit on with
  `outDir: dist`. For the Node backend (`backend` typechecks with `noEmit`).

Each workspace `tsconfig.json` sets `extends` to the matching preset and adds
only its own `paths`/`include`.
