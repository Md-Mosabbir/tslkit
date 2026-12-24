/**
 * The soft dark patch a car has under it, darkest at the tyres. It holds the
 * car to the ground in flat light, and is a shadow where there is no shadow
 * map. One see-through square, no texture. The idea is from Too Close (MIT-0,
 * spawnite/arcade); ours darkens towards a purple instead of black. From
 * jeep-world.
 */
import { Color, Mesh, MeshBasicNodeMaterial, MultiplyBlending, PlaneGeometry, type Node } from "three/webgpu";
import { Fn, abs, float, max, mix, positionLocal, smoothstep, uniform, vec2, vec3, vec4 } from "three/tsl";

export interface ContactShadowOptions {
  /** Size of what stands over it (m). */
  width?: number;
  length?: number;
  /** Where the wheels touch the ground: x, z from the middle. None for a crate or a player. */
  wheels?: readonly (readonly [number, number])[];
  color?: number;
}

/** Put the mesh a little over the ground (0.02 to 0.06). Lower `strength` as the thing leaves the ground. */
export function makeContactShadow(o: ContactShadowOptions = {}) {
  const [w, l] = [o.width ?? 1.9, o.length ?? 3.2];
  const soft = 0.85;
  const strength = uniform(1);
  const color = uniform(new Color(o.color ?? 0x6d3fff));
  const m = new MeshBasicNodeMaterial({
    transparent: true,
    premultipliedAlpha: true,
    blending: MultiplyBlending,
    depthWrite: false,
  });
  m.outputNode = Fn(() => {
    const p = positionLocal.xz;
    // Under the body: a rounded square, soft at its edge.
    const inner = vec2(Math.max(0, w / 2 - 0.33), Math.max(0, l / 2 - 0.45));
    const out = max(abs(p).sub(inner), 0).length();
    const dark = float(1)
      .sub(smoothstep(0, soft, out))
      .mul(0.36)
      .toVar();
    for (const [x, z] of o.wheels ?? [])
      dark.assign(max(dark, smoothstep(0.62, 0.12, p.sub(vec2(x, z)).length()).mul(0.9)));
    return vec4(mix(vec3(1, 1, 1), color, dark.mul(strength)), 1);
  })() as unknown as Node<"vec4">;
  m.name = "contactShadow";
  const mesh = new Mesh(new PlaneGeometry(w + 1.3, l + 1.2).rotateX(-Math.PI / 2), m);
  mesh.renderOrder = 2;
  return { mesh, strength, color };
}
