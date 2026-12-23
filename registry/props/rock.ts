/**
 * A boulder: a once-subdivided icosahedron, each corner pushed in or out by a
 * hash and the top a little flattened, with flat faces. Corners that share a
 * spot move together, so no cracks. Ported from frameslice island/props.ts.
 */
import { IcosahedronGeometry, Vector3, type BufferGeometry } from "three/webgpu";
import { hash } from "../lib/merger";

export function rockGeometry(seed: number): BufferGeometry {
  const g = new IcosahedronGeometry(1, 1);
  const a = g.getAttribute("position");
  const v = new Vector3();
  for (let i = 0; i < a.count; i++) {
    v.fromBufferAttribute(a, i);
    const k = 0.74 + 0.46 * hash(Math.round(v.x * 100), Math.round(v.z * 100) + Math.round(v.y * 37), seed);
    const top = v.y > 0.3 ? 0.82 : 1;
    a.setXYZ(i, v.x * k, v.y * k * top, v.z * k);
  }
  g.computeVertexNormals();
  return g;
}
