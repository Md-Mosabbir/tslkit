/**
 * How the site shows each registry item: what to build, and how to animate it.
 * Browser-only (bots and the Clinker draw their marks on a canvas).
 */
import { Group, Mesh, MeshStandardNodeMaterial, type BufferGeometry, type Object3D } from "three/webgpu";

import { kitMaterial, tintTags, MEADOW, type KitMaterialOptions } from "@registry/lib/kit-material";
import { Builder, at } from "@registry/lib/builder";
import { linear } from "@registry/lib/color";
import { Merger } from "@registry/lib/merger";
import { BoxGeometry, ConeGeometry, CylinderGeometry, Matrix4 } from "three/webgpu";

import { basaltGeometry } from "@registry/props/basalt";
import { rockGeometry } from "@registry/props/rock";
import { fenceGeometry } from "@registry/props/fence";
import { logGeometry } from "@registry/props/log";
import { stumpGeometry } from "@registry/props/stump";
import { hayGeometry } from "@registry/props/hay";
import { campGeometry } from "@registry/props/camp";
import { lampGeometry } from "@registry/props/lamp";
import { stonesGeometry } from "@registry/props/stones";
import { windmillGeometry, WINDMILL_HUB } from "@registry/props/windmill";
import { mushroomGeometry } from "@registry/props/mushroom";
import { flowerPatchGeometry, FLOWER_PALETTES } from "@registry/props/flower-patch";
import { flowerMixGeometry } from "@registry/props/flower-mix";
import { glowFlowerGeometry } from "@registry/props/glow-flower";
import { benchGeometry } from "@registry/props/bench";
import { bricksGeometry } from "@registry/props/bricks";
import { cratesGeometry } from "@registry/props/crates";
import { bowlingGeometry } from "@registry/props/bowling";
import { conesGeometry } from "@registry/props/cones";
import { outhouseGeometry } from "@registry/props/outhouse";
import { lanternsGeometry } from "@registry/props/lanterns";
import { standGeometry } from "@registry/props/stand";
import { turbineGeometry, TURBINE_HUB } from "@registry/props/turbine";
import { lighthouseGeometry } from "@registry/props/lighthouse";
import { rampGeometry } from "@registry/props/ramp";
import { gantryGeometry } from "@registry/props/gantry";

import { animateBot, makeBot, type BotKind, type Mood } from "@registry/characters/bots";
import { Clinker, type ClinkerState } from "@registry/characters/clinker";
import { makeItem, ITEM_KINDS, type ItemKind } from "@registry/items/items";
import { makeGem } from "@registry/items/gems";
import {
  makeChimeFrame,
  makeDock,
  makeGarden,
  makeIslandLighthouse,
  makePondEdge,
  makeRuins,
  makeSignpost,
} from "@registry/landmarks/island";
import { makeJeep } from "@registry/vehicles/jeep";
import { folioMaterial, folioLight, sharedWind } from "@registry/lib/folio";
import { paintText } from "@registry/lib/paint";
import { makeBush, makeFlowers, makeTree, type TreeKind } from "@registry/nature/trees";
import { GRASS_COLOR, makeGrass } from "@registry/nature/grass";
import { GrassMask } from "@registry/nature/grass-mask";
import { makePond } from "@registry/nature/water";
import { Lightning } from "@registry/fx/lightning";
import { Rain } from "@registry/fx/rain";
import { makeFireflies } from "@registry/fx/fireflies";
import { BoostTrail } from "@registry/fx/boost-trail";
import { makeRoad } from "@registry/props/road";
import { makeBillboard } from "@registry/props/billboard";
import { makeBanner } from "@registry/props/banner";
import { makeMeadow } from "@registry/scenes/meadow";
import { blueprintGeometry, block, post } from "@registry/lib/blueprint";
import { softMaterial, type SoftMaterialOptions } from "@registry/lib/soft-material";
import { Tornado } from "@registry/fx/tornado";
import { Explosions } from "@registry/fx/explosion";
import { Leaves, LEAVES } from "@registry/fx/leaves";
import { WindLines } from "@registry/fx/wind-lines";
import { makeContactShadow } from "@registry/fx/contact-shadow";
import { growthGeometry, GROWTH_KINDS, type GrowthKind } from "@registry/nature/growths";
import { farmGeometry, FARM_KINDS, type FarmKind } from "@registry/props/farm";
import { baleGeometry, baleStackGeometry } from "@registry/props/round-bale";
import { windPumpGeometry, WIND_PUMP_HUB } from "@registry/props/wind-pump";
import { explosiveGeometry, EXPLOSIVE_KINDS, type ExplosiveKind } from "@registry/props/explosives";
import { bowlingBallGeometry, footballGeometry, pinGeometry } from "@registry/props/balls";
import { makeBalloon } from "@registry/props/balloon";
import { makePowerLine } from "@registry/props/power-line";
import { wonderGeometry, WONDER_KINDS, type WonderKind } from "@registry/landmarks/wonders";
import { groundGeometry, GROUND_KINDS, type GroundKind } from "@registry/landmarks/grounds";
import { Box3, CircleGeometry, PlaneGeometry, TorusKnotGeometry } from "three/webgpu";
import { color, float } from "three/tsl";

