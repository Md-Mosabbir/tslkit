/**
 * Hologram.
 *
 * Dark glass with cyan scan lines that climb the model and a bright fresnel rim.
 *
 * Made in the tslkit shader editor (https://tslkit.vercel.app/editor).
 */
import { MeshStandardNodeMaterial } from "three/webgpu";
import { color, float, fract, normalView, positionViewDirection, positionWorld, step, time, vec3 } from "three/tsl";

/** Hologram. */
export function hologramMaterial(): MeshStandardNodeMaterial {
  const split2Y = vec3(positionWorld).y;
  const time4 = time.mul(0.3);
  const add5 = split2Y.add(time4);
  const stripes6 = step(fract(add5.mul(float(30.0))), float(0.45));
  const mul7 = stripes6.mul(float(0.35));
  const fresnel8 = normalView.dot(positionViewDirection).abs().oneMinus().pow(float(2.5));
  const add9 = mul7.add(fresnel8);
  const scale10 = vec3(color("#3ee6ff").rgb).mul(add9);

  const material = new MeshStandardNodeMaterial();
  material.colorNode = color("#0b1a24").rgb;
  material.emissiveNode = scale10;
  material.roughnessNode = float(0.3);
  material.metalnessNode = float(0.0);
  return material;
}
