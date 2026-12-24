/**
 * A tornado under its own storm cloud: a twisted funnel of glowing streaks with
 * dark ones cut hard into them, torn dust at its foot, a wide turning cloud
 * over it, lightning, embers, and farm things flying round. The funnel is
 * Bruno Simon's (folio-2025, VisualTornado.js; MIT). After Too Close (MIT-0,
 * spawnite/arcade): it leans the way it goes, things go round in it, and a
 * ring of broken strokes on the ground shows how near is too near.
 *
 * Put `group` where its foot is and move it as you like; it leans along. At
 * size 1 it is 62 m high and its cloud 570 m wide. It looks best with a dark
 * sky and a bloom. `flash` is 1 when lightning strikes, fading to 0: light the
 * scene with it. From jeep-world.
 */
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicNodeMaterial,
  Quaternion,
  Vector3,
  type Material,
  type Node,
} from "three/webgpu";
import {
  Fn,
  PI,
  atan,
  cos,
  max,
  positionLocal,
  mix,
  sin,
  smoothstep,
  step,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import { alea, perlinTexture } from "../lib/folio";
import { hash2 } from "../lib/hash";
import { softMaterial } from "../lib/soft-material";
import { TornadoBolts } from "./tornado-bolts";
import { LOOT } from "./tornado-loot";
import { HEIGHT, RING, bend, leanShare, radiusAt, type Moment, type Whirl } from "./tornado-shape";
import { TornadoSmoke } from "./tornado-smoke";

const GLOW = 2.1;
const STROKES = 30;
/** Its foot goes this far into the ground (m). */
const SUNK = 1.5;

export interface TornadoOptions {
  /** 1 is 62 m high. */
  size?: number;
  /** Of its glowing streaks. */
  color?: number;
  dust?: number;
  /** Height of the ground in the world at x, z. Flat at the group's height when left out. */
  ground?: (x: number, z: number) => number;
  /** Fewer sheets, embers and flying things, for slow machines. */
  light?: boolean;
  /** The storm cloud over it, lightning, the ring on the ground, and the flying things. All on by default. */
  cloud?: boolean;
  lightning?: boolean;
  ring?: boolean;
  debris?: boolean;
  seed?: string;
}

const _m = new Matrix4();
const _q = new Quaternion();
const _e = new Euler();
const _p = new Vector3();
const _s = new Vector3();
const UP = new Vector3(0, 1, 0);

const skewed = (at: Node<"vec2">, across: number, along: number) =>
  vec2(at.x.sub(at.y).mul(across), at.y.mul(along)) as unknown as Node<"vec2">;
/** What is round the funnel grows in once the funnel shows. */
const grownAt = (s: number) => Math.max(0.001, Math.min(1, (s - 0.25) / 0.6));

export class Tornado {
  /** Its foot. Place and move this. */
  readonly group = new Group();
  /** 0..1: how strong it should be. It grows and fades towards this over two seconds. */
  power = 1;
  /** How strong it is now, 0..1. */
  strength = 0;
  readonly color = uniform(new Color());
  readonly dust = uniform(new Color());
  private readonly time = uniform(0);
  private readonly shown = uniform(0);
  private readonly lean = uniform(new Vector3());
  private readonly lit = uniform(0);
  private readonly size = uniform(1);
  private readonly ground: TornadoOptions["ground"];
  private readonly smoke: TornadoSmoke;
  private readonly bolts: TornadoBolts | null;
  private readonly strokes: InstancedMesh | null = null;
  private readonly loot: InstancedMesh[] = [];
  private readonly was = new Vector3(NaN);

  constructor(o: TornadoOptions = {}) {
    this.group.name = "tornado";
    this.group.scale.setScalar(o.size ?? 1);
    this.color.value.setHex(o.color ?? 0xff544d);
    this.dust.value.setHex(o.dust ?? 0xe9c9c2);
    this.ground = o.ground;
    const whirl = {
      time: this.time,
      shown: this.shown,
      lean: this.lean,
      streak: this.color,
      dust: this.dust,
      flash: this.lit,
      size: this.size,
      perlin: perlinTexture(),
    } as unknown as Whirl;
    const few = o.light ?? false;
    this.smoke = new TornadoSmoke(whirl, few);
    this.bolts = o.lightning === false ? null : new TornadoBolts(whirl, few, alea(o.seed ?? "tornado"));
    const sunk = new Group();
    sunk.position.y = -SUNK;
    const sheets = this.smoke.meshes.slice(0, o.cloud === false ? -1 : undefined);
    sunk.add(...sheets, ...(this.bolts?.meshes ?? []), makeFunnel(whirl));
    if (o.debris !== false) {
      const material = softMaterial({ skins: false });
      this.loot = LOOT.map(
        ({ count, shape }) => new InstancedMesh(shape(), material, Math.max(1, Math.round(count * (few ? 0.5 : 1)))),
      );
      sunk.add(...this.loot);
    }
    if (o.ring !== false) {
      const line = new MeshBasicNodeMaterial();
      line.colorNode = this.color.mul(1.4) as unknown as Node<"vec3">;
      this.strokes = new InstancedMesh(new BoxGeometry(0.8, 0.1, 1), line, STROKES);
      sunk.add(this.strokes);
    }
    for (const m of sunk.children) m.frustumCulled = false;
    this.group.add(sunk);
  }

  /** 1 when lightning strikes, fading to 0. */
  get flash(): number {
    return this.bolts?.flash ?? 0;
  }

  /** Tears the dust and cloud open between the camera and this point in the world, so it stays in sight. */
  keepInSight(point: Vector3 | null): void {
    this.smoke.focused.value = point ? 1 : 0;
    if (point) this.smoke.focus.value.copy(point);
  }

  /** Every frame. */
  update(dt: number): void {
    const { group } = this;
    this.strength += Math.max(-dt * 0.5, Math.min(dt * 0.5, this.power - this.strength));
    group.visible = this.strength > 0.001;
    if (!group.visible) return;
    const size = group.scale.x;
    this.size.value = size;
    this.time.value += dt;
    this.shown.value = this.strength;
    // It leans the way it goes.
    const p = group.position;
    if (Number.isNaN(this.was.x)) this.was.copy(p);
    const k = Math.min(1, dt * 2);
    const l = this.lean.value;
    const over = (v: number) => Math.max(-24, Math.min(24, ((v / Math.max(dt, 1e-3)) * 1.28) / size));
    l.x += (over(p.x - this.was.x) - l.x) * k;
    l.z += (over(p.z - this.was.z) - l.z) * k;
    this.was.copy(p);
    const { ground } = this;
    const height = (x: number, z: number) =>
      (ground ? (ground(p.x + x * size, p.z + z * size) - p.y) / size : 0) + SUNK;
    const m: Moment = { leanX: l.x, leanZ: l.z, strength: this.strength, height };
    this.smoke.place(height);
    this.bolts?.step(dt, m);
    this.lit.value = this.flash;
    this.placeLoot(m);
    this.placeStrokes(height);
  }

  private placeLoot(m: Moment): void {
    const spin = this.time.value;
    const grown = grownAt(this.strength);
    LOOT.forEach(({ size }, k) => {
      const mesh = this.loot[k];
      if (!mesh) return;
      for (let i = 0; i < mesh.count; i++) {
        const h = (n: number) => hash2(i * 5 + n, k * 31, 77);
        // Up through the funnel, thrown out at the top, and picked up at the foot again.
        const rise = (h(0) + spin * (0.028 + 0.03 * h(1))) % 1;
        const up = 2 + rise * HEIGHT * 0.86;
        const r = radiusAt(up) * (1.04 + 0.3 * h(2)) + 1.5;
        // Quicker where it is narrow, and the way his streaks turn.
        const a = h(3) * 6.283 - spin * (0.75 + 0.35 * h(1)) - rise * 9;
        const share = leanShare(up);
        const big = size * (0.8 + 0.5 * h(4)) * Math.min(1, rise * 9, (1 - rise) * 7) * grown;
        _p.set(m.leanX * share + Math.cos(a) * r, up + 1.5, m.leanZ * share + Math.sin(a) * r);
        _q.setFromEuler(_e.set(spin * (1.1 + h(1)) + h(3) * 6, -a, spin * (0.7 + h(2))));
        mesh.setMatrixAt(i, _m.compose(_p, _q, _s.setScalar(Math.max(0.001, big))));
      }
      mesh.instanceMatrix.needsUpdate = true;
    });
  }

  private placeStrokes(height: Moment["height"]): void {
    const { strokes } = this;
    if (!strokes) return;
    const r = RING;
    const half = ((Math.PI * 2) / STROKES) * 0.31;
    const grown = grownAt(this.strength);
    for (let i = 0; i < STROKES; i++) {
      const a = (i / STROKES) * Math.PI * 2 - this.time.value * 0.34;
      const [x0, z0, x1, z1] = [
        Math.cos(a - half) * r,
        Math.sin(a - half) * r,
        Math.cos(a + half) * r,
        Math.sin(a + half) * r,
      ];
      const [y0, y1] = [height(x0, z0), height(x1, z1)];
      _p.set((x0 + x1) / 2, (y0 + y1) / 2 + 0.3, (z0 + z1) / 2);
      _q.setFromRotationMatrix(_m.lookAt(new Vector3(x1, y1, z1), new Vector3(x0, y0, z0), UP));
      strokes.setMatrixAt(
        i,
        _m.compose(_p, _q, _s.set(grown, grown, Math.hypot(x1 - x0, y1 - y0, z1 - z0) * grown + 0.001)),
      );
    }
    strokes.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.group.removeFromParent();
    this.group.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      (o.material as Material).dispose();
    });
  }
}

