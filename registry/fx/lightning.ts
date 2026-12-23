/**
 * Lightning strikes, ported from Bruno Simon's folio-2025 (MIT, see
 * THIRD_PARTY_NOTICES.md), World/Lightnings.js: blue sparks rise from the
 * ground for a few seconds ("anticipation"), then an orange-to-blue arc comes
 * down, drifts out and thins, and a burst of sparks scatters and falls.
 *
 * His timings, colours, spark counts and arc shape. From frameslice
 * scene/weatherfx.ts: three strikes are made once and reused (no shader
 * compiles mid-storm), and `flash` reports a 1 → 0 flash you can use to
 * light the sky. Here strikes land on flat ground (y of the spot you give).
 */
import {
  AdditiveBlending,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  Mesh,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  SpriteNodeMaterial,
  Uint16BufferAttribute,
  Vector3,
  type Node,
} from "three/webgpu";
import {
  Fn,
  attribute,
  cameraPosition,
  cameraProjectionMatrix,
  cameraViewMatrix,
  color,
  cross,
  float,
  floor,
  instancedBufferAttribute,
  luminance,
  min,
  mix,
  modelWorldMatrix,
  mul,
  positionGeometry,
  positionWorld,
  step,
  uniform,
  vec3,
  vec4,
  vertexIndex,
} from "three/tsl";
import { alea } from "../lib/folio";

