/**
 * A gem cluster: a knot of faceted crystals growing out of a half-sunk rock.
 * Ported from frameslice island/gems.ts (the model only; the pick-up logic
 * stays in the game).
 */
import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  type BufferGeometry,
} from "three/webgpu";
import { rockGeometry } from "../props/rock";

/** Crystal colours per cluster, cycling: sea blue, rose, amber, violet. */
export const GEM_HUES = [
  { color: 0x7fe0ee, glow: 0x2fb6d0 },
  { color: 0xf3a0c4, glow: 0xd8508a },
  { color: 0xffd27a, glow: 0xe09a2a },
  { color: 0xc2a6f2, glow: 0x8a5ad8 },
] as const;

const ROCK = new MeshStandardMaterial({ color: 0x9c958a, roughness: 0.9, flatShading: true });
const ROCK_DARK = new MeshStandardMaterial({ color: 0x7b756c, roughness: 0.95, flatShading: true });

const part = (geo: BufferGeometry, m: MeshStandardMaterial) => {
  const x = new Mesh(geo, m);
  x.castShadow = true;
  x.receiveShadow = true;
  return x;
};

/** One crystal: a six-sided prism with a pointed tip, standing on its base. */
function crystal(r: number, h: number, m: MeshStandardMaterial): Group {
  const g = new Group();
  const body = part(new CylinderGeometry(r, r * 1.08, h, 6), m);
  body.position.y = h / 2;
  const tip = part(new ConeGeometry(r, r * 1.8, 6), m);
  tip.position.y = h + r * 0.9;
  g.add(body, tip);
  return g;
}

export interface GemCluster {
  root: Group;
  /** The crystals alone (they lift and spin when taken in the game). */
  cluster: Group;
  mat: MeshStandardMaterial;
}

/** Gem cluster number `n`; its hue cycles through GEM_HUES. */
export function makeGem(n = 0): GemCluster {
  const hue = GEM_HUES[n % GEM_HUES.length]!;
  const mat = new MeshStandardMaterial({
    color: hue.color,
    roughness: 0.18,
    metalness: 0.1,
    flatShading: true,
    emissive: new Color(hue.glow),
    emissiveIntensity: 0.55,
  });
  const root = new Group();
  const rock = part(rockGeometry(11 + n), ROCK);
  rock.scale.set(0.75, 0.55, 0.65);
  rock.position.y = 0.12;
  const pebble = part(rockGeometry(29 + n), ROCK_DARK);
  pebble.scale.setScalar(0.28);
  pebble.position.set(0.62, 0.05, 0.3);
  root.add(rock, pebble);
  const cluster = new Group();
  cluster.position.y = 0.3;
  cluster.add(crystal(0.17, 0.75, mat));
  const ring: [number, number, number, number][] = [
    [0.2, 0.0, 0.11, 0.45],
    [-0.18, 0.12, 0.1, 0.38],
    [0.02, -0.22, 0.09, 0.32],
    [-0.08, 0.24, 0.07, 0.24],
  ];
  for (const [dx, dz, r, h] of ring) {
    const c = crystal(r, h, mat);
    c.position.set(dx, -0.04, dz);
    c.rotation.set(dz * 2.2, 0, -dx * 2.2);
    cluster.add(c);
  }
  root.add(cluster);
  return { root, cluster, mat };
}
