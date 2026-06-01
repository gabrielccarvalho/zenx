# packages/ui — @workspace/ui

The shared design system: shadcn (`base-nova` style) on Base UI primitives, with
Tailwind v4 design tokens and the blueprint-frame layout primitives.

## Layout

- `src/components/` — ~60 shadcn/Base-UI components, plus custom layout
  primitives `frame.tsx` (`Frame` + `FrameDivider`) and `crosshair.tsx`
  (`Crosshair`).
- `src/lib/utils.ts` — the `cn()` helper (clsx + tailwind-merge).
- `src/hooks/` — shared hooks.
- `src/styles/globals.css` — single source of truth for Tailwind v4 setup and
  all design tokens (OKLCH; light under `:root`, dark under `.dark`). Also
  defines `animate-marquee`.

## Exports & usage

Subpath-based (see `package.json`):

```ts
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import "@workspace/ui/globals.css"
```

The package ships **TS source**; consumers compile it (Next.js
`transpilePackages` + Turbopack). `tsconfig.json` uses `module: ESNext` /
`moduleResolution: Bundler` for that reason.

## shadcn

Configured per consuming app in its `components.json` (`style: base-nova`,
`baseColor: neutral`, `iconLibrary: phosphor`, `ui` alias → `@workspace/ui/components`).
New components are added with `-c apps/<app>` and land here.

## Blueprint-frame layout

A centered content column bounded by vertical guide **rails**, with crosshair
`+` marks at line intersections. Three primitives:

- **`Crosshair`** — a positioned `+` mark (`position`: `top-left` | `top-right`
  | `bottom-left` | `bottom-right`), centered on that corner of its parent.
- **`Frame`** — a full-bleed region drawing the vertical rails as a centered
  overlay at `--frame-width` (set via `[--frame-width:1440px]`). Content inside
  gets rails; content outside stays full-bleed.
- **`FrameDivider`** — a full-width horizontal rule with crosshairs where the
  rails cross it. Place between framed sections.

Rules of thumb: the content column width (`--frame-width`) and any
`max-w-[...]` container must agree. Section-boundary dividers are full-bleed
(`FrameDivider`); dividers inside a section are column-width (`border-t`). A
section opts out of the frame by living outside `<Frame>`. Lines use
`border-border`; crosshairs use `text-muted-foreground/40`.
