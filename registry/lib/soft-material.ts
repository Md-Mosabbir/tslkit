/**
 * The material for soft geometry (lib/soft-builder, lib/blueprint): Bruno
 * Simon's warm light and purple shadows (lib/folio), painted skins, glowing
 * faces and parts that turn about a hub. `glowLevel` from lib/kit-material
 * makes the glowing faces brighter at night. From jeep-world.
 */
import type { MeshLambertNodeMaterial, Node } from "three/webgpu";
import { Fn, attribute, cos, normalLocal, positionLocal, sin, time, vec3 } from "three/tsl";
import { folioMaterial, perlinTexture } from "./folio";
import { glowLevel } from "./kit-material";
import { skinned } from "./skins";

export interface SoftMaterialOptions {
  /** Paint the skins (stone, planks, tiles...). Off for geometry without a `look` attribute. */
  skins?: boolean;
  /** Point the `spin` parts turn about (e.g. WIND_PUMP_HUB). */
  hub?: readonly [number, number, number];
  /** Radians per second. */
  spinRate?: number;
  /** How bright a glowing face is. Above 1 a bloom picks it up. */
  glowGain?: number;
  doubleSided?: boolean;
}

export function softMaterial(o: SoftMaterialOptions = {}): MeshLambertNodeMaterial {
  const colour = attribute<"vec3">("color", "vec3") as unknown as Node<"vec3">;
  const look = attribute<"vec3">("look", "vec3") as unknown as Node<"vec3">;
  const glow = attribute<"float">("glow", "float");
  const m = folioMaterial({
    colorNode: o.skins === false ? colour : skinned(colour, look, perlinTexture()),
    glowNode: glow.mul(glowLevel.mul(0.75).add(0.3)) as unknown as Node<"float">,
    glowGain: o.glowGain ?? 1.5,
    doubleSided: o.doubleSided ?? false,
  });
  if (o.hub) {
    const [hx, hy] = o.hub;
    m.positionNode = Fn(() => {
      const a = time.mul(o.spinRate ?? 1).mul(attribute<"float">("spin", "float"));
      const [c, s] = [cos(a), sin(a)];
      const p = positionLocal;
      const n = vec3(normalLocal).toVar();
      normalLocal.assign(vec3(n.x.mul(c).sub(n.y.mul(s)), n.x.mul(s).add(n.y.mul(c)), n.z));
      const [dx, dy] = [p.x.sub(hx), p.y.sub(hy)];
      return vec3(dx.mul(c).sub(dy.mul(s)).add(hx), dx.mul(s).add(dy.mul(c)).add(hy), p.z);
    })() as unknown as Node<"vec3">;
  }
  m.name = "softMaterial";
  return m;
}
