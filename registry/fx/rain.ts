/**
 * Rain and snow lines, ported from Bruno Simon's folio-2025 (MIT, see
 * THIRD_PARTY_NOTICES.md), World/RainLines.js: thin quads that fall in a
 * looping square, leaning with the wind, each turned square to the view so a
 * drop seen end-on is still a line. His lengths and speeds for rain and for
 * snow, and his visible ratio (amount squared).
 *
 * From frameslice scene/weatherfx.ts, minus the hills: drops stop at y = 0
 * (the group's floor) instead of looking up the ground under each one.
 */
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  Mesh,
  MeshBasicNodeMaterial,
  Uint16BufferAttribute,
  Vector2,
  type Node,
} from "three/webgpu";
import {
  Fn,
  attribute,
  cameraPosition,
  color,
  cross,
  float,
  fract,
  instancedBufferAttribute,
  mix,
  modelWorldMatrix,
  step,
  uniform,
  vec3,
  vec4,
} from "three/tsl";
import { alea } from "../lib/folio";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface RainOptions {
  /** Side of the square the drops fall in, metres. */
  size?: number;
  /** How many drops at full rain. */
  count?: number;
  /** Rain colour. */
  tint?: string;
}

export class Rain {
  readonly mesh: Mesh;
  readonly thickness = uniform(0.02);
  readonly elevation = uniform(20);
  readonly incline = uniform(0.2);
  readonly length = uniform(2);
  readonly localTime = uniform(0);
  readonly visibleRatio = uniform(1);
  /** 0 rain, 1 snow. */
  readonly snowy = uniform(0);
  /** Which way the wind blows, on the ground (x, z). */
  readonly windDirection = uniform(new Vector2(Math.sin(Math.PI * 0.6), Math.cos(Math.PI * 0.6)));
  private speed = 0.25;

  constructor(opts: RainOptions = {}) {
    const size = opts.size ?? 30;
    const count = opts.count ?? 4096;
    // His geometry: four corners with an offset (x across, y along the line).
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(new Float32Array(12), 3));
    g.setAttribute("corner", new Float32BufferAttribute([1, 1, 1, 0, 0, 0, 0, 1], 2));
    g.setIndex(new Uint16BufferAttribute([0, 3, 2, 2, 1, 0], 1));
    const r = alea("rain");
    const a = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) a.set([(r() - 0.5) * size, 0, (r() - 0.5) * size, r()], i * 4);
    const drop = instancedBufferAttribute(new InstancedBufferAttribute(a, 4), "vec4") as unknown as Node<"vec4">;

    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide });
    m.positionNode = Fn(() => {
      const offset = attribute<"vec2">("corner", "vec2");
      const random = drop.w;
      const p = vec3(drop.x, 0, drop.z).toVar();
      const thick = mix(this.thickness, float(0.08), this.snowy);
      const visible = step(this.visibleRatio, fract(random.mul(99))).oneMinus();
      const progress = this.localTime.add(random).mod(1);
      const y = this.elevation.add(this.length).toVar();
      y.subAssign(this.length.mul(offset.y.oneMinus()));
      y.subAssign(progress.mul(this.elevation.add(this.length)));
      y.assign(y.clamp(0, this.elevation));
      const down = this.windDirection.normalize().negate();
      p.xz.addAssign(down.mul(y.mul(this.incline).mul(-1)));
      p.y.assign(y.add(drop.y));
      const along = vec3(down.x.mul(this.incline).mul(-1), 1, down.y.mul(this.incline).mul(-1)).normalize();
      const origin = modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xyz;
      const across = cross(along, cameraPosition.sub(origin).sub(p)).toVar();
      across.addAssign(vec3(1e-4, 0, 0));
      p.addAssign(across.normalize().mul(offset.x.mul(thick).mul(visible)));
      return p;
    })() as unknown as Node<"vec3">;
    m.colorNode = mix(color(opts.tint ?? "#9fb6d8"), vec3(1, 1, 1), this.snowy.mul(0.7)) as unknown as Node<"vec3">;
    m.opacityNode = mix(float(0.6), float(0.95), this.snowy) as unknown as Node<"float">;
    m.name = "rain";

    this.mesh = new Mesh(g, m);
    this.mesh.count = count;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.name = "rain";
    this.set(1, 0, 0.3);
  }

  /**
   * His Weather → RainLines mapping. `rain` and `snow` are 0..1 amounts, `wind` 0..1.
   */
  set(rain: number, snow = 0, wind = 0.3): void {
    const snowRatio = 1 - Math.pow(1 - Math.max(snow, 0), 4);
    const amount = Math.max(rain, snow);
    this.visibleRatio.value = Math.pow(amount, 2);
    this.length.value = lerp(lerp(1, 3, rain), 0.1, snowRatio);
    this.speed = lerp(lerp(0.2, 0.4, rain), 0.05, snowRatio);
    this.incline.value = lerp(0.1, 0.4, wind);
    this.snowy.value = snowRatio;
    this.mesh.visible = this.visibleRatio.value > 0.00001;
  }

  update(dt: number): void {
    if (this.mesh.visible) this.localTime.value += dt * this.speed;
  }
}