/** His LineGeometry.js: two vertices per point, with the direction to the next and the ratio along. */
function lineGeometry(points: Vector3[]): BufferGeometry {
  const count = points.length;
  const positions = new Float32Array(count * 6);
  const directions = new Float32Array(count * 6);
  const ratios = new Float32Array(count * 2);
  const indices = new Uint16Array((count - 1) * 6);
  const d = new Vector3();
  for (let i = 0; i < count; i++) {
    const p = points[i]!;
    const n = points[Math.min(i + 1, count - 1)]!;
    d.copy(n).sub(p).normalize();
    for (let k = 0; k < 2; k++) {
      positions.set([p.x, p.y, p.z], i * 6 + k * 3);
      directions.set([d.x, d.y, d.z], i * 6 + k * 3);
      ratios[i * 2 + k] = i / (count - 1);
    }
    if (i < count - 1) indices.set([i * 2 + 2, i * 2, i * 2 + 1, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setAttribute("direction", new Float32BufferAttribute(directions, 3));
  g.setAttribute("ratio", new Float32BufferAttribute(ratios, 1));
  g.setIndex(new Uint16BufferAttribute(indices, 1));
  return g;
}

/** His timings, in seconds. */
export const ANTICIPATION = 5;
const ARC = 3;
const EXPLOSION = 4;

interface Strike {
  start: { value: number };
  began: number;
  fired: boolean;
  meshes: Mesh[];
  centre: { value: Vector3 };
}

export interface LightningOptions {
  /** Size multiplier; his strikes are 15 m tall at 1. */
  scale?: number;
  /** Chance of a new strike each second, 0..1. 0 strikes only when you call strike(). */
  odds?: number;
  /** Random strikes land within this radius of the group's origin. */
  radius?: number;
  seed?: string;
}

export class Lightning {
  readonly group = new Group();
  readonly clock = uniform(0);
  /** His two colours: orange at the strike, blue around it. */
  readonly colorA = uniform(color("#ff4c00"));
  readonly colorB = uniform(color("#5180ff"));
  readonly intensity = uniform(3);
  /** 1 when an arc lands, fading to 0. Use it to flash the sky. */
  flash = 0;
  odds: number;
  radius: number;
  private second = -1;
  private readonly pool: Strike[] = [];
  private readonly seed: string;

  constructor(opts: LightningOptions = {}) {
    const S = opts.scale ?? 1;
    this.odds = opts.odds ?? 0;
    this.radius = opts.radius ?? 10;
    this.seed = opts.seed ?? "lightning";
    this.group.name = "lightning";
    const rng = alea(this.seed);

    // Anticipation sparks: his 32 around a 3 m disc, rising 1.5 m.
    const antic = new Float32Array(32 * 4);
    for (let i = 0; i < 32; i++) {
      const angle = Math.PI * 2 * rng();
      const radius = rng() * 3 * S;
      antic.set([Math.sin(angle) * radius, -rng(), Math.cos(angle) * radius, rng() * 0.75 + 0.25], i * 4);
    }
    // Explosion sparks: his 128 in a half sphere.
    const boom = new Float32Array(128 * 4);
    for (let i = 0; i < 128; i++) {
      const rad = rng();
      const phi = rng() * 0.5 * Math.PI;
      const theta = rng() * Math.PI * 2;
      boom.set(
        [
          rad * Math.sin(phi) * Math.sin(theta),
          rad * Math.cos(phi),
          rad * Math.sin(phi) * Math.cos(theta),
          rng() * 0.75 + 0.25,
        ],
        i * 4,
      );
    }
    const anticAttr = new InstancedBufferAttribute(antic, 4);
    const boomAttr = new InstancedBufferAttribute(boom, 4);
    const quad = new PlaneGeometry(1, 1);
    // His arc: 15 jittered points, 15 m tall.
    const points: Vector3[] = [];
    for (let i = 0; i < 15; i++) points.push(new Vector3((rng() - 0.5) * S, (i * 15 * S) / 14, (rng() - 0.5) * S));
    const arcGeometry = lineGeometry(points);

    const bright = (c: Node<"vec3">) => c.div(luminance(c)).mul(this.intensity);
    for (let s = 0; s < 3; s++) {
      const start = uniform(-100);
      const centre = uniform(new Vector3());
      const local = this.clock.sub(start);

      // Anticipation: sparks rise for five seconds and shrink away in the second half.
      const a = instancedBufferAttribute(anticAttr, "vec4") as unknown as Node<"vec4">;
      const am = new SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending });
      am.colorNode = bright(this.colorB as unknown as Node<"vec3">);
      const ap = a.xyz.add(
        vec3(
          0,
          min(local.div(ANTICIPATION), 1)
            .max(0)
            .mul(1.5 * S),
          0,
        ),
      );
      am.positionNode = ap as unknown as Node<"vec3">;
      am.scaleNode = a.w
        .mul(0.07 * S)
        .mul(local.remapClamp(ANTICIPATION * 0.5, ANTICIPATION, 1, 0))
        .mul(ap.y.remapClamp(0, 0.2, 0, 1))
        .mul(step(0, local)) as unknown as Node<"float">;
      const anticipation = new Mesh(quad, am);
      anticipation.count = 32;

      // Arc: a camera-facing ribbon that drifts out and thins over three seconds.
      const arcT = local.sub(ANTICIPATION);
      const progress = min(arcT.div(ARC), 1).max(0);
      const arcMat = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide });
      const mixStrength = positionWorld
        .sub(centre)
        .length()
        .div(8 * S)
        .min(1);
      arcMat.colorNode = bright(mix(this.colorA, this.colorB, mixStrength) as unknown as Node<"vec3">);
      arcMat.vertexNode = Fn(() => {
        const ratio = attribute<"float">("ratio", "float");
        const tipness = step(ratio, 0.01);
        const p = positionGeometry.toVar();
        p.xz.mulAssign(progress.oneMinus().pow(5).oneMinus().mul(tipness.oneMinus()).add(1));
        const world = modelWorldMatrix.mul(vec4(p, 1)).toVar();
        const toCamera = world.xyz.sub(cameraPosition).normalize();
        const nextWorld = modelWorldMatrix.mul(vec4(positionGeometry.add(attribute("direction", "vec3")), 1));
        const nextDelta = nextWorld.xyz.sub(world.xyz).normalize();
        const tangent = cross(nextDelta, toCamera).normalize();
        const thickness = mul(float(0.24 * S), ratio.mul(10).min(1), progress.oneMinus(), step(0, arcT));
        const side = floor(vertexIndex.toFloat().mul(3).sub(2).div(3).mod(2)).sub(0.5);
        world.addAssign(vec4(tangent.mul(side.mul(thickness)), 0));
        return cameraProjectionMatrix.mul(cameraViewMatrix.mul(world));
      })() as unknown as Node<"vec4">;
      const arc = new Mesh(arcGeometry, arcMat);

      // Explosion: a burst out to 3 m, shrinking over four seconds.
      const boomT = local.sub(ANTICIPATION);
      const b = instancedBufferAttribute(boomAttr, "vec4") as unknown as Node<"vec4">;
      const bm = new SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending });
      bm.colorNode = bright(
        mix(
          this.colorA,
          this.colorB,
          positionWorld
            .sub(centre)
            .length()
            .div(4 * S)
            .min(1),
        ) as unknown as Node<"vec3">,
      );
      const bp = min(boomT.div(EXPLOSION * 0.75), 1).max(0);
      const fall = min(boomT.div(EXPLOSION), 1).max(0).mul(-1);
      bm.positionNode = b.xyz
        .mul(
          bp
            .oneMinus()
            .pow(8)
            .oneMinus()
            .mul(3 * S),
        )
        .add(vec3(0, fall, 0)) as unknown as Node<"vec3">;
      bm.scaleNode = b.w
        .mul(0.1 * S)
        .mul(boomT.div(EXPLOSION).oneMinus().max(0))
        .mul(step(0, boomT)) as unknown as Node<"float">;
      const explosion = new Mesh(quad, bm);
      explosion.count = 128;

      const meshes = [anticipation, arc, explosion];
      for (const m of meshes) {
        m.frustumCulled = false;
        m.renderOrder = 2;
        m.visible = false;
        this.group.add(m);
      }
      this.pool.push({ start, began: Number.NaN, fired: false, meshes, centre });
    }
  }

  /** Starts a strike at (x, y, z) in the group's space. The arc lands ANTICIPATION seconds later. */
  strike(x = 0, y = 0, z = 0): boolean {
    const free = this.pool.find((s) => Number.isNaN(s.began));
    if (!free) return false;
    const t = this.clock.value;
    free.began = t;
    free.fired = false;
    free.start.value = t;
    free.centre.value.set(x, y, z).applyMatrix4(this.group.matrixWorld);
    const yaw = Math.random() * Math.PI * 2;
    for (const m of free.meshes) {
      m.position.set(x, y, z);
      m.rotation.y = yaw;
      m.visible = true;
    }
    return true;
  }

  /** Moves the clock, ends finished strikes and rolls for new ones once a second. */
  update(dt: number): void {
    this.clock.value += dt;
    const t = this.clock.value;
    this.flash = Math.max(0, this.flash - dt * 2.8);
    for (const s of this.pool) {
      if (Number.isNaN(s.began)) continue;
      const age = t - s.began;
      if (!s.fired && age >= ANTICIPATION) {
        s.fired = true;
        this.flash = 1;
      }
      if (age > ANTICIPATION + Math.max(ARC, EXPLOSION)) {
        s.began = Number.NaN;
        for (const m of s.meshes) m.visible = false;
      }
    }
    const second = Math.floor(t);
    if (second === this.second || this.odds <= 0) return;
    this.second = second;
    const rng = alea(`${this.seed}${second}`);
    if (rng() >= this.odds) return;
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * this.radius;
    this.strike(Math.cos(a) * r, 0, Math.sin(a) * r);
  }
}
