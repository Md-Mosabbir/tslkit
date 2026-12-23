import { BoxGeometry, BufferGeometry, CylinderGeometry, DodecahedronGeometry, IcosahedronGeometry } from "three/webgpu";
import { Builder, at } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const WOOD = C(0x9a6b45);
const WOOD_DARK = C(0x6e4a2f);
const WOOD_CUT = C(0xe3c48f);
const STONE = C(0xb3a898);
const STONE_DARK = C(0x9a9184);
const TENT = C(0xe8743f);
const TENT_DOOR = C(0x8c3d22);
const EMBER = C(0xff9a3c);

/** An empty campsite: a tent, a ring of stones round glowing embers, firewood, a crate. */
export function campGeometry(): BufferGeometry {
  const b = new Builder();
  // Tent: a triangular prism along z, a flat side down.
  b.add(new CylinderGeometry(1.3, 1.3, 2.6, 3), at(0, 0.62, 0, Math.PI / 2, 0, Math.PI / 2), TENT, { top: TENT });
  b.add(new CylinderGeometry(0.5, 0.5, 0.02, 3), at(0, 0.3, 1.31, Math.PI / 2, 0, Math.PI / 2), TENT_DOOR);
  b.add(new BoxGeometry(0.06, 0.06, 3.2), at(0, 1.27, 0), WOOD_DARK);
  // Fire ring.
  const fx = 0.4;
  const fz = 3.2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.add(
      new DodecahedronGeometry(0.2, 0),
      at(fx + Math.cos(a) * 0.7, 0.08, fz + Math.sin(a) * 0.7, a, a * 2, 0, 1, 0.75, 1),
      i % 2 ? STONE : STONE_DARK,
    );
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    b.add(
      new CylinderGeometry(0.06, 0.07, 0.9, 5),
      at(fx + Math.cos(a) * 0.15, 0.2, fz + Math.sin(a) * 0.15, 0, -a, 1.1),
      WOOD_DARK,
    );
  }
  b.add(new IcosahedronGeometry(0.28, 0), at(fx, 0.12, fz, 0, 0, 0, 1, 0.6, 1), EMBER, { glow: 1 });
  // Firewood stack and a crate.
  for (let i = 0; i < 5; i++)
    b.add(
      new CylinderGeometry(0.11, 0.11, 1.1, 6),
      at(-1.9, 0.12 + (i > 2 ? 0.2 : 0), 1.4 + (i % 3) * 0.23 + (i > 2 ? 0.11 : 0), Math.PI / 2, 0, 0),
      WOOD,
      { top: WOOD_CUT },
    );
  b.add(new BoxGeometry(0.7, 0.6, 0.7), at(2.0, 0.3, 1.6, 0, 0.4, 0), WOOD, {
    top: WOOD_CUT,
  });
  return b.build();
}
