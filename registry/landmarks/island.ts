/**
 * Beacon Island's hand-placed places, each on its own on flat ground at the
 * origin: the lighthouse, the dock with its rowboat, Moss's garden, the pond
 * stepping stones, Tock's chime frame and bench, the ruins with the gate arch,
 * and the signpost. Static parts are merged into one vertex-coloured mesh per
 * landmark; parts the game animates (lamp, beam, sprouts, flowers, chimes,
 * veil) are returned separately.
 *
 * Ported from frameslice island/landmarks.ts (the island placed these on its
 * terrain with height(); here the ground is y = 0).
 */
import {
  AdditiveBlending,
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Euler,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type ColorRepresentation,
} from "three/webgpu";
import { Merger } from "../lib/merger";

const BOX = new BoxGeometry(1, 1, 1);
const CYL = new CylinderGeometry(1, 1, 1, 10);
const CYL6 = new CylinderGeometry(1, 1, 1, 6);
const CONE = new ConeGeometry(1, 1, 10);
const ROCK = new DodecahedronGeometry(1, 0);
const BLOB = new IcosahedronGeometry(1, 0);

const WOOD = 0x9b6b45;
const WOOD_DARK = 0x7a5235;
const STONE = 0xc9bfae;
const STONE_DARK = 0xa99f90;
const WHITE = 0xf4efe6;
const RED = 0xd9573b;

const m = new Matrix4();
const q = new Quaternion();
const e = new Euler();
const v = new Vector3();
const sc = new Vector3();

function at(x: number, y: number, z: number, sx: number, sy: number, sz: number, ry = 0, rx = 0, rz = 0): Matrix4 {
  return m.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), sc.set(sx, sy, sz));
}

const MERGED = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 });

/** Starts a landmark: a group and a merger; `finish()` adds the merged mesh. */
function start(name: string) {
  const group = new Group();
  group.name = name;
  const g = new Merger();
  const put = (geo: BufferGeometry, mx: Matrix4, c: ColorRepresentation, shade = 0.15) => g.add(geo, mx, c, shade);
  const finish = () => {
    const mesh = new Mesh(g.build(), MERGED);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = name;
    group.add(mesh);
    return group;
  };
  return { group, put, finish };
}

// ---- Lighthouse ------------------------------------------------------------

export interface IslandLighthouse {
  group: Group;
  /** The lamp: dim until lit. Set its emissive to light it. */
  lamp: Mesh<SphereGeometry, MeshStandardMaterial>;
  /** The turning beam, hidden by default. */
  beam: Group;
}

export function makeIslandLighthouse(): IslandLighthouse {
  const { group, put, finish } = start("lighthouse");
  put(CYL, at(0, 0.4, 0, 2.4, 0.8, 2.4), STONE_DARK);
  put(new CylinderGeometry(1.25, 1.75, 7, 12), at(0, 4.3, 0, 1, 1, 1), WHITE, 0.08);
  put(new CylinderGeometry(1.62, 1.68, 0.8, 12), at(0, 2.3, 0, 1, 1, 1), RED, 0.05);
  put(new CylinderGeometry(1.4, 1.46, 0.8, 12), at(0, 5.6, 0, 1, 1, 1), RED, 0.05);
  put(CYL, at(0, 7.95, 0, 1.9, 0.25, 1.9), 0x5b5550);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    put(BOX, at(Math.cos(a) * 1.78, 8.35, Math.sin(a) * 1.78, 0.07, 0.6, 0.07), 0x3f3a36, 0);
  }
  put(new TorusGeometry(1.78, 0.05, 4, 24), at(0, 8.62, 0, 1, 1, 1, 0, Math.PI / 2), 0x3f3a36, 0);
  put(new CylinderGeometry(1.0, 1.0, 0.25, 12), at(0, 8.2, 0, 1, 1, 1), 0x3f3a36);
  put(new CylinderGeometry(1.05, 1.05, 0.2, 12), at(0, 9.55, 0, 1, 1, 1), 0x3f3a36);
  put(CONE, at(0, 10.2, 0, 1.25, 1.1, 1.25), RED, 0.1);
  put(new SphereGeometry(0.16, 8, 6), at(0, 10.85, 0, 1, 1, 1), 0x3f3a36);
  put(BOX, at(-1.62, 1.55, 0, 0.3, 1.7, 0.95), 0x6b4a33, 0); // door
  for (const [dy, dz] of [
    [4.2, 0.0],
    [6.2, 0.45],
  ] as const)
    put(BOX, at(-1.5, dy, dz, 0.2, 0.55, 0.42), 0x6f8fa8, 0);

  const glass = new Mesh(
    new CylinderGeometry(0.95, 0.95, 1.15, 12, 1, true),
    new MeshStandardMaterial({ color: 0xcfe8f2, transparent: true, opacity: 0.35, roughness: 0.1, side: DoubleSide }),
  );
  glass.position.set(0, 8.88, 0);
  const lamp = new Mesh(
    new SphereGeometry(0.42, 14, 10),
    new MeshStandardMaterial({ color: 0x8a8378, emissive: 0x000000, roughness: 0.3 }),
  );
  lamp.position.set(0, 8.85, 0);
  const beam = new Group();
  beam.position.copy(lamp.position);
  const beamMat = new MeshBasicMaterial({
    color: 0xfff1b8,
    transparent: true,
    opacity: 0.2,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
  });
  for (const dir of [1, -1]) {
    const cone = new Mesh(new ConeGeometry(3, 26, 16, 1, true), beamMat);
    cone.rotation.z = (dir * Math.PI) / 2;
    cone.position.x = dir * 13;
    beam.add(cone);
  }
  beam.visible = false;
  group.add(glass, lamp, beam);
  return { group: finish(), lamp, beam };
}

