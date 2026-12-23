import { BoxGeometry, BufferGeometry, CylinderGeometry, SphereGeometry } from "three/webgpu";
import { Builder, at } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const WOOD_DARK = C(0x6e4a2f);
const IRON = C(0x3a3a3c);
const LANTERNS = [C(0xff6b6b), C(0xffb347), C(0xffe066), C(0x7bd389), C(0x6ec6ff), C(0xc792ea)];

/** His Lanterns: a string of paper lanterns between two posts, glowing at night. */
export function lanternsGeometry(): BufferGeometry {
  const b = new Builder();
  const span = 6;
  for (const x of [-span / 2, span / 2]) b.add(new CylinderGeometry(0.07, 0.09, 3.4, 6), at(x, 1.6, 0), WOOD_DARK);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const t = (i + 1) / (n + 1);
    const x = -span / 2 + t * span;
    const y = 3.1 - Math.sin(t * Math.PI) * 0.55;
    const next = -span / 2 + ((i + 2) / (n + 1)) * span;
    if (i < n - 1) b.add(new BoxGeometry(span / (n + 1), 0.02, 0.02), at((x + next) / 2, y + 0.18, 0), IRON);
    b.add(new BoxGeometry(0.02, 0.18, 0.02), at(x, y + 0.08, 0), IRON);
    b.add(new SphereGeometry(0.16, 8, 6), at(x, y - 0.1, 0, 0, 0, 0, 1, 1.3, 1), LANTERNS[i % LANTERNS.length]!, {
      glow: 1,
    });
  }
  b.add(new BoxGeometry(span * 0.14, 0.02, 0.02), at(-span / 2 + span * 0.07, 2.98, 0), IRON);
  b.add(new BoxGeometry(span * 0.14, 0.02, 0.02), at(span / 2 - span * 0.07, 2.98, 0), IRON);
  return b.build();
}
