import { BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry } from "three/webgpu";
import { Builder, at } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const WOOD = C(0x9a6b45);
const WOOD_DARK = C(0x6e4a2f);
const WALL = C(0xf1e7d4);
const ROOF = C(0xc8553d);
const SAIL = C(0xf6efdf);

/** The hub of the windmill's sails in its own space (sails turn about local z there). */
export const WINDMILL_HUB = [0, 6.1, 1.05] as const;

/** A little windmill: a tapered round tower, a red cap, four sails that turn. */
export function windmillGeometry(): BufferGeometry {
  const b = new Builder();
  b.add(new CylinderGeometry(0.95, 1.35, 6.6, 10), at(0, 2.5, 0), WALL);
  b.add(new ConeGeometry(1.25, 1.6, 10), at(0, 6.6, 0), ROOF);
  b.add(new BoxGeometry(0.6, 1.0, 0.1), at(0, 0.5, 1.25, -0.08), WOOD_DARK);
  b.add(new BoxGeometry(0.4, 0.5, 0.1), at(0.6, 3.6, 1.06, -0.08, 0.35), WOOD_DARK);
  const [hx, hy, hz] = WINDMILL_HUB;
  b.add(new CylinderGeometry(0.22, 0.22, 0.5, 8), at(hx, hy, hz, Math.PI / 2), WOOD_DARK, { spin: 1 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    b.add(new BoxGeometry(0.1, 3.4, 0.08), at(hx + ux * 1.7, hy + uy * 1.7, hz + 0.18, 0, 0, a - Math.PI / 2), WOOD, {
      spin: 1,
    });
    // The sail sits to one side of its spar.
    const px = -uy * 0.38;
    const py = ux * 0.38;
    b.add(
      new BoxGeometry(0.62, 2.6, 0.04),
      at(hx + ux * 2.0 + px, hy + uy * 2.0 + py, hz + 0.22, 0, 0, a - Math.PI / 2),
      SAIL,
      { spin: 1 },
    );
  }
  return b.build();
}