function makeFunnel(whirl: Whirl): Mesh {
  const shape = new CylinderGeometry(1, 1, 1, 48, 28, true).translate(0, 0.5, 0);
  const m = new MeshBasicNodeMaterial({ transparent: true, side: DoubleSide, depthWrite: true });
  // His clock runs at 0.15.
  const t = whirl.time.mul(0.15);
  m.positionNode = Fn(() => {
    const y = positionLocal.y;
    const a = atan(positionLocal.z, positionLocal.x);
    const r = y.sub(0.4).mul(1.7).pow(2).mul(0.95).add(0.22);
    // His ripples run up it.
    r.addAssign(sin(y.sub(t.mul(2)).mul(20).add(a.mul(2))).mul(0.045));
    const wide = r.mul(38);
    // It leans, and sways a little on the way up.
    const off = bend(whirl, y as unknown as Node<"float">);
    return vec3(cos(a).mul(wide).add(off.x), y.mul(HEIGHT), sin(a).mul(wide).add(off.y));
  })() as unknown as Node<"vec3">;
  m.outputNode = Fn(() => {
    const n = (speed: number, across: number, along: number, off: number) =>
      texture(whirl.perlin, skewed(uv().sub(t.mul(speed)).add(off) as unknown as Node<"vec2">, across, along)).r.remap(
        0.45,
        0.7,
      );
    // Thick in the middle of its height, gone at both ends, and all of it gone as it fades.
    const y = uv().y.oneMinus().pow(1.35).oneMinus();
    const body = cos(y.mul(2).add(1).mul(PI)).add(whirl.shown.mul(4).sub(4)).toVar();
    // Never closed all over: his streaks show on the thick part too.
    const light = smoothstep(
      0,
      0.4,
      n(1.1, 4, 0.5, 0)
        .mul(n(0.7, 10, 2, 0))
        .add(body.min(0.42)),
    );
    const dark = step(
      0.2,
      n(0.88, 3, 0.4, 0.5)
        .mul(n(0.66, 8, 2, 0.5))
        .add(body.min(0.15)),
    );
    const alpha = max(light, dark).toVar();
    alpha.lessThan(0.02).discard();
    const glow = whirl.streak.mul(GLOW);
    const deep = whirl.streak.mul(0.05).add(vec3(0.012, 0.008, 0.03));
    return vec4(mix(glow, deep, dark), alpha);
  })() as unknown as Node<"vec4">;
  const mesh = new Mesh(shape, m);
  mesh.renderOrder = 5;
  return mesh;
}
