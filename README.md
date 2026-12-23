# tslkit

Copy-paste 3D components for three.js, written in TSL for `WebGPURenderer` (with its WebGL2 fallback). You get the
source, not a package: add a component and its files land in your project for you to change.

The first set comes from [Frameslice](https://github.com/Md-Mosabbir/frameslice) and its game, Beacon Island:

- **Props** (26): basalt columns, boulders, fences, logs, a campsite, lamp posts, standing stones, a windmill and a wind
  turbine whose sails turn on the GPU, flower patches, glowing flowers, a lighthouse, a jump ramp, a speed-camera gantry
  and more.
- **Characters**: Pip, Lumen, Moss, Tock and Kettle, plus the Clinker furnace bot, all with mood animations.
- **Items**: quest items and gem clusters.
- **Landmarks**: Beacon Island's lighthouse, dock, garden, pond, chime frame, ruins and signpost.
- **Vehicles**: the Frameslice jeep.

## Add a component

tslkit is a [shadcn registry](https://ui.shadcn.com/docs/registry), so the shadcn CLI installs from it:

```bash
npx shadcn@latest add https://tslkit.vercel.app/r/windmill.json
```

Files go to `src/tslkit/`, and the helpers a component needs come with it. You need `three@^0.187`.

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
- a **node view** of the TSL graph behind its materials,
- the install command and credits.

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
