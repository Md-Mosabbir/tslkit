import { BoxGeometry, BufferGeometry, CylinderGeometry } from "three/webgpu";
import { Builder, at } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const WOOD_DARK = C(0x6e4a2f);
const WOOD_CUT = C(0xe3c48f);

/** A tree stump with a few roots and a pale top. */
export function stumpGeometry(): BufferGeometry {
  const b = new Builder();
  b.add(new CylinderGeometry(0.38, 0.48, 1.0, 8), at(0, 0.05, 0), WOOD_DARK, {
    top: WOOD_CUT,
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    b.add(
      new BoxGeometry(0.16, 0.2, 0.6),
      at(Math.cos(a) * 0.45, -0.02, Math.sin(a) * 0.45, 0, -a + Math.PI / 2, 0.25),
      WOOD_DARK,
    );
  }
  return b.build();
}
