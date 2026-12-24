/**
 * Every component in tslkit, as plain data. The site, the shadcn registry
 * build (scripts/build-registry.ts) and llms.txt all read this file.
 *
 * To add a component: put its source under registry/<category>/, add an
 * entry here, and add a preview in src/lib/previews.ts.
 */

export type Category =
  "lib" | "scenes" | "nature" | "fx" | "props" | "characters" | "items" | "landmarks" | "vehicles" | "materials";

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
  { id: "scenes", title: "Scenes" },
  { id: "nature", title: "Nature" },
  { id: "fx", title: "Effects" },
  { id: "props", title: "Props" },
  { id: "characters", title: "Characters" },
  { id: "items", title: "Items" },
  { id: "landmarks", title: "Landmarks" },
  { id: "vehicles", title: "Vehicles" },
  { id: "materials", title: "Materials" },
  { id: "lib", title: "Library" },
];

const FRAMESLICE = "Frameslice hill-road scene (Md Mosabbir Hossain Khan, MIT).";
const ISLAND = "Frameslice Beacon Island (Md Mosabbir Hossain Khan, MIT).";
const BRUNO = (what: string) =>
  `Bruno Simon's folio-2025 (MIT, © Bruno Simon), ${what}, as ported in Frameslice (MIT). See THIRD_PARTY_NOTICES.md.`;
