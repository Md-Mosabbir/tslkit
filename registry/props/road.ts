/**
 * A stretch of country road like Frameslice's: dark asphalt with a fine
 * grain, white edge lines, a dashed yellow centre line and dusty verges, laid
 * as one ribbon along any path of points. The markings are drawn in TSL from
 * the ribbon's uv (u across, v in metres along), so they stay crisp at any
 * length. Original to tslkit.
 */
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Mesh,
  MeshStandardNodeMaterial,
  Vector3,
} from "three/webgpu";
import { abs, color, float, fract, hash, mix, smoothstep, step, uniform, uv, floor } from "three/tsl";

export interface RoadOptions {
  /** Asphalt width, metres (Frameslice's is 6.4). */
  width?: number;
  /** Dusty verge each side. */
  verge?: number;
  /** Ribbon segments per metre. */
  density?: number;
  /** Close the path into a loop. */
  closed?: boolean;
}

/** Builds the ribbon along `points` (x, y, z), smoothed with a Catmull-Rom curve. */
export function roadGeometry(points: [number, number, number][], o: RoadOptions = {}): BufferGeometry {
  const width = o.width ?? 6.4;
  const half = width / 2 + (o.verge ?? 1.2);
  const curve = new CatmullRomCurve3(
    points.map((p) => new Vector3(...p)),
    o.closed ?? false,
    "centripetal",
  );
  const length = curve.getLength();
  const segs = Math.max(2, Math.round(length * (o.density ?? 2)));
  const pos = new Float32Array((segs + 1) * 6);
  const uvs = new Float32Array((segs + 1) * 4);
  const idx: number[] = [];
  const up = new Vector3(0, 1, 0);
  const side = new Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    side.crossVectors(curve.getTangentAt(t), up).normalize().multiplyScalar(half);
    pos.set([p.x - side.x, p.y + 0.01, p.z - side.z, p.x + side.x, p.y + 0.01, p.z + side.z], i * 6);
    uvs.set([0, t * length, 1, t * length], i * 4);
    if (i < segs) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("uv", new BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.userData.halfWidth = half;
  g.userData.width = width;
  return g;
}

/** The road material: asphalt, verges and markings. `dash` is the centre dash length in metres. */
export function roadMaterial(width = 6.4, verge = 1.2, dash = 3): MeshStandardNodeMaterial {
  const half = width / 2 + verge;
  const asphalt = uniform(color("#4a4a50"));
  const line = uniform(color("#f4f1e8"));
  const centre = uniform(color("#ffc32e"));
  const dust = uniform(color("#c9a46a"));
  const m = new MeshStandardNodeMaterial({ roughness: 0.92 });
  const across = uv()
    .x.sub(0.5)
    .mul(half * 2); // metres from the middle
  const along = uv().y;
  const a = abs(across);
  const grain = hash(floor(across.mul(40)).add(floor(along.mul(40)).mul(911)))
    .sub(0.5)
    .mul(0.06);
  const road = step(a, float(width / 2));
  const edge = step(float(width / 2 - 0.35), a).mul(step(a, float(width / 2 - 0.2)));
  const mid = step(a, float(0.08)).mul(step(fract(along.div(dash * 2)), float(0.5)));
  const verge_ = mix(dust, dust.mul(0.8), smoothstep(width / 2, half, a));
  const base = mix(verge_, asphalt.add(grain), road);
  m.colorNode = mix(mix(base, line, edge), centre, mid);
  m.name = "road";
  return m;
}

/** A road mesh along `points`. */
export function makeRoad(points: [number, number, number][], o: RoadOptions = {}): Mesh {
  const mesh = new Mesh(roadGeometry(points, o), roadMaterial(o.width, o.verge));
  mesh.receiveShadow = true;
  mesh.name = "road";
  return mesh;
}