export interface Preview {
  object: Object3D;
  update?: (t: number, dt: number) => void;
  /** What the camera shows, when that is not all of the object: a width, height and depth on the ground, and where from. */
  view?: { size: readonly [number, number, number]; from: readonly [number, number, number] };
}

export interface PreviewDef {
  /** Named versions the viewer can switch between. The first is the default. */
  variants?: readonly string[];
  make(variant: string): Preview;
}

function kit(geo: BufferGeometry, opts?: KitMaterialOptions): Preview {
  const m = new Mesh(geo, kitMaterial(opts));
  m.castShadow = m.receiveShadow = true;
  return { object: m };
}

function soft(geo: BufferGeometry, opts?: SoftMaterialOptions): Preview {
  const m = new Mesh(geo, softMaterial(opts));
  m.castShadow = m.receiveShadow = true;
  return { object: m };
}

/** Adds an invisible box so the camera frames effects whose meshes have no useful bounds. */
function bounds(g: Group, w: number, h: number, d = w): Group {
  const box = new Mesh(new BoxGeometry(w, h, d));
  box.position.y = h / 2;
  box.visible = false;
  g.add(box);
  return g;
}

const windy = (object: Object3D): Preview => ({ object, update: (_t, dt) => sharedWind.update(dt) });

const SEEDS = ["1", "2", "3", "4", "5"] as const;

