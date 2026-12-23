/**
 * Every component in tslkit, as plain data. The site, the shadcn registry
 * build (scripts/build-registry.ts) and llms.txt all read this file.
 *
 * To add a component: put its source under registry/<category>/, add an
 * entry here, and add a preview in src/lib/previews.ts.
 */

export type Category = "lib" | "props" | "characters" | "items" | "landmarks" | "vehicles";

export interface Item {
  /** Unique, kebab-case. Also the URL slug and the shadcn registry name. */
  name: string;
  title: string;
  category: Category;
  /** One or two plain sentences: what it looks like or does. */
  description: string;
  /** Source files, relative to registry/. The first one holds the main export. */
  files: string[];
  /** The function or class to call. */
  exports: string[];
  /** Other tslkit items this one imports. */
  requires?: string[];
  /**
   * A short, runnable usage snippet. `scene` (where to add things) and
   * `onFrame((t, dt) => ...)` are in scope, as in the site's playground.
   */
  usage: string;
  /** Where it came from, and any third-party credit. */
  credit: string;
}

export const CATEGORIES: { id: Category; title: string }[] = [
  { id: "props", title: "Props" },
  { id: "characters", title: "Characters" },
  { id: "items", title: "Items" },
  { id: "landmarks", title: "Landmarks" },
  { id: "vehicles", title: "Vehicles" },
  { id: "lib", title: "Library" },
];

const FRAMESLICE = "Frameslice hill-road scene (Md Mosabbir Hossain Khan, MIT).";
const ISLAND = "Frameslice Beacon Island (Md Mosabbir Hossain Khan, MIT).";
const FOLIO_INSPIRED = "Frameslice (MIT). Inspired by the objects in Bruno Simon's folio-2025; no geometry was copied.";

/** A kit prop: one geometry function drawn with kitMaterial(). */
function prop(
  name: string,
  title: string,
  fn: string,
  description: string,
  opts: { args?: string; material?: string; extra?: string[]; credit?: string } = {},
): Item {
  const exports = [fn, ...(opts.extra ?? [])];
  return {
    name,
    title,
    category: "props",
    description,
    files: [`props/${name}.ts`],
    exports,
    requires: ["builder", "kit-material"],
    usage: `import { Mesh } from "three/webgpu";
import { ${exports.join(", ")} } from "@/tslkit/props/${name}";
import { kitMaterial } from "@/tslkit/lib/kit-material";

const mesh = new Mesh(${fn}(${opts.args ?? ""}), kitMaterial(${opts.material ?? ""}));
scene.add(mesh);`,
    credit: opts.credit ?? FRAMESLICE,
  };
}

