import { BoxGeometry, BufferGeometry } from "three/webgpu";
import { Builder, at } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const WOOD = C(0x9a6b45);
const WOOD_DARK = C(0x6e4a2f);
const WOOD_CUT = C(0xe3c48f);

/** One 2.5 m length of rail fence along local z: two posts, two rails. */
export function fenceGeometry(): BufferGeometry {
  const b = new Builder();
  for (const z of [-1.25, 1.25])
    b.add(new BoxGeometry(0.16, 1.7, 0.16), at(0, 0.3, z, 0.04, 0, 0.03), WOOD_DARK, { top: WOOD_CUT });
  b.add(new BoxGeometry(0.08, 0.12, 2.7), at(0.04, 0.95, 0, 0, 0, 0.02), WOOD);
  b.add(new BoxGeometry(0.08, 0.12, 2.7), at(0.04, 0.5, 0, 0.03), WOOD);
  return b.build();
}
