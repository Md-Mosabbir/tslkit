/**
 * Lava.
 *
 * Slow-moving fractal noise through a dark-red to yellow ramp; the hottest parts glow.
 *
 * Made in the tslkit shader editor (https://tslkit.vercel.app/editor).
 */
import { MeshStandardNodeMaterial } from "three/webgpu";
import { color, float, mix, mx_fractal_noise_float, positionLocal, smoothstep, time, vec3 } from "three/tsl";

/** Lava. */
export function lavaMaterial(): MeshStandardNodeMaterial {
  const time1 = time.mul(0.15);
  const add2 = positionLocal.add(time1);
  const fbm3 = mx_fractal_noise_float(vec3(add2).mul(float(2.0)), float(5.0), 2, 0.5)
    .mul(0.5)
    .add(0.5);
  const ramp4 = mix(
    mix(color("#1a0500"), color("#c2280a"), smoothstep(0, 0.5, fbm3)),
    color("#ffb703"),
    smoothstep(0.5, 1, fbm3),
  );
  const smoothstep5 = smoothstep(float(0.55), float(0.9), fbm3);
  const scale6 = vec3(ramp4).mul(smoothstep5);

  const material = new MeshStandardNodeMaterial();
  material.colorNode = ramp4;
  material.emissiveNode = scale6;
  material.roughnessNode = float(0.8);
  material.metalnessNode = float(0.0);
  return material;
}
