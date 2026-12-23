/**
 * Bruno Simon's trees, bushes and flowers from folio-2025 (MIT, see
 * THIRD_PARTY_NOTICES.md): an oak (yellow-green), a birch (orange-red) and a
 * cherry (pink), each a trunk model with balls of leaves; round bushes; and
 * little white flower tufts.
 *
 * His, as written: the leaf ball (80 small planes in a sphere, normals bent
 * 85% towards the sphere normal, cut out by his foliage SDF that turns with
 * the wind), the leaf colours mixed by how much a leaf faces the sun, his
 * trunk models and leaf positions (folio-data.ts), and his flower tufts.
 * Ours (from frameslice scene/foliage.ts): every ball turns to face the
 * camera in the vertex shader, so the trees look right from any side.
 */
import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  Group,
  InstancedBufferAttribute,
  Matrix4,
  Mesh,
  NearestFilter,
  PlaneGeometry,
  RedFormat,
  Sphere,
  Spherical,
  UnsignedByteType,
  Vector3,
  type Node,
} from "three/webgpu";
import {
  Fn,
  attribute,
  cameraPosition,
  color,
  cos,
  cross,
  instancedBufferAttribute,
  mix,
  modelWorldMatrix,
  normalLocal,
  positionLocal,
  positionWorld,
  rotateUV,
  select,
  sin,
  texture,
  uv,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import { alea, folioLight, folioMaterial, sharedWind, type Wind } from "../lib/folio";
import { FOLIAGE_SDF, FOLIO_TREES } from "./folio-data";

export type TreeKind = "oak" | "birch" | "cherry";
export const TREE_KINDS: readonly TreeKind[] = ["oak", "birch", "cherry"];

/** His leaf colours (shadow side, sun side) for each tree and for bushes. */
export const FOLIAGE_COLORS = {
  oak: ["#b4b536", "#d8cf3b"],
  birch: ["#ff4f2b", "#ff903f"],
  cherry: ["#ff6d6d", "#ff9990"],
  bush: ["#b4b536", "#d8cf3b"],
} as const;

// ---------------------------------------------------------------- geometry

let ballGeo: BufferGeometry | null = null;

/** His Foliage.setGeometry: 80 planes of 0.8 m scattered in a unit sphere. */
export function foliageGeometry(): BufferGeometry {
  if (ballGeo) return ballGeo;
  const rng = alea("foliage");
  const count = 80;
  const pos = new Float32Array(count * 12);
  const nor = new Float32Array(count * 12);
  const uvs = new Float32Array(count * 8);
  const idx = new Uint16Array(count * 6);
  const v = new Vector3();
  for (let i = 0; i < count; i++) {
    const plane = new PlaneGeometry(0.8, 0.8);
    const position = new Vector3().setFromSpherical(
      new Spherical(1 - Math.pow(rng(), 3), Math.PI * 2 * rng(), Math.PI * rng()),
    );
    plane.rotateZ(rng() * 9999);
    plane.translate(position.x, position.y, position.z);
    const normal = position.clone().normalize();
    const pa = plane.getAttribute("position");
    for (let k = 0; k < 4; k++) {
      v.fromBufferAttribute(pa, k);
      pos.set([v.x, v.y, v.z], (i * 4 + k) * 3);
      const bent = v.clone().lerp(normal, 0.85);
      nor.set([bent.x, bent.y, bent.z], (i * 4 + k) * 3);
    }
    uvs.set(plane.getAttribute("uv").array as Float32Array, i * 8);
    const pi = plane.index!.array;
    for (let k = 0; k < 6; k++) idx[i * 6 + k] = pi[k]! + i * 4;
    plane.dispose();
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("normal", new BufferAttribute(nor, 3));
  g.setAttribute("uv", new BufferAttribute(uvs, 2));
  g.setIndex(new BufferAttribute(idx, 1));
  return (ballGeo = g);
}

let sdf: DataTexture | null = null;

/** His foliage SDF (128 x 128), nearest filtered as he loads it. */
function foliageSdf(): DataTexture {
  if (sdf) return sdf;
  const bin = atob(FOLIAGE_SDF.base64);
  const data = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
  const t = new DataTexture(data, FOLIAGE_SDF.width, FOLIAGE_SDF.height, RedFormat, UnsignedByteType);
  t.minFilter = t.magFilter = NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return (sdf = t);
}

/** Where the object stands in the world (its matrix's translation). */
const origin = modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xyz;

const srgbToLinear = (c: number) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
};

function trunkGeometry(kind: TreeKind): BufferGeometry {
  const t = FOLIO_TREES[kind].body;
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(t.position), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(t.normal), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(t.color.map(srgbToLinear)), 3));
  g.setIndex(new BufferAttribute(new Uint16Array(t.index), 1));
  return g;
}

