/**
 * Cells.
 *
 * Voronoi cells in slate blues, glossy in the middle of each cell and matte at the seams.
 *
 * Made in the tslkit shader editor (https://tslkit.vercel.app/editor).
 */
import { MeshStandardNodeMaterial } from "three/webgpu";
import { color, float, mix, mx_worley_noise_float, positionLocal, remap, smoothstep, vec3 } from "three/tsl";

/** Cells. */
export function cellsMaterial(): MeshStandardNodeMaterial {
  const voronoi1 = mx_worley_noise_float(vec3(positionLocal).mul(float(3.0)), float(1.0));
  const ramp2 = mix(
    mix(color("#e0e1dd"), color("#415a77"), smoothstep(0, 0.5, voronoi1)),
    color("#0d1b2a"),
    smoothstep(0.5, 1, voronoi1),
  );
  const remap3 = remap(voronoi1, float(0.0), float(1.0), float(0.15), float(0.9));

  const material = new MeshStandardNodeMaterial();
  material.colorNode = ramp2;
  material.emissiveNode = vec3(0.0, 0.0, 0.0);
  material.roughnessNode = remap3;
  material.metalnessNode = float(0.0);
  return material;
}
