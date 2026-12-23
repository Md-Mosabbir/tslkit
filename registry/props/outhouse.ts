import { BoxGeometry, BufferGeometry, TorusGeometry } from "three/webgpu";
import { Builder, at } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const WOOD = C(0x9a6b45);
const WOOD_DARK = C(0x6e4a2f);
const WOOD_CUT = C(0xe3c48f);
const IRON = C(0x3a3a3c);
const ROOF = C(0xc8553d);
const MOON = C(0xffe28a);

/** His Toilet area's joke: a lone wooden outhouse with a moon cut in the door. */
export function outhouseGeometry(): BufferGeometry {
  const b = new Builder();
  b.add(new BoxGeometry(1.2, 2.1, 1.2), at(0, 1.05, 0), WOOD, {
    top: WOOD_CUT,
  });
  b.add(new BoxGeometry(1.5, 0.1, 1.5), at(0, 2.22, 0, 0.12), ROOF);
  b.add(new BoxGeometry(0.8, 1.7, 0.05), at(0, 0.9, 0.62), WOOD_DARK);
  b.add(new TorusGeometry(0.11, 0.035, 4, 10, Math.PI * 1.3), at(0, 1.5, 0.65, 0, 0, 0.6), MOON, { glow: 1 });
  b.add(new BoxGeometry(0.06, 0.06, 0.08), at(0.3, 0.95, 0.66), IRON);
  return b.build();
}