export const PREVIEWS: Record<string, PreviewDef> = {
  builder: {
    make: () => {
      const b = new Builder();
      const red = linear(0xd8352a);
      const band = linear(0xffc32e);
      for (let i = 0; i < 3; i++)
        b.add(new BoxGeometry(0.8, 0.8, 0.8), at(i * 0.9 - 0.9, 0.4, 0, 0, i * 0.3), red, { top: band });
      b.add(new ConeGeometry(0.3, 0.6, 8), at(0, 1.1, 0), band, { glow: 1 });
      return kit(b.build());
    },
  },
  "kit-material": {
    make: () => kit(windmillGeometry(), { hub: WINDMILL_HUB, spinRate: 0.8 }),
  },
  merger: {
    make: () => {
      const m = new Merger();
      const mx = new Matrix4();
      for (let i = 0; i < 9; i++) {
        mx.makeTranslation((i % 3) - 1, 0.4 + Math.floor(i / 3) * 0.05, Math.floor(i / 3) - 1);
        m.add(new CylinderGeometry(0.35, 0.4, 0.8, 7), mx, [0xc9bfae, 0xa99f90, 0xb4aca2][i % 3]!, 0.2);
      }
      const mesh = new Mesh(
        m.build(),
        new MeshStandardNodeMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 }),
      );
      return { object: mesh };
    },
  },

  basalt: { variants: ["11", "29", "47"], make: (v) => kit(basaltGeometry(Number(v))) },
  rock: {
    variants: SEEDS,
    make: (v) => {
      const m = new Mesh(
        rockGeometry(Number(v)),
        new MeshStandardNodeMaterial({ color: 0xb4aca2, roughness: 0.9, flatShading: true }),
      );
      m.castShadow = m.receiveShadow = true;
      return { object: m };
    },
  },
  fence: {
    make: () => {
      const g = new Group();
      for (let i = 0; i < 4; i++) {
        const m = kit(fenceGeometry()).object;
        m.position.z = (i - 1.5) * 2.5;
        g.add(m);
      }
      return { object: g };
    },
  },
  log: { make: () => kit(logGeometry()) },
  stump: { make: () => kit(stumpGeometry()) },
  hay: { make: () => kit(hayGeometry()) },
  camp: { make: () => kit(campGeometry()) },
  lamp: { make: () => kit(lampGeometry()) },
  stones: { make: () => kit(stonesGeometry()) },
  windmill: { make: () => kit(windmillGeometry(), { hub: WINDMILL_HUB, spinRate: 0.8 }) },
  mushroom: { variants: SEEDS, make: (v) => kit(mushroomGeometry(Number(v))) },
  "flower-patch": {
    variants: ["pink", "gold", "lilac"],
    make: (v) => kit(flowerPatchGeometry(7, FLOWER_PALETTES[v as keyof typeof FLOWER_PALETTES])),
  },
  "flower-mix": { variants: SEEDS, make: (v) => kit(tintTags(flowerMixGeometry(Number(v)), MEADOW, Number(v))) },
  "glow-flower": {
    variants: SEEDS,
    make: (v) => kit(tintTags(glowFlowerGeometry(Number(v)), MEADOW, Number(v)), { glowGain: 2.4 }),
  },
  bench: { make: () => kit(benchGeometry()) },
  bricks: { make: () => kit(bricksGeometry()) },
  crates: { make: () => kit(cratesGeometry()) },
  bowling: { make: () => kit(bowlingGeometry()) },
  cones: { make: () => kit(conesGeometry()) },
  outhouse: { make: () => kit(outhouseGeometry()) },
  lanterns: { make: () => kit(lanternsGeometry()) },
  stand: { make: () => kit(standGeometry()) },
  turbine: { make: () => kit(turbineGeometry(), { hub: TURBINE_HUB, spinRate: 0.6 }) },
  lighthouse: { make: () => kit(lighthouseGeometry()) },
  ramp: { make: () => kit(rampGeometry(6, 1.4, 2.2)) },
  gantry: { make: () => kit(gantryGeometry()) },

  bots: {
    variants: ["pip", "lumen", "moss", "tock", "kettle"],
    make: (v) => {
      const bot = makeBot(v as BotKind);
      const moods: Mood[] = ["happy", "curious", "excited", "worried"];
      return {
        object: bot.root,
        update: (t) => {
          bot.mood = moods[Math.floor(t / 2.5) % moods.length]!;
          animateBot(bot, t, 0, Math.floor(t / 2.5) % 2 === 1);
        },
      };
    },
  },
  clinker: {
    variants: ["cross", "wind up", "calm"],
    make: (v) => {
      const c = new Clinker();
      return {
        object: c.root,
        update: (t, dt) => {
          if (v === "calm") c.state = "calm";
          else if (v === "wind up") {
            const k = t % 2;
            c.state = (k < 0.7 ? "wind" : k < 1.05 ? "recoil" : "move") as ClinkerState;
            c.stateT = k < 0.7 ? k : k < 1.05 ? k - 0.7 : 0;
          } else {
            c.state = "move";
            c.walk += dt * 3.2;
          }
          c.pose(t, v === "cross" ? 1 : 0);
        },
      };
    },
  },

  "quest-items": {
    variants: ITEM_KINDS,
    make: (v) => {
      const g = makeItem(v as ItemKind);
      g.scale.setScalar(2.5);
      return { object: g, update: (t) => (g.rotation.y = t * 0.6) };
    },
  },
  gem: {
    variants: ["sea", "rose", "amber", "violet"],
    make: (v) => {
      const gem = makeGem(["sea", "rose", "amber", "violet"].indexOf(v));
      gem.root.scale.setScalar(1.6);
      return { object: gem.root, update: (t) => (gem.cluster.rotation.y = t * 0.4) };
    },
  },

  "island-landmarks": {
    variants: ["lighthouse", "dock", "garden", "pond", "chimes", "ruins", "signpost"],
    make: (v) => {
      switch (v) {
        case "dock":
          return { object: makeDock() };
        case "garden": {
          const g = makeGarden();
          g.flowers.visible = true;
          for (const s of g.sprouts) s.rotation.z = 0;
          return { object: g.group };
        }
        case "pond":
          return { object: makePondEdge() };
        case "chimes":
          return { object: makeChimeFrame().group };
        case "ruins":
          return { object: makeRuins().group };
        case "signpost":
          return { object: makeSignpost() };
        default: {
          const lh = makeIslandLighthouse();
          lh.beam.visible = true;
          lh.lamp.material.emissive.setHex(0xffd27a);
          lh.lamp.material.emissiveIntensity = 2;
          return { object: lh.group, update: (t) => (lh.beam.rotation.y = t * 0.6) };
        }
      }
    },
  },

  jeep: {
    make: () => {
      const j = makeJeep();
      return { object: j.root, update: (t) => j.roll(t * 3) };
    },
  },
  folio: {
    make: () => {
      const mesh = new Mesh(new TorusKnotGeometry(0.8, 0.28, 160, 24), folioMaterial({ colorNode: color("#d8cf3b") }));
      mesh.position.y = 1.2;
      return {
        object: mesh,
        update: (t) => folioLight.direction.value.set(Math.cos(t * 0.5), 0.8, Math.sin(t * 0.5)).normalize(),
      };
    },
  },
  paint: {
    make: () => {
      const map = paintText(["HELLO", "world"], { background: "#ffc32e", border: "#222222" });
      const sign = new Mesh(new PlaneGeometry(4, 2), new MeshStandardNodeMaterial({ map }));
      sign.position.y = 1.5;
      return { object: sign };
    },
  },
  trees: {
    variants: ["oak", "birch", "cherry", "bush", "flowers"],
    make: (v) => {
      if (v === "bush") return windy(makeBush(3, 2.2));
      if (v === "flowers") return windy(makeFlowers(50, 1.6));
      return windy(makeTree(v as TreeKind));
    },
  },
  grass: {
    variants: ["field", "jeep"],
    make: (v) => {
      if (v !== "jeep") return windy(makeGrass({ size: 8 }));
      const jeep = makeJeep();
      const mask = new GrassMask(1).add(jeep.root);
      // The floor in the colour of the blades' feet.
      const soil = new Mesh(
        new CircleGeometry(6.4, 48).rotateX(-Math.PI / 2),
        folioMaterial({
          colorNode: color(GRASS_COLOR),
          shadowNode: float(1),
          lightBounce: false,
        }),
      );
      const object = new Group().add(makeGrass({ size: 14, mask }), soil, jeep.root);
      return {
        object,
        view: { size: [7, 2, 7], from: [0.75, 0.45, 1] },
        update: (t, dt) => {
          sharedWind.update(dt);
          const a = t * 0.5;
          jeep.root.position.set(Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6);
          jeep.root.rotation.y = -a - Math.PI / 2;
          jeep.roll(a * 6.5);
          mask.update();
        },
      };
    },
  },
  water: { make: () => ({ object: makePond({ radius: 4 }).mesh }) },
  lightning: {
    make: () => {
      const storm = new Lightning({ odds: 0.45, radius: 4 });
      storm.strike(0, 0, 0);
      return { object: bounds(new Group().add(storm.group), 10, 16), update: (_t, dt) => storm.update(dt) };
    },
  },
  rain: {
    variants: ["rain", "storm", "snow"],
    make: (v) => {
      const rain = new Rain({ size: 14, count: 3000 });
      rain.elevation.value = 8;
      if (v === "storm") rain.set(1, 0, 1);
      else if (v === "snow") rain.set(0, 1, 0.2);
      else rain.set(0.7, 0, 0.3);
      return { object: bounds(new Group().add(rain.mesh), 14, 8), update: (_t, dt) => rain.update(dt) };
    },
  },
  fireflies: {
    make: () => {
      const ff = makeFireflies({ count: 60, span: 6, size: 0.05 });
      return { object: bounds(new Group().add(ff.mesh), 6, 2.4) };
    },
  },
  blueprint: {
    make: () =>
      soft(
        blueprintGeometry([
          post(0, 0, 4, 1.4, 1.1, 0xb3a898, 14, 0, { skin: "stone" }),
          post(0, 0, 1.8, 1.7, 0.05, 0xd8352a, 14, 4, { skin: "tiles" }),
          block(0, 0.9, 1.25, 0.9, 1.8, 0.4, 0x9a6b45, { skin: "planks" }),
        ]),
      ),
  },
  tornado: {
    variants: ["red", "teal", "gold", "no cloud"],
    make: (v) => {
      const color = { teal: 0x35ffc4, gold: 0xffc22e }[v] ?? 0xff544d;
      const tornado = new Tornado({ size: 0.12, color, cloud: v !== "no cloud" });
      tornado.strength = 1;
      return {
        object: new Group().add(tornado.group),
        view: { size: [9, 9, 9], from: [0.75, 0.03, 1] },
        update: (t, dt) => {
          tornado.group.position.set(Math.sin(t * 0.3) * 1.2, 0, Math.cos(t * 0.23) * 1.2);
          tornado.update(dt);
        },
      };
    },
  },
  explosion: {
    variants: ["blast", "fireworks"],
    make: (v) => {
      const boom = new Explosions();
      const sets = [
        [0xff5d8f, 0xffd166, 0xffffff],
        [0x6ee7b7, 0x7fd4ff, 0xffffff],
        [0xc792ea, 0xffb04a, 0xffffff],
      ];
      let next = 0;
      let n = 0;
      return {
        object: new Group().add(boom.group),
        view: { size: [9, 8, 9], from: [0.75, 0.45, 1] },
        update: (t, dt) => {
          if (t >= next) {
            next = t + (v === "blast" ? 2.6 : 0.8);
            if (v === "blast") boom.blast(0, 1.2, 0, 5, 0);
            else boom.firework(Math.sin(n * 2.4) * 3, 5 + (n % 2), Math.cos(n * 2.4) * 3, sets[n % 3]);
            n++;
          }
          boom.update(dt);
        },
      };
    },
  },
  leaves: {
    variants: ["autumn", "petals", "glow", "straw", "ash"],
    make: (v) => {
      const leaves = new Leaves({ count: 600, span: 12, colours: LEAVES[v as keyof typeof LEAVES] });
      let next = 1.5;
      return {
        object: new Group().add(leaves.mesh),
        view: { size: [8, 2.5, 8], from: [0.75, 0.45, 1] },
        update: (t, dt) => {
          if (t > next) {
            next = t + 5;
            leaves.blow(0, 0, 4);
          }
          leaves.update(dt, { x: 1, z: 0, strength: 0.8 });
        },
      };
    },
  },
  "wind-lines": {
    make: () => {
      const wind = new WindLines({ around: 4 });
      return {
        object: new Group().add(wind.mesh),
        view: { size: [12, 5, 12], from: [0.75, 0.45, 1] },
        update: (_t, dt) => wind.update(dt, 0.8),
      };
    },
  },
  "contact-shadow": {
    make: () => {
      const jeep = makeJeep();
      const shadow = makeContactShadow({
        width: 1.8,
        length: 2.4,
        wheels: [
          [-0.84, 0.84],
          [0.84, 0.84],
          [-0.84, -0.84],
          [0.84, -0.84],
        ],
      });
      // This jeep's nose is along +x.
      shadow.mesh.rotation.y = Math.PI / 2;
      shadow.mesh.position.y = new Box3().setFromObject(jeep.root).min.y + 0.02;
      return { object: new Group().add(jeep.root, shadow.mesh) };
    },
  },
  growths: { variants: GROWTH_KINDS, make: (v) => soft(growthGeometry(v as GrowthKind)) },
  farm: { variants: FARM_KINDS, make: (v) => soft(farmGeometry(v as FarmKind)) },
  "round-bale": {
    variants: ["stack", "one"],
    make: (v) => soft(v === "one" ? baleGeometry() : baleStackGeometry()),
  },
  "wind-pump": { make: () => soft(windPumpGeometry(), { hub: WIND_PUMP_HUB, spinRate: 1.2 }) },
  explosives: { variants: EXPLOSIVE_KINDS, make: (v) => soft(explosiveGeometry(v as ExplosiveKind)) },
  balls: {
    variants: ["football", "bowling ball", "pin"],
    make: (v) => {
      if (v === "pin") return soft(pinGeometry(2), { skins: false });
      const ball = soft(v === "football" ? footballGeometry() : bowlingBallGeometry(), { skins: false }).object;
      ball.position.y = 1;
      return { object: new Group().add(ball) };
    },
  },
  balloon: {
    make: () => {
      const b = makeBalloon("HELLO");
      b.group.position.y = 11;
      return { object: new Group().add(b.group), update: b.update };
    },
  },
  "power-line": {
    make: () => ({
      object: makePowerLine([
        [-24, 0, 0],
        [0, 0, 4],
        [24, 0, 0],
      ]),
    }),
  },
  wonders: { variants: WONDER_KINDS, make: (v) => soft(wonderGeometry(v as WonderKind)) },
  grounds: { variants: GROUND_KINDS, make: (v) => soft(groundGeometry(v as GroundKind)) },
  "boost-trail": {
    make: () => {
      const trails = [new BoostTrail(), new BoostTrail()];
      const g = bounds(new Group().add(...trails.map((t) => t.mesh)), 7, 2.5);
      return {
        object: g,
        update: (t, dt) => {
          trails.forEach((tr, i) => {
            const a = t * 1.4 + i * 0.25;
            tr.position.set(Math.cos(a) * 3, 1 + Math.sin(t * 3 + i) * 0.3, Math.sin(a) * 3);
            tr.update(dt);
          });
        },
      };
    },
  },
  road: {
    make: () => ({
      object: makeRoad([
        [-16, 0, 0],
        [-5, 0, 4],
        [5, 0, -4],
        [16, 0, 0],
      ]),
    }),
  },
  billboard: { make: () => ({ object: makeBillboard(["tslkit", "copy · paste · 3D"]).group }) },
  banner: {
    variants: ["red", "blue", "gold"],
    make: (v) => {
      const bg = v === "blue" ? "#3b4cc0" : v === "gold" ? "#ffc32e" : "#d8352a";
      return {
        object: makeBanner(v === "gold" ? "FINISH" : "START", {
          background: bg,
          ink: v === "gold" ? "#222222" : "#fbf7ef",
        }).group,
      };
    },
  },
  meadow: {
    make: () => {
      const m = makeMeadow();
      return { object: m.group, update: (_t, dt) => m.update(dt) };
    },
  },
};
