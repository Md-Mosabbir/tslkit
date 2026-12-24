/**
 * A field of grass after Bruno Simon's folio-2025 (MIT, see
 * THIRD_PARTY_NOTICES.md), World/Grass.js: one mesh of single-triangle
 * blades on a jittered grid; three vertices per blade, all stored at the
 * blade's foot, shaped in the vertex shader (tip, left, right by vertex
 * index); height = random x his perlin texture; each blade turned to face the
 * camera; his wind bends the tip; the foot fully in shadow and the tip lit,
 * which is what gives the field its look. His yellow-green.
 *
 * From frameslice scene/grass.ts, without the ground map it needed for hills:
 * the field is a flat square on y = 0, thinning out to a round edge.
 */
import { BufferAttribute, BufferGeometry, Mesh, Sphere, Vector3, type Node } from "three/webgpu";
import {
  Fn,
  atan,
  attribute,
  cameraPosition,
  color,
  float,
  modelWorldMatrix,
  rotateUV,
  smoothstep,
  step,
  texture,
  varying,
  vec3,
  vec4,
  vertexIndex,
} from "three/tsl";
import { folioMaterial, perlinTexture, sharedWind, type Wind } from "../lib/folio";
import type { GrassMask } from "./grass-mask";

export const GRASS_COLOR = "#b8b62e";

export interface GrassOptions {
  /** Width of the square, metres. */
  size?: number;
  /** Blades along one side (size² / 0.02 is his density). */
  subdivisions?: number;
  bladeWidth?: number;
  bladeHeight?: number;
  color?: string;
  wind?: Wind;
  /** Keep grass off some ground (a pond, a road): return true for (x, z) to leave bare. */
  exclude?: (x: number, z: number) => boolean;
  /** Things the grass must not come up through, such as a car. */
  mask?: GrassMask;
}

const hash2 = (x: number, z: number, k: number) => {
  const h = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453;
  return h - Math.floor(h);
};

export function makeGrass(opts: GrassOptions = {}): Mesh {
  const size = opts.size ?? 12;
  const n = opts.subdivisions ?? Math.round(size * 14);
  const bladeWidth = opts.bladeWidth ?? 0.1;
  const bladeHeight = opts.bladeHeight ?? 0.6;
  const wind = opts.wind ?? sharedWind;
  const perlin = perlinTexture();

  // His setGeometry: a jittered grid, three vertices per blade, all at the blade's foot.
  const frag = size / n;
  const position = new Float32Array(n * n * 9);
  const heightRandomness = new Float32Array(n * n * 3);
  let k = 0;
  for (let iX = 0; iX < n; iX++) {
    for (let iZ = 0; iZ < n; iZ++) {
      const px = (iX / n - 0.5) * size + frag * 0.5 + (hash2(iX, iZ, 11) - 0.5) * frag;
      const pz = (iZ / n - 0.5) * size + frag * 0.5 + (hash2(iX, iZ, 12) - 0.5) * frag;
      if (opts.exclude?.(px, pz)) continue;
      position.set([px, 0, pz, px, 0, pz, px, 0, pz], k * 9);
      const r = hash2(iX, iZ, 13);
      heightRandomness.set([r, r, r], k * 3);
      k++;
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(position.subarray(0, k * 9), 3));
  geo.setAttribute("heightRandomness", new BufferAttribute(heightRandomness.subarray(0, k * 3), 1));
  geo.boundingSphere = new Sphere(new Vector3(0, bladeHeight, 0), size);

  const loop = varying(vertexIndex.toFloat().mod(3));
  const tipness = varying(step(loop, 0.5));

  const m = folioMaterial({
    colorNode: color(opts.color ?? GRASS_COLOR) as unknown as Node<"vec3">,
    normalNode: vec3(0, 1, 0) as unknown as Node<"vec3">,
    lightBounce: false,
    shadowNode: tipness.oneMinus() as unknown as Node<"float">,
    doubleSided: true,
  });
  const origin = modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xyz;
  m.positionNode = Fn(() => {
    const foot = attribute<"vec3">("position", "vec3");
    const world = foot.add(origin);
    // Thin out to a round edge (ours: the square's corners would show).
    const edge = smoothstep(0.5, 0.38, foot.xz.length().div(size));
    const free = float(bladeHeight)
      .mul(attribute<"float">("heightRandomness", "float").mul(0.6).add(0.4))
      .mul(texture(perlin, world.xz.mul(0.0321)).r.add(0.5))
      .mul(edge) as unknown as Node<"float">;
    const height = (opts.mask ? opts.mask.limit(world as unknown as Node<"vec3">, free) : free).toVar();
    // His shape: tip (0, 1), left (1, 0), right (-1, 0).
    const shapeX = loop.mul(float(5).sub(loop.mul(3))).mul(0.5);
    const p = foot.add(vec3(shapeX.mul(bladeWidth).mul(edge), tipness.mul(height), 0)).toVar();
    // Face the camera (his).
    const angle = atan(world.z.sub(cameraPosition.z), world.x.sub(cameraPosition.x)).add(-Math.PI * 0.5);
    p.xz.assign(rotateUV(p.xz, angle, foot.xz));
    // His wind on the tip.
    const w = wind.offset(world.xz);
    p.addAssign(vec3(w.x, 0, w.y).mul(tipness).mul(height.mul(2)));
    return p;
  })();
  m.name = "grass";

  const mesh = new Mesh(geo, m);
  mesh.receiveShadow = true;
  mesh.name = "grass";
  return mesh;
}
