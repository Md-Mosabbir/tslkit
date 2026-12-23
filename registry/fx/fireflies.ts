/**
 * Fireflies, ported from Bruno Simon's folio-2025 (MIT, see
 * THIRD_PARTY_NOTICES.md), World/PoleLights.js setFireflies() and the orange
 * radial glow of Materials.js: small glowing discs that always face the
 * camera, each drifting on his sin(t * 0.4) * 0.5, sin(t) * 0.2,
 * sin(t * 0.3) * 0.5 around its spot. `night` (0..1) grows them in and out.
 *
 * From frameslice scene/fireflies.ts; here they hover in a box over flat
 * ground instead of following a jeep over hills.
 */
import { CircleGeometry, InstancedBufferAttribute, Mesh, SpriteNodeMaterial, type Node } from "three/webgpu";
import {
  Fn,
  color,
  hash,
  instanceIndex,
  instancedBufferAttribute,
  luminance,
  mix,
  sin,
  smoothstep,
  time,
  uniform,
  uv,
  vec3,
  vec4,
} from "three/tsl";
import { alea } from "../lib/folio";

export interface FirefliesOptions {
  count?: number;
  /** Width of the square they hover over, metres. */
  span?: number;
  /** Lowest and highest hover height. */
  height?: [number, number];
  /** Disc radius. */
  size?: number;
}

export function makeFireflies(opts: FirefliesOptions = {}) {
  const count = opts.count ?? 80;
  const span = opts.span ?? 12;
  const [lo, hi] = opts.height ?? [0.4, 2];
  const r = alea("fireflies");
  const a = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) a.set([(r() - 0.5) * span, lo + r() * (hi - lo), (r() - 0.5) * span], i * 3);
  const spot = instancedBufferAttribute(new InstancedBufferAttribute(a, 3), "vec3") as unknown as Node<"vec3">;
  /** 0 by day (hidden), 1 at night. */
  const night = uniform(1);

  const m = new SpriteNodeMaterial({ transparent: true, depthWrite: false });
  // His gradient: '#ff8641' to '#ff3e00' from the centre out, normalised by luminance, times 1.7.
  const mixed = mix(color("#ff8641"), color("#ff3e00"), uv().sub(0.5).length().mul(2));
  m.outputNode = Fn(() => vec4(mixed.div(luminance(mixed)).mul(1.7), 1))() as unknown as Node<"vec4">;
  const t = time.add(hash(instanceIndex).mul(999));
  m.positionNode = spot.add(vec3(sin(t.mul(0.4)).mul(0.5), sin(t).mul(0.2), sin(t.mul(0.3)).mul(0.5)));
  m.scaleNode = smoothstep(0.35, 0.8, night);
  m.name = "fireflies";

  const mesh = new Mesh(new CircleGeometry(opts.size ?? 0.06, 8), m);
  mesh.count = count;
  mesh.frustumCulled = false;
  mesh.name = "fireflies";
  return { mesh, night };
}