// ---------------------------------------------------------------- leaves

/**
 * Leaf balls: one draw for all of them. `balls` holds x, y, z, scale per ball
 * in the object's space. Each ball faces the camera and gets a random roll.
 */
export function leafBalls(
  balls: readonly (readonly [number, number, number, number])[],
  colors: readonly [string, string],
  wind: Wind = sharedWind,
  threshold = 0.3,
): Mesh {
  const rng = alea(`roll${balls.length}${colors[0]}`);
  const inst = new Float32Array(balls.length * 4);
  const roll = new Float32Array(balls.length);
  balls.forEach((b, i) => {
    inst.set(b, i * 4);
    roll[i] = rng() * Math.PI * 2;
  });
  const instNode = instancedBufferAttribute(new InstancedBufferAttribute(inst, 4), "vec4") as unknown as Node<"vec4">;
  const rollNode = instancedBufferAttribute(new InstancedBufferAttribute(roll, 1), "float") as unknown as Node<"float">;
  const centre = instNode.xyz;
  const scale = instNode.w;

  // Face the camera (in object space: the object is assumed unrotated but may be moved).
  const toCam = cameraPosition.sub(origin).sub(centre).normalize();
  const upRef = select(toCam.y.abs().greaterThan(0.99), vec3(0, 0, 1), vec3(0, 1, 0));
  const right0 = cross(upRef, toCam).normalize();
  const up0 = cross(toCam, right0);
  const right = right0.mul(cos(rollNode)).add(up0.mul(sin(rollNode)));
  const up = up0.mul(cos(rollNode)).sub(right0.mul(sin(rollNode)));

  const tex = foliageSdf();
  const alpha = Fn(() => {
    const rotated = rotateUV(uv(), wind.offset(positionWorld.xz).length().mul(2.2), vec2(0.5));
    return texture(tex, rotated).r.sub(threshold);
  })() as unknown as Node<"float">;

  const m = folioMaterial({
    colorNode: mix(
      color(colors[0]),
      color(colors[1]),
      attribute<"vec3">("normal", "vec3").dot(folioLight.direction).smoothstep(0, 1),
    ) as unknown as Node<"vec3">,
    alphaNode: alpha,
  });
  m.positionNode = Fn(() => {
    const p = positionLocal.toVar();
    const n = normalLocal.toVar();
    normalLocal.assign(right.mul(n.x).add(up.mul(n.y)).add(toCam.mul(n.z)));
    return centre.add(right.mul(p.x).add(up.mul(p.y)).add(toCam.mul(p.z)).mul(scale));
  })();
  m.maskShadowNode = texture(tex).r.greaterThan(0.5);
  m.name = "foliage";

  // Its own bounds (the ball geometry is shared), so cameras and culling see the whole crown.
  const geo = new BufferGeometry();
  for (const [k, a] of Object.entries(foliageGeometry().attributes)) geo.setAttribute(k, a);
  geo.setIndex(foliageGeometry().index);
  const box = new Box3();
  for (const [x, y, z, r] of balls)
    box.union(new Box3(new Vector3(x - r, y - r, z - r), new Vector3(x + r, y + r, z + r)));
  geo.boundingBox = box;
  geo.boundingSphere = box.getBoundingSphere(new Sphere());

  const mesh = new Mesh(geo, m);
  mesh.count = balls.length;
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// ---------------------------------------------------------------- trees and bushes

/** One of his trees, standing at the origin: his trunk model and his leaf balls. */
export function makeTree(kind: TreeKind = "oak", wind: Wind = sharedWind): Group {
  const g = new Group();
  g.name = `${kind} tree`;
  const trunk = new Mesh(trunkGeometry(kind), folioMaterial({ colorNode: attribute<"vec3">("color", "vec3") }));
  trunk.castShadow = trunk.receiveShadow = true;
  g.add(trunk, leafBalls(FOLIO_TREES[kind].leaves, FOLIAGE_COLORS[kind], wind));
  return g;
}

/** A bush: a few leaf balls in a low mound, about `size` metres across. */
export function makeBush(seed = 1, size = 2, wind: Wind = sharedWind): Mesh {
  const rng = alea(`bush${seed}`);
  const balls: [number, number, number, number][] = [];
  const n = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const r = rng() * size * 0.3;
    const s = size * (0.3 + rng() * 0.2);
    balls.push([Math.cos(a) * r, s * 0.8, Math.sin(a) * r, s]);
  }
  const m = leafBalls(balls, FOLIAGE_COLORS.bush, wind);
  m.name = "bush";
  return m;
}

