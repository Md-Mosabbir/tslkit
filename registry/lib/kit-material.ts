/**
 * The TSL material for kit geometry (anything built with lib/builder):
 * - colour from the baked `color` attribute,
 * - `glow` faces (lamps, embers, lanterns) lit by `glowLevel`,
 * - `spin` faces (windmill sails, turbine blades) turned about `hub` around local z,
 * - `tag` faces (flower heads) recoloured per head with `tintTags()`.
 */
import { Color, MeshStandardNodeMaterial, type BufferGeometry } from "three/webgpu";
import { attribute, cos, positionLocal, sin, time, uniform, vec3 } from "three/tsl";

/** How bright glowing faces are: 0 by day, 1 at night. Shared by every kit material. */
export const glowLevel = uniform(0.35);

export interface KitMaterialOptions {
  /** Point the `spin` parts turn about (e.g. WINDMILL_HUB, TURBINE_HUB). */
  hub?: readonly [number, number, number];
  /** Turns per second x 2π. Negative turns the other way. */
  spinRate?: number;
  /** How much brighter than lit a glowing face gets at glowLevel 1. */
  glowGain?: number;
  roughness?: number;
}

export function kitMaterial(opts: KitMaterialOptions = {}): MeshStandardNodeMaterial {
  const m = new MeshStandardNodeMaterial({ roughness: opts.roughness ?? 0.85, metalness: 0, flatShading: true });
  const color = attribute("color", "vec3");
  m.colorNode = color;
  m.emissiveNode = color.mul(attribute("glow", "float")).mul(glowLevel.mul(opts.glowGain ?? 1.8).add(0.15));
  if (opts.hub) {
    const hub = vec3(opts.hub[0], opts.hub[1], opts.hub[2]);
    const a = time.mul(opts.spinRate ?? 1).mul(attribute("spin", "float"));
    const p = positionLocal.sub(hub);
    const c = cos(a);
    const s = sin(a);
    m.positionNode = vec3(p.x.mul(c).sub(p.y.mul(s)), p.x.mul(s).add(p.y.mul(c)), p.z).add(hub);
  }
  m.name = "kitMaterial";
  return m;
}

/** Recolours every tagged part (flower head) with a colour picked from `palette` by tag and seed. */
export function tintTags(geo: BufferGeometry, palette: readonly number[], seed = 1): BufferGeometry {
  const tag = geo.getAttribute("tag");
  const col = geo.getAttribute("color");
  if (!tag || !col) return geo;
  const c = new Color();
  for (let i = 0; i < tag.count; i++) {
    const t = tag.getX(i);
    if (!t) continue;
    const h = Math.sin(t * 91.3 + seed * 47.1) * 43758.5453;
    c.setHex(palette[Math.floor((h - Math.floor(h)) * palette.length)]!);
    col.setXYZ(i, c.r, c.g, c.b);
  }
  col.needsUpdate = true;
  return geo;
}

/** A bright meadow palette for tintTags. */
export const MEADOW = [0xff8fb3, 0xffd23f, 0xff9f43, 0xb48cff, 0x6ec6ff, 0xffffff, 0xff6b6b] as const;
