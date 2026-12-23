import { BoxGeometry, BufferGeometry, CylinderGeometry } from "three/webgpu";
import { Builder, at, seeded } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const WOOD = C(0x9a6b45);
const WOOD_DARK = C(0x6e4a2f);
const WOOD_CUT = C(0xe3c48f);
const WHITE = C(0xfbf7ef);
const AWNING = C(0xe2483d);
const COOKIE = C(0xc98c4a);
const CHIP = C(0x4a2c1d);

/** His Cookie area: a little stand with a striped awning and a giant cookie on top. */
export function standGeometry(): BufferGeometry {
  const b = new Builder();
  b.add(new BoxGeometry(2.2, 1.0, 1.0), at(0, 0.5, 0), WOOD, { top: WOOD_CUT });
  b.add(new BoxGeometry(2.3, 0.08, 1.1), at(0, 1.02, 0), WOOD_DARK);
  for (const x of [-1.05, 1.05]) b.add(new BoxGeometry(0.1, 2.4, 0.1), at(x, 1.2, -0.45), WOOD_DARK);
  for (let i = 0; i < 6; i++)
    b.add(
      new BoxGeometry(2.4 / 6, 0.06, 1.4),
      at(-1.2 + (i + 0.5) * (2.4 / 6), 2.35, 0.15, 0.28),
      i % 2 ? WHITE : AWNING,
    );
  // The sign: a giant cookie with chips.
  b.add(new CylinderGeometry(0.55, 0.55, 0.12, 12), at(0, 3.0, -0.45, Math.PI / 2), COOKIE, { top: COOKIE });
  const r = seeded(5);
  for (let i = 0; i < 7; i++) {
    const a = r() * Math.PI * 2;
    const d = r() * 0.4;
    b.add(new BoxGeometry(0.08, 0.08, 0.05), at(Math.cos(a) * d, 3.0 + Math.sin(a) * d, -0.38, 0, 0, a), CHIP);
  }
  // A plate of cookies on the counter.
  for (let i = 0; i < 4; i++)
    b.add(new CylinderGeometry(0.11, 0.11, 0.04, 8), at(-0.5 + i * 0.3, 1.1 + (i === 1 ? 0.04 : 0), 0.1), COOKIE);
  return b.build();
}