// ---- Dock ------------------------------------------------------------------

/** A plank pier on posts running along +z, a rowboat tied at the end, crates and a barrel. */
export function makeDock(): Group {
  const { put, finish } = start("dock");
  const deckY = 0.95;
  for (let z = -3; z < 11; z += 0.62)
    put(
      BOX,
      at(0, deckY, z, 2.6, 0.14, 0.56, 0, 0, Math.sin(z * 7) * 0.02),
      (z + 3) % 1.24 < 0.62 ? WOOD : WOOD_DARK,
      0,
    );
  for (let z = -1; z <= 11; z += 3)
    for (const sx of [-1.35, 1.35]) put(CYL6, at(sx, deckY - 1.4, z, 0.16, 3, 0.16), WOOD_DARK, 0.2);
  put(
    new SphereGeometry(1, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    at(2.6, 0.35, 9, 0.8, 0.5, 1.8),
    0x5f8fb0,
    0.1,
  );
  put(BOX, at(2.6, 0.3, 9, 1.2, 0.08, 0.35), WOOD, 0);
  put(BOX, at(2.2, 0.35, -5, 0.7, 0.7, 0.7, 0.3), 0xb98a5a, 0.1);
  put(BOX, at(2.3, 0.95, -4.9, 0.5, 0.5, 0.5, 0.8), 0xc89a68, 0.1);
  put(CYL, at(-2, 0.45, -3.9, 0.38, 0.9, 0.38), 0x8e6040, 0.1);
  return finish();
}

// ---- Garden ----------------------------------------------------------------

export interface Garden {
  group: Group;
  /** Drooping sprouts; straighten them (rotation.z = 0) once watered. */
  sprouts: Mesh[];
  /** Flower heads, hidden until the beds are watered. */
  flowers: Group;
}

/** Moss's garden: a ring fence with a gate on +x, three beds of sprouts and a shed. */
export function makeGarden(): Garden {
  const { group, put, finish } = start("garden");
  const R = 6.5;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.35) continue;
    put(BOX, at(Math.cos(a) * R, 0.45, Math.sin(a) * R, 0.16, 0.9, 0.16, -a), 0xd9c3a0, 0.2);
    const a2 = ((i + 1) / 26) * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a2), Math.cos(a2))) < 0.35) continue;
    const mx = Math.cos((a + a2) / 2) * R;
    const mz = Math.sin((a + a2) / 2) * R;
    const len = 2 * R * Math.sin(Math.PI / 26);
    put(BOX, at(mx, 0.55, mz, len, 0.09, 0.06, -(a + a2) / 2 + Math.PI / 2), 0xe6d3b0, 0);
    put(BOX, at(mx, 0.25, mz, len, 0.09, 0.06, -(a + a2) / 2 + Math.PI / 2), 0xe6d3b0, 0);
  }
  const sprouts: Mesh[] = [];
  const flowers = new Group();
  const sproutMat = new MeshStandardMaterial({ color: 0xb59b5a, flatShading: true, roughness: 0.9 });
  const petal = [0xf6c84c, 0xf08a7a, 0xffffff, 0xc59ee6];
  for (let b = 0; b < 3; b++) {
    const bz = -3 + b * 3;
    put(BOX, at(-0.5, 0.12, bz, 6.5, 0.3, 1.5), 0x7d5a3c, 0);
    for (let k = 0; k < 7; k++) {
      const sx = -3.2 + k * 0.9 + (b % 2) * 0.3;
      const s = new Mesh(CONE, sproutMat);
      s.scale.set(0.18, 0.45, 0.18);
      s.position.set(sx, 0.5, bz);
      s.rotation.z = 0.5;
      s.castShadow = true;
      sprouts.push(s);
      group.add(s);
      const f = new Mesh(BLOB, new MeshStandardMaterial({ color: petal[(k + b) % petal.length]!, flatShading: true }));
      f.scale.setScalar(0.17);
      f.position.set(sx, 0.85, bz);
      flowers.add(f);
    }
  }
  flowers.visible = false;
  group.add(flowers);
  put(BOX, at(-4.6, 1, 4.6, 2, 2, 1.8, 0.6), 0xd9a35f, 0.15);
  put(new ConeGeometry(1.75, 1.1, 4), at(-4.6, 2.5, 4.6, 1, 1, 1, 0.6 + Math.PI / 4), RED, 0.1);
  return { group: finish(), sprouts, flowers };
}

