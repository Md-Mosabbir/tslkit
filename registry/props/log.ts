import { BufferGeometry, CylinderGeometry } from "three/webgpu";
import { Builder, at } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const WOOD_DARK = C(0x6e4a2f);
const WOOD_CUT = C(0xe3c48f);

/** A fallen log lying along x, with pale cut ends, and a short branch stub. */
export function logGeometry(): BufferGeometry {
  const b = new Builder();
  const g = new CylinderGeometry(0.28, 0.32, 2.6, 7);
  b.add(g, at(0, 0.22, 0, 0, 0, Math.PI / 2), WOOD_DARK, { top: WOOD_CUT });
  // The cut faces point along x after the turn; paint them by hand.
  b.add(new CylinderGeometry(0.27, 0.27, 0.02, 7), at(1.3, 0.22, 0, 0, 0, Math.PI / 2), WOOD_CUT);
  b.add(new CylinderGeometry(0.31, 0.31, 0.02, 7), at(-1.3, 0.22, 0, 0, 0, Math.PI / 2), WOOD_CUT);
  b.add(new CylinderGeometry(0.05, 0.08, 0.5, 5), at(0.3, 0.55, 0.1, 0.5, 0, -0.3), WOOD_DARK);
  return b.build();
}
