import { BoxGeometry, BufferGeometry } from "three/webgpu";
import { Builder, at } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const WOOD = C(0x9a6b45);
const WOOD_DARK = C(0x6e4a2f);
const BENCH_TOP = C(0xc9864f);
const BAND = C(0xffc32e);
const INK = C(0x222222);

/** A wooden jump ramp across the middle of the road, rising along local +z (see road.ts for its size). */
export function rampGeometry(length: number, height: number, halfWidth: number): BufferGeometry {
  const b = new Builder();
  const slope = Math.atan2(height, length);
  const deck = Math.hypot(length, height);
  const planks = 6;
  const t = 0.14;
  for (let i = 0; i < planks; i++) {
    const s = (i + 0.5) / planks;
    b.add(
      new BoxGeometry(halfWidth * 2, t, deck / planks - 0.03),
      at(0, height * s - t / 2 / Math.cos(slope), length * s, -slope),
      i % 2 ? WOOD : BENCH_TOP,
    );
  }
  // Yellow rails down both sides, the back wall and two legs.
  for (const x of [-halfWidth - 0.06, halfWidth + 0.06]) {
    b.add(new BoxGeometry(0.14, 0.22, deck), at(x, height / 2 + 0.02, length / 2, -slope), BAND);
    b.add(new BoxGeometry(0.16, height * 0.5, 0.16), at(x * 0.7, height * 0.25, length * 0.5), WOOD_DARK);
  }
  b.add(new BoxGeometry(halfWidth * 2, height, 0.14), at(0, height / 2, length - 0.07), WOOD_DARK);
  // Black and yellow stripes along the top edge, so the end shows from the road.
  for (let i = 0; i < 8; i++) {
    b.add(
      new BoxGeometry((halfWidth * 2) / 8, 0.08, 0.3),
      at(-halfWidth + (i + 0.5) * ((halfWidth * 2) / 8), height + 0.01, length - 0.2, -slope),
      i % 2 ? INK : BAND,
    );
  }
  return b.build();
}