export const ITEMS: Item[] = [
  // ---- library -------------------------------------------------------------
  {
    name: "builder",
    title: "Builder",
    category: "lib",
    description:
      "Merges many placed primitives into one flat-shaded geometry with baked colour, glow, spin and tag channels. Every prop is built with it.",
    files: ["lib/builder.ts", "lib/color.ts"],
    exports: ["Builder", "at", "seeded", "linear"],
    usage: `import { BoxGeometry, Mesh } from "three/webgpu";
import { Builder, at } from "@/tslkit/lib/builder";
import { kitMaterial } from "@/tslkit/lib/kit-material";
import { linear } from "@/tslkit/lib/color";

const geo = new Builder()
  .add(new BoxGeometry(1, 1, 1), at(0, 0.5, 0), linear(0xd8352a), { top: linear(0xffc32e) })
  .build();
scene.add(new Mesh(geo, kitMaterial()));`,
    credit: FRAMESLICE,
  },
  {
    name: "kit-material",
    title: "Kit material",
    category: "lib",
    description:
      "The TSL node material for Builder geometry: vertex colours, glowing faces driven by one shared uniform, and parts that spin about a hub on the GPU.",
    files: ["lib/kit-material.ts"],
    exports: ["kitMaterial", "glowLevel", "tintTags", "MEADOW"],
    usage: `import { Mesh } from "three/webgpu";
import { kitMaterial, glowLevel } from "@/tslkit/lib/kit-material";
import { windmillGeometry, WINDMILL_HUB } from "@/tslkit/props/windmill";

const material = kitMaterial({ hub: WINDMILL_HUB, spinRate: 0.8 });
glowLevel.value = 1; // night: lamps and lanterns light up
scene.add(new Mesh(windmillGeometry(), material));`,
    credit: FRAMESLICE,
  },
  {
    name: "merger",
    title: "Merger",
    category: "lib",
    description:
      "Copies shapes into one vertex-coloured mesh, keeping each shape's own normals, so a whole landmark is a single draw call.",
    files: ["lib/merger.ts"],
    exports: ["Merger", "hash"],
    usage: `import { BoxGeometry, Matrix4, Mesh, MeshStandardMaterial } from "three/webgpu";
import { Merger } from "@/tslkit/lib/merger";

const m = new Merger();
m.add(new BoxGeometry(1, 1, 1), new Matrix4(), 0xc9bfae, 0.15);
scene.add(new Mesh(m.build(), new MeshStandardMaterial({ vertexColors: true, flatShading: true })));`,
    credit: ISLAND,
  },

  // ---- props ---------------------------------------------------------------
  prop(
    "basalt",
    "Basalt columns",
    "basaltGeometry",
    "Hexagonal columns on a hex grid, tallest in the middle and stepping down, a few broken in two, some with mossy tops.",
    { args: "11" },
  ),
  {
    name: "rock",
    title: "Boulder",
    category: "props",
    description:
      "A once-subdivided icosahedron with every corner pushed in or out by a hash and a flattened top. Pass a seed for a different rock.",
    files: ["props/rock.ts"],
    exports: ["rockGeometry"],
    requires: ["merger"],
    usage: `import { Mesh, MeshStandardNodeMaterial } from "three/webgpu";
import { rockGeometry } from "@/tslkit/props/rock";

const rock = new Mesh(rockGeometry(3), new MeshStandardNodeMaterial({ color: 0xb4aca2, flatShading: true }));
scene.add(rock);`,
    credit: ISLAND,
  },
  prop(
    "fence",
    "Rail fence",
    "fenceGeometry",
    "One 2.5 m length of rail fence along local z: two posts and two rails. Repeat it every 2.5 m.",
  ),
  prop("log", "Fallen log", "logGeometry", "A log lying along x with pale cut ends and a short branch stub."),
  prop("stump", "Tree stump", "stumpGeometry", "A stump with four roots and a pale cut top."),
  prop("hay", "Hay bales", "hayGeometry", "Two round hay bales, one lying and one standing."),
  prop(
    "camp",
    "Campsite",
    "campGeometry",
    "A tent, a ring of stones round glowing embers, a firewood stack and a crate.",
  ),
  prop("lamp", "Lamp post", "lampGeometry", "A dark iron post with a crossbar and a lantern that glows at night."),
  prop(
    "stones",
    "Standing stones",
    "stonesGeometry",
    "Two uprights with a lintel, three more in a broken ring and one fallen, all with mossy tops.",
  ),
  prop(
    "windmill",
    "Windmill",
    "windmillGeometry",
    "A tapered round tower with a red cap and four sails that turn on the GPU.",
    {
      material: "{ hub: WINDMILL_HUB, spinRate: 0.8 }",
      extra: ["WINDMILL_HUB"],
    },
  ),
  prop(
    "mushroom",
    "Mushrooms",
    "mushroomGeometry",
    "Three to five mushrooms with pale stems; odd seeds give red caps, even seeds tan.",
    { args: "3" },
  ),
  prop(
    "flower-patch",
    "Flower patch",
    "flowerPatchGeometry",
    "Fourteen small flowers on stems in a two-colour palette.",
    {
      args: "7, FLOWER_PALETTES.pink",
      extra: ["FLOWER_PALETTES"],
    },
  ),
  prop(
    "flower-mix",
    "Meadow flowers",
    "flowerMixGeometry",
    "Daisies and little cups on stems. Each head is tagged, so tintTags() gives every patch its own colours.",
    { args: "5" },
  ),
  prop(
    "glow-flower",
    "Glow flowers",
    "glowFlowerGeometry",
    "Tall stems bowing under round bulbs that glow a little by day and brightly at night.",
    { args: "9" },
  ),
  prop("bench", "Park bench", "benchGeometry", "A slatted seat and back on dark iron legs.", {
    credit: FOLIO_INSPIRED,
  }),
  prop("bricks", "Brick pile", "bricksGeometry", "A half-built brick wall with a few bricks spilled on the grass.", {
    credit: FOLIO_INSPIRED,
  }),
  prop("crates", "Crates", "cratesGeometry", "A stack of red crates with yellow bands, one fallen off.", {
    credit: FOLIO_INSPIRED,
  }),
  prop(
    "bowling",
    "Bowling set",
    "bowlingGeometry",
    "Ten pins in their triangle on a pale lane, with a ball rolling up.",
    { credit: FOLIO_INSPIRED },
  ),
  prop("cones", "Traffic cones", "conesGeometry", "Six cones round a slalom, one knocked over.", {
    credit: FOLIO_INSPIRED,
  }),
  prop("outhouse", "Outhouse", "outhouseGeometry", "A lone wooden outhouse with a glowing moon cut in the door.", {
    credit: FOLIO_INSPIRED,
  }),
  prop(
    "lanterns",
    "Lantern string",
    "lanternsGeometry",
    "Seven paper lanterns in six colours strung between two posts, glowing at night.",
    { credit: FOLIO_INSPIRED },
  ),
  prop(
    "stand",
    "Cookie stand",
    "standGeometry",
    "A stall with a striped awning, a plate of cookies and a giant cookie sign.",
    { credit: FOLIO_INSPIRED },
  ),
  prop(
    "turbine",
    "Wind turbine",
    "turbineGeometry",
    "A 24 m white tower with a nacelle and three red-tipped blades that turn on the GPU.",
    {
      material: "{ hub: TURBINE_HUB, spinRate: 0.6 }",
      extra: ["TURBINE_HUB"],
    },
  ),
  prop(
    "lighthouse",
    "Lighthouse",
    "lighthouseGeometry",
    "Red and white bands on a rocky base, with a lantern that lights up at night.",
    { extra: ["LANTERN_Y"] },
  ),
  prop(
    "ramp",
    "Jump ramp",
    "rampGeometry",
    "A plank ramp with yellow rails and a striped top edge. Give it a length, height and half-width.",
    { args: "6, 1.4, 2.2" },
  ),
  prop(
    "gantry",
    "Speed camera gantry",
    "gantryGeometry",
    "Two posts and a beam over the road, a camera box and a 60 sign with seven-segment digits.",
    { extra: ["SPEEDCAM_LENS"] },
  ),

  // ---- characters ----------------------------------------------------------
  {
    name: "bots",
    title: "Island bots",
    category: "characters",
    description:
      "Pip, Lumen, Moss, Tock and Kettle: soft round bots with no eyes, just eyebrows and a mouth that show the mood. Each has its own animated extra (antenna, lamp, sprout, clock hands, kettle lid).",
    files: ["characters/bots.ts"],
    exports: ["makeBot", "animateBot", "BotKind", "Mood"],
    usage: `import { makeBot, animateBot } from "@/tslkit/characters/bots";

const pip = makeBot("pip");
pip.mood = "curious";
scene.add(pip.root);
onFrame((t) => animateBot(pip, t, 0, false));`,
    credit: ISLAND,
  },
  {
    name: "clinker",
    title: "Clinker",
    category: "characters",
    description:
      "A grumpy furnace bot: an iron barrel body, a chimney, thick cross eyebrows, a glowing grate for a mouth and a cannon arm. Set its state to wind up, fire or cool down.",
    files: ["characters/clinker.ts"],
    exports: ["Clinker", "ClinkerState"],
    usage: `import { Clinker } from "@/tslkit/characters/clinker";

const c = new Clinker(0x8a5a4a);
scene.add(c.root);
onFrame((t, dt) => {
  c.walk += dt * 3;
  c.pose(t, 1);
});`,
    credit: ISLAND,
  },

  // ---- items ---------------------------------------------------------------
  {
    name: "quest-items",
    title: "Quest items",
    category: "items",
    description:
      "Small things to find or carry: a watering can, sea glass in three colours, a glowing spark core, a lens and a brass gear.",
    files: ["items/items.ts"],
    exports: ["makeItem", "ITEM_KINDS", "ItemKind"],
    usage: `import { makeItem } from "@/tslkit/items/items";

scene.add(makeItem("core"));`,
    credit: ISLAND,
  },
  {
    name: "gem",
    title: "Gem cluster",
    category: "items",
    description: "Faceted crystals growing out of a half-sunk rock, glowing in one of four hues.",
    files: ["items/gems.ts"],
    exports: ["makeGem", "GEM_HUES"],
    requires: ["rock"],
    usage: `import { makeGem } from "@/tslkit/items/gems";

const gem = makeGem(2); // amber
scene.add(gem.root);`,
    credit: ISLAND,
  },

  // ---- landmarks -----------------------------------------------------------
  {
    name: "island-landmarks",
    title: "Island landmarks",
    category: "landmarks",
    description:
      "Beacon Island's places on flat ground: the lighthouse with a turning beam, the dock and rowboat, Moss's garden, pond stones and reeds, Tock's chime frame, the ruins with a glowing gate and the signpost.",
    files: ["landmarks/island.ts"],
    exports: [
      "makeIslandLighthouse",
      "makeDock",
      "makeGarden",
      "makePondEdge",
      "makeChimeFrame",
      "makeRuins",
      "makeSignpost",
    ],
    requires: ["merger"],
    usage: `import { makeIslandLighthouse } from "@/tslkit/landmarks/island";

const lh = makeIslandLighthouse();
lh.beam.visible = true;
scene.add(lh.group);`,
    credit: ISLAND,
  },

  // ---- vehicles ------------------------------------------------------------
  {
    name: "jeep",
    title: "Jeep",
    category: "vehicles",
    description:
      "A boxy trail truck in dark red and grey: painted body on a dark chassis, roof rack, light bar, snorkel, glowing lamps, guards over four chunky wheels and a spare on the tailgate.",
    files: ["vehicles/jeep.ts", "vehicles/jeep-body.ts"],
    exports: ["makeJeep", "jeepMaterial", "jeepLamps", "makeWheel"],
    usage: `import { makeJeep, jeepLamps } from "@/tslkit/vehicles/jeep";

const jeep = makeJeep();
scene.add(jeep.root);
jeepLamps.value = 1; // 0 turns the lamps off
onFrame((t) => jeep.roll(t * 3));`,
    credit:
      "Frameslice (MIT). The layout follows Bruno Simon's folio-2025 car (MIT); the shape, proportions and colours are original and no geometry was copied.",
  },
];

export function getItem(name: string): Item | undefined {
  return ITEMS.find((i) => i.name === name);
}