// ---- Pond edge -------------------------------------------------------------

/** Stepping stones across a pond and a ring of reeds with cattails (no water). */
export function makePondEdge(): Group {
  const { put, finish } = start("pond");
  for (let i = 0; i < 5; i++) {
    const x = 7 - i * 2.2 - 2.6;
    const z = -1 + Math.sin(i * 1.4) * 1.2;
    put(new CylinderGeometry(0.55, 0.65, 0.5, 7), at(x, 0.1, z, 1, 1, 1, i), STONE, 0.2);
  }
  for (let i = 0; i < 14; i++) {
    const a = i * 0.9 + 0.3;
    const x = Math.cos(a) * 6.3;
    const z = Math.sin(a) * 5.6;
    put(CONE, at(x, 0.5, z, 0.07, 1.1, 0.07, 0, Math.sin(i) * 0.15), 0x7fa850, 0);
    put(CYL6, at(x + 0.06, 1.0, z, 0.08, 0.32, 0.08), 0x8b5e3c, 0);
  }
  return finish();
}

// ---- Tock's hill -----------------------------------------------------------

export interface ChimeFrame {
  group: Group;
  /** Three sea-glass chime bars, hidden until the glass is back. */
  chimes: Group;
}

/** Tock's chime frame (two posts and a beam, three glass bars) and a bench facing the sea. */
export function makeChimeFrame(): ChimeFrame {
  const { group, put, finish } = start("chimes");
  put(BOX, at(2.2, 1.1, -0.9, 0.16, 2.2, 0.16), WOOD, 0.2);
  put(BOX, at(2.2, 1.1, 0.9, 0.16, 2.2, 0.16), WOOD, 0.2);
  put(BOX, at(2.2, 2.2, 0, 0.22, 0.18, 2.1), WOOD_DARK, 0.1);
  const chimes = new Group();
  const glassCol = [0x7fd6c8, 0x8fb8f0, 0xb6e39a];
  for (let i = 0; i < 3; i++) {
    const len = 1.1 - i * 0.2;
    const bar = new Mesh(
      new CylinderGeometry(0.09, 0.09, len, 6),
      new MeshStandardMaterial({
        color: glassCol[i]!,
        roughness: 0.2,
        emissive: glassCol[i]!,
        emissiveIntensity: 0.25,
      }),
    );
    bar.position.set(2.2, 2.1 - len / 2 - 0.05, -0.55 + i * 0.55);
    bar.castShadow = true;
    chimes.add(bar);
  }
  group.add(chimes);
  put(BOX, at(-2.2, 0.45, 1, 1.8, 0.1, 0.5, 0.5), WOOD, 0);
  for (const s of [-0.7, 0.7])
    put(BOX, at(-2.2 + Math.cos(0.5) * s, 0.22, 1 - Math.sin(0.5) * s, 0.1, 0.45, 0.45, 0.5), WOOD_DARK, 0);
  return { group: finish(), chimes };
}

