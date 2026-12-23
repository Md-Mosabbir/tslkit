import { BufferGeometry, CylinderGeometry } from "three/webgpu";
import { Builder, at } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const HAY = C(0xe0b552);
const HAY_END = C(0xf2d585);

/** Round hay bales, one lying and one standing. */
export function hayGeometry(): BufferGeometry {
  const b = new Builder();
  b.add(new CylinderGeometry(0.75, 0.75, 1.4, 12), at(0, 0.68, 0, Math.PI / 2, 0.3, 0), HAY, { top: HAY_END });
  b.add(new CylinderGeometry(0.72, 0.72, 1.35, 12), at(1.9, 0.6, 0.6), HAY, {
    top: HAY_END,
  });
  return b.build();
}
