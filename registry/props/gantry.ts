import { BoxGeometry, BufferGeometry, CylinderGeometry, TorusGeometry } from "three/webgpu";
import { Builder, at } from "../lib/builder";
import type { RGB } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const BAND = C(0xffc32e);
const STRIPE = C(0xd8352a);
const CONCRETE_DARK = C(0x9d978c);
const STEEL = C(0x6d7178);
const SIGN = C(0xfbf7ef);
const INK = C(0x222222);

/** Seven-segment digit made of boxes, facing local -z (towards a driver coming along +z). */
function digit(b: Builder, d: number, cx: number, cy: number, z: number, h: number, colour: RGB): void {
  const segs: Record<number, string> = { 0: "abcdef", 6: "acdefg" };
  const w = h * 0.55;
  const t = h * 0.14;
  // Seen from -z, the driver's right is -x.
  const right = -1;
  const parts: Record<string, [number, number, number, number]> = {
    a: [0, h / 2, w, t],
    d: [0, -h / 2, w, t],
    g: [0, 0, w, t],
    b: [(right * w) / 2, h / 4, t, h / 2],
    c: [(right * w) / 2, -h / 4, t, h / 2],
    f: [(-right * w) / 2, h / 4, t, h / 2],
    e: [(-right * w) / 2, -h / 4, t, h / 2],
  };
  for (const ch of segs[d] ?? "") {
    const [x, y, sw, sh] = parts[ch]!;
    b.add(new BoxGeometry(sw, sh, 0.03), at(cx + x, cy + y, z), colour);
  }
}

/** Where the camera housing hangs on a gantry, in its own space (for the flash). */
export const SPEEDCAM_LENS = [-1.4, 5.45, -0.55] as const;

/** A speed camera gantry over the road: two posts, a beam, a camera box and a 60 sign. */
export function gantryGeometry(): BufferGeometry {
  const b = new Builder();
  for (const x of [-5.8, 5.8]) {
    b.add(new CylinderGeometry(0.16, 0.22, 6.4, 8), at(x, 3.2, 0), STEEL);
    b.add(new CylinderGeometry(0.45, 0.5, 0.3, 8), at(x, 0.1, 0), CONCRETE_DARK);
  }
  b.add(new BoxGeometry(12, 0.4, 0.4), at(0, 6.1, 0), STEEL);
  // The camera: a box hanging under the beam, lens towards oncoming cars.
  b.add(new BoxGeometry(0.1, 0.35, 0.1), at(SPEEDCAM_LENS[0], 5.75, 0), STEEL);
  b.add(new BoxGeometry(0.55, 0.45, 0.95), at(SPEEDCAM_LENS[0], SPEEDCAM_LENS[1], -0.1), BAND);
  b.add(
    new CylinderGeometry(0.14, 0.14, 0.12, 10),
    at(SPEEDCAM_LENS[0], SPEEDCAM_LENS[1], SPEEDCAM_LENS[2] - 0.04, Math.PI / 2),
    INK,
  );
  // The 60 sign on the beam, facing the driver.
  const sx = 2.2;
  const sy = 6.1;
  b.add(new CylinderGeometry(0.62, 0.62, 0.06, 20), at(sx, sy, -0.24, Math.PI / 2), SIGN);
  b.add(new TorusGeometry(0.54, 0.07, 4, 24), at(sx, sy, -0.29), STRIPE);
  digit(b, 6, sx + 0.17, sy, -0.29, 0.42, INK);
  digit(b, 0, sx - 0.17, sy, -0.29, 0.42, INK);
  return b.build();
}