// ---------------------------------------------------------------- flowers

let flowerGeo: BufferGeometry | null = null;

/** His Flowers.setGeometry: 8 tiny planes on a cap of a sphere (a tuft about 0.3 m wide). */
export function flowerGeometry(): BufferGeometry {
  if (flowerGeo) return flowerGeo;
  const rng = alea("flowers");
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const plane = new PlaneGeometry(0.08, 0.08);
    const direction = new Vector3().setFromSpherical(new Spherical(1, Math.PI * 0.2 * rng(), Math.PI * 2 * rng()));
    const position = direction.clone().setLength(1 + (rng() - 0.5) * 0.5);
    position.y -= 0.75;
    const m = new Matrix4().lookAt(direction, new Vector3(), new Vector3(0, 1, 0));
    m.setPosition(position);
    m.scale(new Vector3().setScalar(1 + (rng() - 0.5)));
    plane.applyMatrix4(m);
    parts.push(plane);
  }
  const count = parts.length;
  const pos = new Float32Array(count * 12);
  const nor = new Float32Array(count * 12);
  const idx = new Uint16Array(count * 6);
  parts.forEach((p, i) => {
    pos.set(p.getAttribute("position").array as Float32Array, i * 12);
    nor.set(p.getAttribute("normal").array as Float32Array, i * 12);
    const pi = p.index!.array;
    for (let k = 0; k < 6; k++) idx[i * 6 + k] = pi[k]! + i * 4;
    p.dispose();
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("normal", new BufferAttribute(nor, 3));
  g.setIndex(new BufferAttribute(idx, 1));
  return (flowerGeo = g);
}

/** A patch of `count` white flower tufts scattered in a disc of `radius`, swaying in the wind. */
export function makeFlowers(count = 60, radius = 3, seed = 1, wind: Wind = sharedWind): Mesh {
  const rng = alea(`patch${seed}`);
  const data = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * radius;
    data.set([Math.cos(a) * r, 0, Math.sin(a) * r, rng() * Math.PI * 2], i * 4);
  }
  const inst = instancedBufferAttribute(new InstancedBufferAttribute(data, 4), "vec4") as unknown as Node<"vec4">;
  const m = folioMaterial({ colorNode: color("#ffffff") as unknown as Node<"vec3">, doubleSided: true });
  const yaw = (v: Node<"vec3">) =>
    vec3(v.x.mul(cos(inst.w)).sub(v.z.mul(sin(inst.w))), v.y, v.x.mul(sin(inst.w)).add(v.z.mul(cos(inst.w))));
  m.positionNode = Fn(() => {
    const p = yaw(positionLocal).add(inst.xyz).toVar();
    const w = wind.offset(p.xz.add(origin.xz));
    return p.add(vec3(w.x, 0, w.y).mul(positionLocal.y.add(0.75).clamp(0, 1)));
  })();
  const mesh = new Mesh(flowerGeometry(), m);
  mesh.count = count;
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = "flowers";
  return mesh;
}