// ---- Ruins -----------------------------------------------------------------

export interface Ruins {
  group: Group;
  /** The shimmering veil in the arch (the way to the Tanglewood). */
  veil: Mesh<PlaneGeometry, MeshStandardMaterial>;
}

/** Broken columns in a ring, loose floor slabs, an arch with a glowing veil and the core's pedestal. */
export function makeRuins(): Ruins {
  const { group, put, finish } = start("ruins");
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4;
    const r = 1.2 + (i % 5) * 0.8;
    put(BOX, at(Math.cos(a) * r, 0.02, Math.sin(a) * r, 1.1, 0.12, 0.9, a), i % 3 ? STONE : STONE_DARK, 0);
  }
  const heights = [2.8, 1.2, 3.4, 0.7, 2.2, 1.7, 3.0, 0.9];
  for (let i = 0; i < 8; i++) {
    if (i === 1) continue;
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const x = Math.cos(a) * 4.6;
    const z = Math.sin(a) * 4.6;
    const hgt = heights[i]!;
    put(CYL6, at(x, hgt / 2, z, 0.42, hgt, 0.42, i), STONE, 0.25);
    put(BOX, at(x, hgt + 0.1, z, 1.0, 0.2, 1.0, i), STONE_DARK, 0);
    if (hgt < 1.5) put(ROCK, at(x + 0.9, 0.15, z - 0.4, 0.4, 0.3, 0.35, i), STONE_DARK, 0.2);
  }
  const a1 = (1 / 8) * Math.PI * 2 + 0.2;
  const ax = Math.cos(a1) * 5.6;
  const az = Math.sin(a1) * 5.6;
  const across = { x: -Math.sin(a1), z: Math.cos(a1) };
  for (const s of [-1.1, 1.1])
    put(BOX, at(ax + across.x * s, 1.4, az + across.z * s, 0.55, 2.8, 0.55, -a1), STONE, 0.2);
  put(BOX, at(ax, 3.0, az, 0.6, 0.45, 3.0, -a1), STONE, 0.1);
  const veil = new Mesh(
    new PlaneGeometry(1.7, 2.75),
    new MeshStandardMaterial({
      color: 0x9fe3b0,
      emissive: 0x7fdc9a,
      emissiveIntensity: 1.1,
      transparent: true,
      opacity: 0.42,
      side: DoubleSide,
      depthWrite: false,
    }),
  );
  veil.position.set(ax, 1.38, az);
  veil.lookAt(ax + Math.cos(a1), 1.38, az + Math.sin(a1));
  group.add(veil);
  // the spark core's pedestal in the middle
  put(BOX, at(0, 0.35, 0, 1.3, 0.7, 1.3), STONE, 0.2);
  put(BOX, at(0, 0.85, 0, 0.9, 0.3, 0.9, 0.785), STONE_DARK, 0.1);
  return { group: finish(), veil };
}

// ---- Signpost --------------------------------------------------------------

/** The signpost at the start: a post with three coloured boards pointing different ways. */
export function makeSignpost(): Group {
  const { put, finish } = start("signpost");
  put(CYL6, at(0, 1.2, 0, 0.09, 2.4, 0.09), WOOD_DARK, 0.2);
  const boards: [number, number, number][] = [
    [0.4, 2.0, 0xf2d16b],
    [2.3, 1.65, 0x8ecae6],
    [-1.6, 1.3, 0x9bd17c],
  ];
  for (const [ang, y, c] of boards)
    put(BOX, at(Math.cos(-ang) * 0.45, y, Math.sin(-ang) * 0.45, 0.95, 0.26, 0.06, ang), c, 0);
  return finish();
}
