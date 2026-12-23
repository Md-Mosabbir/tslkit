import { BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry } from "three/webgpu";
import { Builder, at } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const CONE = C(0xff7a1a);
const WHITE = C(0xfbf7ef);

/** Traffic cones (his Circuit area) around a slalom. */
export function conesGeometry(): BufferGeometry {
  const b = new Builder();
  for (let i = 0; i < 6; i++) {
    const x = (i % 2 ? 1 : -1) * 0.9;
    const z = i * 1.5 - 3.7;
    const fallen = i === 3;
    b.add(new BoxGeometry(0.46, 0.05, 0.46), at(x, 0.025, z), CONE);
    b.add(
      new ConeGeometry(0.17, 0.6, 8),
      at(x, fallen ? 0.17 : 0.33, z, fallen ? Math.PI / 2 : 0, 0, fallen ? 0.3 : 0),
      CONE,
    );
    b.add(
      new CylinderGeometry(0.105, 0.125, 0.09, 8),
      at(x, fallen ? 0.17 : 0.32, z, fallen ? Math.PI / 2 : 0, 0, fallen ? 0.3 : 0),
      WHITE,
    );
  }
  return b.build();
}
