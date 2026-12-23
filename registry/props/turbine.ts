import { BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry } from "three/webgpu";
import { Builder, at } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const TURBINE = C(0xf4f2ee);
const TURBINE_SHADE = C(0xd9d6d0);
const STRIPE = C(0xd8352a);
const CONCRETE_DARK = C(0x9d978c);

/** Where a turbine's rotor turns, in its own space. */
export const TURBINE_HUB = [0, 24, 1.9] as const;

/** A wind turbine: tapered white tower, nacelle, three long blades that turn with the wind. */
export function turbineGeometry(): BufferGeometry {
  const b = new Builder();
  b.add(new CylinderGeometry(0.5, 0.95, 24, 12), at(0, 12, 0), TURBINE);
  b.add(new CylinderGeometry(1.4, 1.6, 0.5, 12), at(0, 0.1, 0), CONCRETE_DARK);
  b.add(new BoxGeometry(1.2, 1.2, 3.2), at(0, 24, 0.1), TURBINE_SHADE);
  const [hx, hy, hz] = TURBINE_HUB;
  b.add(new ConeGeometry(0.55, 1.0, 10), at(hx, hy, hz + 0.25, Math.PI / 2), TURBINE, { spin: 1 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    // A blade: a flat four-sided cone, root at the hub, tip outwards, with a red tip.
    b.add(
      new ConeGeometry(0.42, 10, 4),
      at(hx + ux * 5.4, hy + uy * 5.4, hz, 0, 0, a - Math.PI / 2, 1, 1, 0.3),
      TURBINE,
      { spin: 1 },
    );
    b.add(
      new ConeGeometry(0.1, 0.9, 4),
      at(hx + ux * 10.05, hy + uy * 10.05, hz, 0, 0, a - Math.PI / 2, 1, 1, 0.3),
      STRIPE,
      { spin: 1 },
    );
  }
  return b.build();
}
