# tslkit: notes for agents

tslkit is a shadcn-style registry of three.js components written in TSL, plus a Next.js site that previews them
(viewport, source, node graph, playground).

## Layout

- `registry/` holds the components. This is the code users copy, so keep it free of site code.
  - `lib/`: shared helpers (`builder`, `color`, `merger`, `kit-material`).
  - `lib/folio.ts`: Bruno Simon's random, perlin, wind and shading, shared by `nature/` and `fx/`.
  - `scenes/`, `nature/`, `fx/`, `props/`, `characters/`, `items/`, `landmarks/`, `vehicles/`: one component per file
    or small group of files.
  - `manifest.ts`: the list of every component (name, category, files, exports, requires, runnable usage, credit).
- `scripts/build-registry.ts` turns the manifest into `public/r/*.json` (shadcn registry items), `public/llms.txt` and
  `src/generated/modules.ts`. It runs before `dev`, `build`, `lint` and `typecheck`, and fails if a file imports
  something its item does not ship.
- `src/lib/previews.ts`: how the site shows each component (and its variants).
- `src/lib/shader-graph.ts`: the shader editor's node catalogue and its two compilers (live material, TSL source).
  Graphs are plain JSON (`{ nodes, edges }`), so an agent can write one and paste it in.
- `src/components/studio/`: the site UI, a `Workspace` of dockable panels (react-resizable-panels). shadcn/ui
  components live in `src/components/ui/`.
- `cli/`: the `tslkit` npm package (`add`, `list`, `push`). No dependencies.

## Rules for registry code

- Import only from `three/webgpu`, `three/tsl` and relative paths inside `registry/`. No site imports.
- Materials are node materials (`MeshStandardNodeMaterial` and friends) with TSL node slots, so the Nodes tab can
  show them.
- Every file starts with a doc comment saying what the thing looks like and where it came from.
- Bruno Simon's folio-2025 (MIT) is credited wherever its code or data was ported; keep `THIRD_PARTY_NOTICES.md` current.

## Adding a component

1. Write it under `registry/<category>/<name>.ts`.
2. Add an entry to `ITEMS` in `registry/manifest.ts`. `usage` must run as written in the playground: `scene` and
   `onFrame((t, dt) => ...)` are in scope, and imports use `@/tslkit/<path>`.
3. Optionally add a preview to `PREVIEWS` in `src/lib/previews.ts` (for variants or animation); without one the site
   runs the `usage` snippet. `npx @md_mosabbir/tslkit push <file>` does steps 1 and 2 for you.
4. Run `npm run typecheck && npm run lint && npm run build`.

## Commands

- `npm run dev`: site at http://localhost:3000
- `npm run registry`: rebuild `public/r`, `llms.txt` and the playground module map
- `npm run format`: Prettier

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
