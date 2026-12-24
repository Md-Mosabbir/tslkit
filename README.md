# tslkit

Copy-paste 3D components for three.js, written in TSL for `WebGPURenderer` (with its WebGL2 fallback). You get the
source, not a package: add a component and its files land in your project for you to change.

The first set comes from [Frameslice](https://github.com/Md-Mosabbir/frameslice), its game Beacon Island, and Frameslice's
ports of Bruno Simon's [folio-2025](https://github.com/brunosimon/folio-2025) (MIT). The newer ones come from the game
[Jeep World](https://jeep-world.vercel.app):

- **Scenes**: a meadow template with grass, a pond, trees, a road, a board, a banner and fireflies.
- **Nature**: Bruno Simon's oak, birch and cherry trees, bushes, flowers, grass and water.
- **Effects**: his lightning, rain and snow, fireflies and boost trails; a tornado under its own storm cloud,
  explosions and fireworks, fallen leaves, wind lines and a contact shadow.
- **Props** (36): a road, a roadside board, a banner flag, basalt columns, boulders, fences, logs, a campsite, lamp posts, standing stones, a windmill and a wind
  turbine whose sails turn on the GPU, flower patches, glowing flowers, a lighthouse, a jump ramp, a speed-camera gantry,
  a barn and silos, a wind pump, a hot-air balloon, a power line, explosives and more.
- **Characters**: Pip, Lumen, Moss, Tock and Kettle, plus the Clinker furnace bot, all with mood animations.
- **Items**: quest items and gem clusters.
- **Landmarks**: Beacon Island's lighthouse, dock, garden, pond, chime frame, ruins and signpost; seven big wonders and nineteen
  hand-laid grounds.
- **Vehicles**: the Frameslice jeep.

## Add a component

```bash
npx @md_mosabbir/tslkit add windmill
npx @md_mosabbir/tslkit add trees grass water
npx @md_mosabbir/tslkit list
```

Files go to `src/tslkit/` (or `tslkit/` without a `src/`), and the helpers a component needs come with it. The CLI adds
`three@^0.187` if your project doesn't have it. (The registry files are also valid shadcn registry items, so
`npx shadcn add https://tslkit.vercel.app/r/windmill.json` works too.)

## Add your own

Made something? Push it to the library:

```bash
npx @md_mosabbir/tslkit push ./src/my-tower.ts --category props --title "Stone tower"
```

The file must start with a `/** ... */` comment, import only from `three/webgpu`, `three/tsl` and tslkit files (by
relative path, e.g. `../lib/builder`), and export a function or class. `push` checks that, then opens a pull request
with the file and its manifest entry (it uses the GitHub CLI). Inside a clone of this repo it only writes the files.
See [cli/README.md](cli/README.md).

```ts
import { Mesh } from "three/webgpu";
import { windmillGeometry, WINDMILL_HUB } from "@/tslkit/props/windmill";
import { kitMaterial } from "@/tslkit/lib/kit-material";

scene.add(new Mesh(windmillGeometry(), kitMaterial({ hub: WINDMILL_HUB, spinRate: 0.8 })));
```

## The site

Each component has a page with:

- a live preview, with variants and a day/night switch,
- its source,
- a **playground** that runs your own code against the library,
- a **node graph** of the TSL behind its materials,
- a **shader editor**: build a TSL material from nodes (connect, disconnect, add with Shift+A or right-click), see it
  on the model, and copy it as TSL code or graph JSON,
- the install command and credits.

### Shader editor

[`/editor`](https://tslkit.vercel.app/editor) is the shader editor on a page of its own: 50 node types (inputs, maths,
vectors, noise and patterns, colour), a live preview on a shape or any tslkit component, and the generated TSL beside
it. Start from an example (lava, hologram, cells, toon bands, blueprint grid) or a blank graph. Your graph is kept in
the browser; **Share** copies a link that carries the whole graph, and **Save**/**Open** use JSON files. **Export
component** writes a tslkit file (`registry/materials/<name>.ts`, one function that returns the material) and the
`push` command that offers it to the library.

The panels form a workspace: drag a tab into another panel or onto a panel's edge to split it, drag the dividers to
resize, and maximise any panel. The layout is saved in your browser.

## For AI agents

- [`/llms.txt`](https://tslkit.vercel.app/llms.txt) lists every component with its description, exports, install
  command and a runnable example.
- [`/r/registry.json`](https://tslkit.vercel.app/r/registry.json) is the machine-readable index;
  `/r/<name>.json` holds each component's files.
- [`AGENTS.md`](AGENTS.md) explains the repo layout and how to add a component.

## Develop

```bash
npm install
npm run dev
```

`npm run dev` and `npm run build` first run `scripts/build-registry.ts`, which writes the registry JSON, `llms.txt` and
the playground's module map from `registry/manifest.ts`. Lint with `npm run lint`, format with `npm run format`.

## Credits

MIT, © Md Mosabbir Hossain Khan. Some shapes take their cue from Bruno Simon's
[folio-2025](https://github.com/brunosimon/folio-2025) (MIT); see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
