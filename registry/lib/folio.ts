/**
 * Shared pieces of Bruno Simon's folio-2025 (MIT, see THIRD_PARTY_NOTICES.md)
 * that the nature and effects components build on:
 * - `alea`: the seeded random he uses everywhere (seedrandom's Alea),
 * - `perlinTexture`: his tiling perlin texture (Noises.js), baked on the CPU,
 * - `Wind`: his Wind.js, two perlin lookups that drift along the wind,
 * - `folioMaterial`: his MeshDefaultMaterial look: warm light, a purple
 *   "core shadow" from the normal, caught drop shadows, light bounced up from
 *   the ground.
 *
 * Ported from frameslice scene/foliage.ts. There the sun, fog and bounce
 * colours came from the day cycle; here they are uniforms you can set
 * (`folioLight`).
 */
import {
  Color,
  DataTexture,
  DataUtils,
  DoubleSide,
  FrontSide,
  HalfFloatType,
  LinearFilter,
  MeshLambertNodeMaterial,
  RedFormat,
  RepeatWrapping,
  Vector2,
  Vector3,
  type Node,
} from "three/webgpu";
import {
  Fn,
  If,
  float,
  frontFacing,
  luminance,
  max,
  mix,
  normalWorld,
  positionWorld,
  texture,
  uniform,
  vec2,
  vec3,
  vec4,
} from "three/tsl";

// ---------------------------------------------------------------- random

/** Johannes Baagøe's Alea PRNG, as in the seedrandom package Bruno uses. */
export function alea(seed: string): () => number {
  let n = 0xefc8249d;
  const mash = (data: string): number => {
    for (let i = 0; i < data.length; i++) {
      n += data.charCodeAt(i);
      let h = 0.02519603282416938 * n;
      n = h >>> 0;
      h -= n;
      h *= n;
      n = h >>> 0;
      h -= n;
      n += h * 0x100000000;
    }
    return (n >>> 0) * 2.3283064365386963e-10;
  };
  let s0 = mash(" ");
  let s1 = mash(" ");
  let s2 = mash(" ");
  let c = 1;
  s0 -= mash(seed);
  if (s0 < 0) s0 += 1;
  s1 -= mash(seed);
  if (s1 < 0) s1 += 1;
  s2 -= mash(seed);
  if (s2 < 0) s2 += 1;
  return () => {
    const t = 2091639 * s0 + c * 2.3283064365386963e-10;
    s0 = s1;
    s1 = s2;
    return (s2 = t - (c = t | 0));
  };
}

// ---------------------------------------------------------------- perlin

/** His perlinNode(uv, 6, 6) remapped from [0.1, 0.9] to [0, 1]; tiles every 1 in u and v. */
export function perlinValue(u: number, v: number): number {
  const rnd = (x: number, y: number): [number, number] => {
    const a = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    const b = Math.sin(x * 269.5 + y * 183.3) * 43758.5453123;
    return [-1 + 2 * (a - Math.floor(a)), -1 + 2 * (b - Math.floor(b))];
  };
  const mod = (a: number, p: number) => ((a % p) + p) % p;
  const x = u * 6;
  const y = v * 6;
  const minX = mod(Math.floor(x), 6);
  const minY = mod(Math.floor(y), 6);
  const maxX = mod(Math.ceil(x), 6);
  const maxY = mod(Math.ceil(y), 6);
  const fx = x - Math.floor(x);
  const fy = y - Math.floor(y);
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const dot = (g: [number, number], ox: number, oy: number) => g[0] * (fx - ox) + g[1] * (fy - oy);
  const mixf = (a: number, b: number, t: number) => a + (b - a) * t;
  const p = mixf(
    mixf(dot(rnd(minX, minY), 0, 0), dot(rnd(maxX, minY), 1, 0), sx),
    mixf(dot(rnd(minX, maxY), 0, 1), dot(rnd(maxX, maxY), 1, 1), sx),
    sy,
  );
  return (p * 0.8 + 0.5 - 0.1) / 0.8;
}

let sharedPerlin: DataTexture | null = null;

/** His 128 x 128 repeating perlin texture (red channel). One copy is shared. */
export function perlinTexture(): DataTexture {
  if (sharedPerlin) return sharedPerlin;
  const size = 128;
  const data = new Uint16Array(size * size);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++)
      data[j * size + i] = DataUtils.toHalfFloat(perlinValue((i + 0.5) / size, (j + 0.5) / size));
  const t = new DataTexture(data, size, size, RedFormat, HalfFloatType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = t.magFilter = LinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return (sharedPerlin = t);
}

// ---------------------------------------------------------------- wind

