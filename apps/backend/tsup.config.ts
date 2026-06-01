import { defineConfig } from "tsup"

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  target: "node20",
  outDir: "dist",
  clean: true,
  // Bundle workspace packages (e.g. @workspace/shared ships TS source) into the
  // output so `node dist/index.js` has no unresolved internal imports.
  noExternal: [/^@workspace\//],
})
