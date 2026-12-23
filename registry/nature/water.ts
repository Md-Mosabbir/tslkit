/**
 * A pond or lake surface after Bruno Simon's folio-2025 (MIT, see
 * THIRD_PARTY_NOTICES.md), World/WaterSurface.js: mostly clear water whose
 * colour runs from turquoise at the shore to deep blue in the middle, white
 * ripple lines that roll towards the shore (his (depth + time * 0.5) * 10
 * mod 1, pushed down near the shore and broken up with perlin noise), and a
 * white rim where water meets land.
 *
 * From frameslice scene/water.ts. There the depth came from the terrain;
 * here the pond is a wobbly disc and depth grows from its edge inwards.
 */
import { CircleGeometry, DoubleSide, Mesh, MeshBasicNodeMaterial, type Node } from "three/webgpu";
import {
  Fn,
  atan,
  color,
  float,
  fract,
  mix,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  step,
  texture,
  time,
  uniform,
  vec3,
  vec4,
} from "three/tsl";
import { perlinTexture } from "../lib/folio";

export interface PondOptions {
  radius?: number;
  /** Turquoise of the shallows and blue of the deep. */
  shallow?: string;
  deep?: string;
}

export function makePond(opts: PondOptions = {}) {
  const radius = opts.radius ?? 5;
  const perlin = perlinTexture();
  const speed = uniform(1);
  const shallow = uniform(color(opts.shallow ?? "#4fd1c5"));
  const deep = uniform(color(opts.deep ?? "#1f4e9c"));

  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide });
  m.outputNode = Fn(() => {
    const p = positionLocal.xy;
    // A wobbly shore: the radius changes with the angle.
    const a = atan(p.y, p.x);
    const shore = float(radius).mul(
      sin(a.mul(3))
        .mul(0.06)
        .add(sin(a.mul(7).add(1.3)).mul(0.03))
        .add(0.93),
    );
    const depth = shore.sub(p.length()).div(radius);
    depth.lessThan(0).discard();
    const b = depth.mul(2.2).clamp(0, 1);
    const t = time.mul(speed);
    const n = texture(perlin, positionWorld.xz.mul(0.035).add(t.mul(0.01))).r;
    const bands = fract(b.add(t.mul(0.06)).mul(10));
    const ripple = bands.add(n.sub(0.5).mul(0.9)).sub(float(1).sub(b.mul(1.3).sub(0.3)).mul(0.35));
    const lines = step(0.8, ripple).mul(smoothstep(1, 0.55, b));
    const rim = smoothstep(0.05, 0.02, depth);
    const foam = lines.max(rim);
    const water = mix(shallow, deep, smoothstep(0, 1, b));
    const col = mix(water, vec3(1, 1, 1), foam);
    return vec4(col, mix(b.mul(0.35).add(0.45), float(0.95), foam));
  })() as unknown as Node<"vec4">;
  m.name = "water";

  const mesh = new Mesh(new CircleGeometry(radius, 96), m);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  mesh.renderOrder = 1;
  mesh.name = "pond";
  return { mesh, speed, shallow, deep };
}