/** His Wind.js: angle 0.6π, frequency 0.5, strength 0.5. Call `update(dt)` every frame. */
export class Wind {
  readonly direction = uniform(new Vector2(Math.sin(Math.PI * 0.6), Math.cos(Math.PI * 0.6)));
  readonly positionFrequency = uniform(0.5);
  readonly strength = uniform(0.5);
  readonly localTime = uniform(0);
  readonly timeFrequency = 0.1;
  private readonly perlin = perlinTexture();

  /** How far the wind pushes a point at world `position` (x, z), in metres. */
  offset(position: Node<"vec2">): Node<"vec2"> {
    const p = position.mul(this.positionFrequency);
    const n1 = texture(this.perlin, p.mul(0.2).add(this.direction.mul(this.localTime))).r.sub(0.5);
    const n2 = texture(this.perlin, p.mul(0.1).add(this.direction.mul(this.localTime.mul(0.2)))).r.sub(0.5);
    return vec2(this.direction.mul(n2.add(n1)).mul(this.strength)) as unknown as Node<"vec2">;
  }

  update(dt: number): void {
    this.localTime.value += dt * this.timeFrequency * this.strength.value;
  }
}

/** One wind for everything that does not bring its own. */
export const sharedWind = new Wind();

// ---------------------------------------------------------------- shading

/** His day preset (DayCycles.js) and Lighting.js constants, as uniforms you can change. */
export const folioLight = {
  /** Unit vector towards the sun. */
  direction: uniform(new Vector3(0.5, 0.8, 0.35).normalize()),
  color: uniform(new Color("#ffd2c2")),
  intensity: uniform(1.2),
  shadowColor: uniform(new Color("#6d3fff")),
  /** Colour the ground throws up onto the underside of things. */
  bounceColor: uniform(new Color("#8aa53a")),
};

export interface FolioMaterialParams {
  colorNode: Node<"vec3"> | Node<"color">;
  /** Extra shadow, 0..1 (grass uses it to darken blade bases). */
  shadowNode?: Node<"float">;
  normalNode?: Node<"vec3">;
  /** Fragments with alpha under 0.1 are cut out. */
  alphaNode?: Node<"float">;
  /** World height of the ground under the object, for the light bounce. Default 0. */
  groundY?: Node<"float">;
  lightBounce?: boolean;
  /** 0..1: how much of the colour shines by itself, unlit. */
  glowNode?: Node<"float">;
  /** How bright a glowing face is, whatever its colour (default 1.5). */
  glowGain?: number;
  doubleSided?: boolean;
}

/**
 * His MeshDefaultMaterial. The scene's lights only feed the shadow map: the
 * caught shadow goes into the output node, which does all the colouring.
 */
export function folioMaterial(p: FolioMaterialParams): MeshLambertNodeMaterial {
  const m = new MeshLambertNodeMaterial();
  m.side = p.doubleSided ? DoubleSide : FrontSide;
  m.shadowSide = FrontSide;
  m.alphaTest = 0.1;
  const normal = p.normalNode ?? (normalWorld as unknown as Node<"vec3">);
  const alpha = p.alphaNode ?? float(1);
  const L = folioLight;

  const caught = float(1).toVar();
  m.receivedShadowNode = Fn(([shadow]: [Node<"vec4">]) => {
    caught.mulAssign(shadow.r);
    return float(1);
  }) as unknown as typeof m.receivedShadowNode;

  m.outputNode = Fn(() => {
    const base = vec3(p.colorNode as Node<"vec3">).toVar();
    const out = vec3(p.colorNode as Node<"vec3">).toVar();
    const n = vec3(normal).toVar();
    if (p.doubleSided) If(frontFacing.not(), () => void n.mulAssign(-1));
    if (p.lightBounce !== false) {
      const facingDown = n.dot(vec3(0, -1, 0)).smoothstep(-1, 1);
      const above = max(0, positionWorld.y.sub(p.groundY ?? float(0)));
      const near = float(1.5).sub(above).div(1.5).max(0).pow(2);
      out.assign(mix(out, L.bounceColor, facingDown.mul(near)));
    }
    out.mulAssign(L.color.mul(L.intensity));
    const core = n.dot(L.direction).smoothstep(1, -0.25);
    const drop = caught.oneMinus();
    out.assign(mix(out, base.mul(L.shadowColor), max(core, drop, p.shadowNode ?? float(0)).clamp(0, 1)));
    // Divided by its brightness, so red shines as much as yellow.
    if (p.glowNode)
      out.assign(mix(out, base.div(luminance(base).max(0.35)).mul(p.glowGain ?? 1.5), p.glowNode.clamp(0, 1)));
    alpha.lessThan(0.1).discard();
    return vec4(out, 1);
  })() as unknown as Node<"vec4">;
  m.name = "folioMaterial";
  return m;
}
