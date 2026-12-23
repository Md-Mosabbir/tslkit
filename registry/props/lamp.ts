import { BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry } from "three/webgpu";
import { Builder, at } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const LAMP = C(0xffd27a);
const IRON = C(0x3a3a3c);

/** A lamp post: dark iron, a crossbar, a lantern that glows at night. */
export function lampGeometry(): BufferGeometry {
  const b = new Builder();
  b.add(new CylinderGeometry(0.07, 0.1, 3.8, 6), at(0, 1.4, 0), IRON);
  b.add(new BoxGeometry(0.07, 0.07, 0.8), at(0, 3.2, 0.35), IRON);
  b.add(new BoxGeometry(0.34, 0.42, 0.34), at(0, 2.88, 0.7), LAMP, { glow: 1 });
  b.add(new ConeGeometry(0.3, 0.22, 4), at(0, 3.2, 0.7, 0, Math.PI / 4, 0), IRON);
  return b.build();
}