const JEEP = (more = "") => `Jeep World (Md Mosabbir Hossain Khan, MIT).${more && ` ${more}`}`;
const NEAR = "After Too Close (MIT-0, spawnite/arcade); no model of it is used. See THIRD_PARTY_NOTICES.md.";
const FOLIO = (what: string) => `After ${what} in Bruno Simon's folio-2025 (MIT). See THIRD_PARTY_NOTICES.md.`;
const ORIGINAL = "tslkit (MIT).";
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
  // ---- Bruno Simon's folio-2025 -------------------------------------------
  {
    name: "folio",
    title: "Folio shading and wind",
    category: "lib",
    description:
      "Bruno Simon's look: his seeded random, his tiling perlin texture, his wind and his default material (warm light, purple core shadow, caught drop shadows, light bounced up from the ground).",
    files: ["lib/folio.ts"],
    exports: ["folioMaterial", "folioLight", "Wind", "sharedWind", "perlinTexture", "alea"],
    usage: `import { Mesh, TorusKnotGeometry } from "three/webgpu";
import { color } from "three/tsl";
import { folioMaterial, folioLight } from "@/tslkit/lib/folio";

const mesh = new Mesh(new TorusKnotGeometry(0.8, 0.28, 160, 24), folioMaterial({ colorNode: color("#d8cf3b") }));
mesh.position.y = 1.2;
scene.add(mesh);
onFrame((t) => folioLight.direction.value.set(Math.cos(t), 0.8, Math.sin(t)).normalize());`,
    credit: BRUNO("World/Wind.js, Noises.js and Materials.js"),
  },
  {
    name: "paint",
    title: "Painted text",
    category: "lib",
    description: "Paints centred lines of text on a coloured ground into a texture, for signs, boards and banners.",
    files: ["lib/paint.ts"],
    exports: ["paintText"],
    usage: `import { Mesh, MeshStandardNodeMaterial, PlaneGeometry } from "three/webgpu";
import { paintText } from "@/tslkit/lib/paint";

const map = paintText(["HELLO", "world"], { background: "#ffc32e", border: "#222" });
const sign = new Mesh(new PlaneGeometry(4, 2), new MeshStandardNodeMaterial({ map }));
sign.position.y = 1.5;
scene.add(sign);`,
    credit: ORIGINAL,
  },
  {
    name: "trees",
    title: "Trees, bushes and flowers",
    category: "nature",
    description:
      "Bruno Simon's oak, birch and cherry: his trunk models with balls of camera-facing leaves cut out by his foliage shape, swaying in the wind. Also round bushes and white flower tufts.",
    files: ["nature/trees.ts", "nature/folio-data.ts"],
    exports: ["makeTree", "makeBush", "makeFlowers", "leafBalls", "TREE_KINDS", "FOLIAGE_COLORS"],
    requires: ["folio"],
    usage: `import { makeTree, makeBush, makeFlowers } from "@/tslkit/nature/trees";
import { sharedWind } from "@/tslkit/lib/folio";

const oak = makeTree("oak");
scene.add(oak);
const bush = makeBush(3, 2);
bush.position.set(3, 0, 1);
scene.add(bush, makeFlowers(40, 2.5));
onFrame((t, dt) => sharedWind.update(dt));`,
    credit: BRUNO("World/Trees.js, Foliage.js, Bushes.js and Flowers.js (trunk models and leaf data included)"),
  },
  {
    name: "grass",
    title: "Grass field",
    category: "nature",
    description:
      "Bruno Simon's grass: thousands of single-triangle blades that face the camera and bend in the wind, dark at the foot and lit at the tip, on a round patch. A mask keeps it from coming up through a car or anything else that drives in it.",
    files: ["nature/grass.ts", "nature/grass-mask.ts"],
    exports: ["makeGrass", "GrassMask", "GRASS_COLOR"],
    requires: ["folio"],
    usage: `import { BoxGeometry, Mesh, MeshStandardNodeMaterial } from "three/webgpu";
import { makeGrass } from "@/tslkit/nature/grass";
import { GrassMask } from "@/tslkit/nature/grass-mask";
import { sharedWind } from "@/tslkit/lib/folio";

// Leave the mask out if nothing stands in the grass.
const mask = new GrassMask();
scene.add(makeGrass({ size: 10, mask }));

const crate = new Mesh(new BoxGeometry(1.6, 1, 2.4).translate(0, 0.5, 0), new MeshStandardNodeMaterial({ color: "#c0392b" }));
scene.add(crate);
mask.add(crate);

onFrame((t, dt) => {
  sharedWind.update(dt);
  crate.position.set(Math.cos(t * 0.6) * 2.4, 0, Math.sin(t * 0.6) * 2.4);
  crate.rotation.y = -t * 0.6;
  mask.update(); // after things have moved
});`,
    credit: BRUNO("World/Grass.js"),
  },
  {
    name: "water",
    title: "Pond",
    category: "nature",
    description:
      "Clear water running from turquoise shallows to a deep-blue middle, with white ripple lines rolling to the shore and a white rim at the edge.",
    files: ["nature/water.ts"],
    exports: ["makePond"],
    requires: ["folio"],
    usage: `import { makePond } from "@/tslkit/nature/water";

const pond = makePond({ radius: 5 });
scene.add(pond.mesh);
pond.speed.value = 1.5; // ripples roll faster`,
    credit: BRUNO("World/WaterSurface.js"),
  },
  {
    name: "lightning",
    title: "Lightning",
    category: "fx",
    description:
      "Blue sparks rise from the ground, then an orange-to-blue bolt lands, drifts out and thins, and a burst of sparks scatters. Strike where you like, or let it storm at random.",
    files: ["fx/lightning.ts"],
    exports: ["Lightning", "ANTICIPATION"],
    requires: ["folio"],
    usage: `import { Lightning } from "@/tslkit/fx/lightning";

const storm = new Lightning({ odds: 0.35, radius: 6 });
scene.add(storm.group);
storm.strike(0, 0, 0);
onFrame((t, dt) => storm.update(dt));`,
    credit: BRUNO("World/Lightnings.js and Geometries/LineGeometry.js"),
  },
  {
    name: "rain",
    title: "Rain and snow",
    category: "fx",
    description:
      "Thin falling lines that lean with the wind and loop in a square; turn up the snow and they slow down and turn into white flakes.",
    files: ["fx/rain.ts"],
    exports: ["Rain"],
    requires: ["folio"],
    usage: `import { Rain } from "@/tslkit/fx/rain";

const rain = new Rain({ size: 20 });
rain.set(0.8, 0, 0.5); // rain, snow, wind (0..1)
scene.add(rain.mesh);
onFrame((t, dt) => rain.update(dt));`,
    credit: BRUNO("World/RainLines.js"),
  },
  {
    name: "fireflies",
    title: "Fireflies",
    category: "fx",
    description: "Small orange glowing discs drifting lazily over the ground. Fade them in at night with `night`.",
    files: ["fx/fireflies.ts"],
    exports: ["makeFireflies"],
    requires: ["folio"],
    usage: `import { makeFireflies } from "@/tslkit/fx/fireflies";

const ff = makeFireflies({ count: 60, span: 8 });
scene.add(ff.mesh);
ff.night.value = 1;`,
    credit: BRUNO("World/PoleLights.js fireflies"),
  },
  {
    name: "boost-trail",
    title: "Boost trail",
    category: "fx",
    description:
      "A glowing ribbon that streams behind whatever you move, orange at the head through pink to deep blue, fading as it goes.",
    files: ["fx/boost-trail.ts"],
    exports: ["BoostTrail"],
    usage: `import { BoostTrail } from "@/tslkit/fx/boost-trail";

const trail = new BoostTrail();
scene.add(trail.mesh);
onFrame((t, dt) => {
  trail.position.set(Math.cos(t) * 3, 1 + Math.sin(t * 3) * 0.3, Math.sin(t) * 3);
  trail.update(dt);
});`,
    credit: BRUNO("Trails.js"),
  },
  {
    name: "road",
    title: "Road",
    category: "props",
    description:
      "Country road along any path: dark grainy asphalt, white edge lines, a dashed yellow centre line and dusty verges, all drawn in the shader.",
    files: ["props/road.ts"],
    exports: ["makeRoad", "roadGeometry", "roadMaterial"],
    usage: `import { makeRoad } from "@/tslkit/props/road";

scene.add(makeRoad([[-20, 0, 0], [-6, 0, 4], [6, 0, -4], [20, 0, 0]]));`,
    credit: "Frameslice hill road (MIT), rebuilt for tslkit.",
  },
  {
    name: "billboard",
    title: "Roadside board",
    category: "props",
    description:
      "A big painted board on two wooden posts with a frame and a roof plank. Paint your own text or picture on it.",
    files: ["props/billboard.ts"],
    exports: ["makeBillboard"],
    requires: ["builder", "kit-material", "paint"],
    usage: `import { makeBillboard } from "@/tslkit/props/billboard";

const board = makeBillboard(["mosabbir.tech", "come say hi"]);
scene.add(board.group);
board.glow.value = 0.6; // lit at night`,
    credit: "Frameslice road boards (MIT).",
  },
  {
    name: "banner",
    title: "Banner flag",
    category: "props",
    description: "A tall feather banner on a pole, rippling in the wind, with your text painted along it.",
    files: ["props/banner.ts"],
    exports: ["makeBanner"],
    requires: ["paint"],
    usage: `import { makeBanner } from "@/tslkit/props/banner";

const flag = makeBanner("START", { background: "#3b4cc0" });
scene.add(flag.group);`,
    credit: ORIGINAL,
  },
  {
    name: "meadow",
    title: "Meadow",
    category: "scenes",
    description:
      "A template scene: grass, a pond, an oak, a birch and a cherry, bushes, flowers, a road with a painted board, a banner, a lamp and fireflies.",
    files: ["scenes/meadow.ts"],
    exports: ["makeMeadow"],
    requires: ["trees", "grass", "water", "fireflies", "road", "billboard", "banner", "lamp", "kit-material"],
    usage: `import { makeMeadow } from "@/tslkit/scenes/meadow";

const meadow = makeMeadow({ sign: ["my island", "est. 2026"] });
scene.add(meadow.group);
onFrame((t, dt) => meadow.update(dt));`,
    credit: BRUNO("the grass, trees, water and fireflies") + " Layout original to tslkit.",
  },
  {
    name: "blueprint",
    title: "Blueprint",
    category: "lib",
    description:
      "Buildings as plain data: boxes, drums and balls with a colour and a skin (stone, planks, plaster, tiles, rock, tin, ice, earth, marble, raked sand) become one smooth mesh with rounded, worn edges.",
    files: [
      "lib/blueprint.ts",
      "lib/soft-builder.ts",
      "lib/soft-material.ts",
      "lib/soften.ts",
      "lib/skins.ts",
      "lib/hash.ts",
    ],
    exports: ["blueprintGeometry", "SoftBuilder", "softMaterial", "skinned"],
    requires: ["builder", "folio", "kit-material"],
    usage: `import { Mesh } from "three/webgpu";
import { blueprintGeometry, block, post } from "@/tslkit/lib/blueprint";
import { softMaterial } from "@/tslkit/lib/soft-material";

const tower = blueprintGeometry([
  post(0, 0, 4, 1.4, 1.1, 0xb3a898, 14, 0, { skin: "stone" }),
  post(0, 0, 1.8, 1.7, 0.05, 0xd8352a, 14, 4, { skin: "tiles" }),
  block(0, 0.9, 1.25, 0.9, 1.8, 0.4, 0x9a6b45, { skin: "planks" }),
]);
scene.add(new Mesh(tower, softMaterial()));`,
    credit: JEEP("The material's light is Bruno Simon's (folio-2025, MIT)."),
  },
  {
    name: "tornado",
    title: "Tornado",
    category: "fx",
    description:
      "A tornado under its own storm cloud: a twisted, glowing funnel, torn dust, a wide turning cloud, lightning, embers and farm things flying round. Move it and it leans the way it goes.",
    files: ["fx/tornado.ts", "fx/tornado-shape.ts", "fx/tornado-smoke.ts", "fx/tornado-bolts.ts", "fx/tornado-loot.ts"],
    exports: ["Tornado"],
    requires: ["blueprint", "folio", "round-bale"],
    usage: `import { Tornado } from "@/tslkit/fx/tornado";

const tornado = new Tornado({ size: 0.12, color: 0xff544d });
scene.add(tornado.group);
onFrame((t, dt) => {
  tornado.group.position.set(Math.sin(t * 0.3) * 1.5, 0, Math.cos(t * 0.2) * 1.5);
  tornado.update(dt);
});`,
    credit: JEEP(
      "The funnel and dust are after Bruno Simon's folio-2025 (MIT), the ground swirl after three.js's tornado example (MIT), the cloud, ring and flying things after Too Close (MIT-0). See THIRD_PARTY_NOTICES.md.",
    ),
  },
  {
    name: "explosion",
    title: "Explosion",
    category: "fx",
    description:
      "A ball of fire that swells and is eaten away by noise, with splinters, and bursts of firework stars. Ten fires and 420 sparks in two draw calls.",
    files: ["fx/explosion.ts"],
    exports: ["Explosions"],
    requires: ["folio", "builder"],
    usage: `import { Explosions } from "@/tslkit/fx/explosion";

const boom = new Explosions();
scene.add(boom.group);
let next = 0;
onFrame((t, dt) => {
  if (t > next) {
    next = t + 2.5;
    boom.blast(0, 1, 0, 5);
    boom.firework(3, 6, 0);
  }
  boom.update(dt);
});`,
    credit: JEEP(FOLIO("Fireballs.js")),
  },
  {
    name: "leaves",
    title: "Fallen leaves",
    category: "fx",
    description:
      "Leaves, petals or straw lying on the ground. Wind lifts them, a car or player stirs them up, and blow() throws them.",
    files: ["fx/leaves.ts"],
    exports: ["Leaves", "LEAVES"],
    requires: ["folio", "builder"],
    usage: `import { Leaves } from "@/tslkit/fx/leaves";

const leaves = new Leaves({ count: 600, span: 14 });
scene.add(leaves.mesh);
let next = 2;
onFrame((t, dt) => {
  if (t > next) {
    next = t + 5;
    leaves.blow(0, 0, 4); // a blast in the middle
  }
  leaves.update(dt, { x: 1, z: 0, strength: 0.8 });
});`,
    credit: JEEP(FOLIO("Leaves.js")),
  },
  {
    name: "wind-lines",
    title: "Wind lines",
    category: "fx",
    description: "Thin white strokes that run along the wind now and then; some turn a loop. One draw call.",
    files: ["fx/wind-lines.ts"],
    exports: ["WindLines"],
    requires: [],
    usage: `import { WindLines } from "@/tslkit/fx/wind-lines";

const wind = new WindLines({ around: 5 });
scene.add(wind.mesh);
onFrame((t, dt) => wind.update(dt, 0.8, 1, 0));`,
    credit: JEEP(FOLIO("WindLines.js")),
  },
  {
    name: "contact-shadow",
    title: "Contact shadow",
    category: "fx",
    description:
      "The soft dark patch under a car, darkest at the tyres. One square, no texture; works without a shadow map.",
    files: ["fx/contact-shadow.ts"],
    exports: ["makeContactShadow"],
    requires: [],
    usage: `import { makeContactShadow } from "@/tslkit/fx/contact-shadow";

const shadow = makeContactShadow({ wheels: [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]] });
shadow.mesh.position.y = 0.03;
scene.add(shadow.mesh);`,
    credit: JEEP(NEAR),
  },
  {
    name: "growths",
    title: "Strange growths",
    category: "nature",
    description:
      "Void coral, a rock needle with a floating light, basalt pipes with embers, a heap of cloud, balanced slabs and a stone lantern.",
    files: ["nature/growths.ts"],
    exports: ["growthGeometry", "GROWTH_KINDS"],
    requires: ["blueprint"],
    usage: `import { Mesh } from "three/webgpu";
import { growthGeometry } from "@/tslkit/nature/growths";
import { softMaterial } from "@/tslkit/lib/soft-material";

scene.add(new Mesh(growthGeometry("voidCoral"), softMaterial()));`,
    credit: JEEP(),
  },
  {
    name: "farm",
    title: "Farm buildings",
    category: "props",
    description:
      "A red barn with lit windows, a silo, a grain bin and a washing line, in flat bright colours with planks, tiles and tin.",
    files: ["props/farm.ts"],
    exports: ["farmGeometry", "FARM_KINDS"],
    requires: ["blueprint"],
    usage: `import { Mesh } from "three/webgpu";
import { farmGeometry } from "@/tslkit/props/farm";
import { softMaterial } from "@/tslkit/lib/soft-material";

scene.add(new Mesh(farmGeometry("barn"), softMaterial()));`,
    credit: JEEP(NEAR),
  },
  {
    name: "round-bale",
    title: "Round hay bale",
    category: "props",
    description: "A round bale that sags where it lies, with wound ends, twine and loose wisps; also a stack of three.",
    files: ["props/round-bale.ts"],
    exports: ["baleGeometry", "baleStackGeometry"],
    requires: ["blueprint"],
    usage: `import { Mesh } from "three/webgpu";
import { baleStackGeometry } from "@/tslkit/props/round-bale";
import { softMaterial } from "@/tslkit/lib/soft-material";

scene.add(new Mesh(baleStackGeometry(), softMaterial()));`,
    credit: JEEP(NEAR),
  },
  {
    name: "wind-pump",
    title: "Wind pump",
    category: "props",
    description: "A steel farm wind pump with a wheel of twelve sails that turns on the GPU, a red tail and a trough.",
    files: ["props/wind-pump.ts"],
    exports: ["windPumpGeometry", "WIND_PUMP_HUB"],
    requires: ["blueprint"],
    usage: `import { Mesh } from "three/webgpu";
import { windPumpGeometry, WIND_PUMP_HUB } from "@/tslkit/props/wind-pump";
import { softMaterial } from "@/tslkit/lib/soft-material";

scene.add(new Mesh(windPumpGeometry(), softMaterial({ hub: WIND_PUMP_HUB, spinRate: 1.2 })));`,
    credit: JEEP(NEAR),
  },
  {
    name: "explosives",
    title: "Explosives",
    category: "props",
    description:
      "A TNT crate, a fuel barrel, a jump mine and a box of fireworks. Set them off with the explosion effect.",
    files: ["props/explosives.ts"],
    exports: ["explosiveGeometry", "EXPLOSIVE_KINDS"],
    requires: ["blueprint"],
    usage: `import { Mesh } from "three/webgpu";
import { explosiveGeometry } from "@/tslkit/props/explosives";
import { softMaterial } from "@/tslkit/lib/soft-material";

scene.add(new Mesh(explosiveGeometry("tnt"), softMaterial()));`,
    credit: JEEP("The idea of a crate to drive into is from Bruno Simon's folio-2025; no geometry was copied."),
  },
  {
    name: "balls",
    title: "Football, bowling ball and pin",
    category: "props",
    description:
      "A leather football, a swirly bowling ball with its three holes and a striped pin. The balls have a radius of 1.",
    files: ["props/balls.ts"],
    exports: ["footballGeometry", "bowlingBallGeometry", "pinGeometry"],
    requires: ["blueprint"],
    usage: `import { Mesh } from "three/webgpu";
import { footballGeometry } from "@/tslkit/props/balls";
import { softMaterial } from "@/tslkit/lib/soft-material";

scene.add(new Mesh(footballGeometry(), softMaterial({ skins: false })));`,
    credit: JEEP(),
  },
  {
    name: "balloon",
    title: "Hot-air balloon",
    category: "props",
    description:
      "A coral, cream and gold balloon with a basket, a burner and a banner with your own words, swaying in the wind.",
    files: ["props/balloon.ts"],
    exports: ["makeBalloon", "balloonGeometry"],
    requires: ["blueprint", "paint"],
    usage: `import { makeBalloon } from "@/tslkit/props/balloon";

const balloon = makeBalloon("HELLO", "GOODBYE"); // front and back of the banner
balloon.group.position.y = 11;
scene.add(balloon.group);
onFrame((t) => balloon.update(t));`,
    credit: JEEP(),
  },
  {
    name: "power-line",
    title: "Power line",
    category: "props",
    description:
      "Wooden poles with teal insulators and wires hanging between them, along any path you give. Two draw calls.",
    files: ["props/power-line.ts"],
    exports: ["makePowerLine"],
    requires: ["blueprint"],
    usage: `import { makePowerLine } from "@/tslkit/props/power-line";

scene.add(makePowerLine([[-24, 0, 0], [0, 0, 4], [24, 0, 0]]));`,
    credit: JEEP(NEAR),
  },
  {
    name: "wonders",
    title: "Wonders",
    category: "landmarks",
    description:
      "Seven big places: a pod village, a vermilion gate, void spires, a burning gate, a hall on the clouds, a broken bridge and a ruined chapel.",
    files: ["landmarks/wonders.ts"],
    exports: ["wonderGeometry", "WONDER_KINDS"],
    requires: ["blueprint"],
    usage: `import { Mesh } from "three/webgpu";
import { wonderGeometry } from "@/tslkit/landmarks/wonders";
import { softMaterial } from "@/tslkit/lib/soft-material";

scene.add(new Mesh(wonderGeometry("skyGate"), softMaterial()));`,
    credit: JEEP(),
  },
  {
    name: "grounds",
    title: "Laid grounds",
    category: "landmarks",
    description:
      "Nineteen floors for places to stand on, laid stone by stone: cobbles, a desert mosaic, raked gravel, basalt columns, a frozen pond, a farmyard and more.",
    files: ["landmarks/grounds.ts"],
    exports: ["groundGeometry", "groundHeight", "GROUND_KINDS"],
    requires: ["blueprint"],
    usage: `import { Mesh } from "three/webgpu";
import { groundGeometry } from "@/tslkit/landmarks/grounds";
import { softMaterial } from "@/tslkit/lib/soft-material";

scene.add(new Mesh(groundGeometry("mosaic"), softMaterial()));`,
    credit: JEEP(),
  },
  {
    name: "lava",
    title: "Lava",
    category: "materials",
    description: "Slow-moving fractal noise through a dark-red to yellow ramp; the hottest parts glow.",
    files: ["materials/lava.ts"],
    exports: ["lavaMaterial"],
    usage: `import { Mesh, TorusKnotGeometry } from "three/webgpu";
import { lavaMaterial } from "@/tslkit/materials/lava";

scene.add(new Mesh(new TorusKnotGeometry(0.6, 0.22, 200, 32), lavaMaterial()));`,
    credit: "tslkit (MIT). Made in the tslkit shader editor; open it there from the Examples menu.",
  },
  {
    name: "hologram",
    title: "Hologram",
    category: "materials",
    description: "Dark glass with cyan scan lines that climb the model and a bright fresnel rim.",
    files: ["materials/hologram.ts"],
    exports: ["hologramMaterial"],
    usage: `import { Mesh, TorusKnotGeometry } from "three/webgpu";
import { hologramMaterial } from "@/tslkit/materials/hologram";

scene.add(new Mesh(new TorusKnotGeometry(0.6, 0.22, 200, 32), hologramMaterial()));`,
    credit: "tslkit (MIT). Made in the tslkit shader editor; open it there from the Examples menu.",
  },
  {
    name: "cells",
    title: "Cells",
    category: "materials",
    description: "Voronoi cells in slate blues, glossy in the middle of each cell and matte at the seams.",
    files: ["materials/cells.ts"],
    exports: ["cellsMaterial"],
    usage: `import { Mesh, TorusKnotGeometry } from "three/webgpu";
import { cellsMaterial } from "@/tslkit/materials/cells";

scene.add(new Mesh(new TorusKnotGeometry(0.6, 0.22, 200, 32), cellsMaterial()));`,
    credit: "tslkit (MIT). Made in the tslkit shader editor; open it there from the Examples menu.",
  },
];

export function getItem(name: string): Item | undefined {
  return ITEMS.find((i) => i.name === name);
}
