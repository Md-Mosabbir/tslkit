import { BoxGeometry, BufferGeometry } from "three/webgpu";
import { Builder, at, seeded } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const MOSS = C(0x8f9d45);
const STONE = C(0xb3a898);
const STONE_DARK = C(0x9a9184);

/** Standing stones: two uprights with a lintel, and three more in a broken ring. */
export function stonesGeometry(): BufferGeometry {
  const b = new Builder();
  const r = seeded(77);
  b.add(new BoxGeometry(0.8, 3.4, 0.6), at(-0.9, 1.2, 0, 0, 0, 0.03), STONE, {
    top: MOSS,
  });
  b.add(new BoxGeometry(0.8, 3.2, 0.6), at(0.9, 1.1, 0, 0, 0, -0.02), STONE, {
    top: MOSS,
  });
  b.add(new BoxGeometry(2.9, 0.6, 0.7), at(0, 3.0, 0, 0, 0.03, 0.02), STONE_DARK, { top: MOSS });
  for (let i = 0; i < 3; i++) {
    const a = 1.2 + i * 1.3;
    const h = 1.6 + r() * 1.4;
    b.add(
      new BoxGeometry(0.7, h, 0.5),
      at(Math.cos(a) * 4, h / 2 - 0.6, Math.sin(a) * 4, (r() - 0.5) * 0.2, -a, (r() - 0.5) * 0.25),
      i % 2 ? STONE_DARK : STONE,
      { top: MOSS },
    );
  }
  // One fallen.
  b.add(new BoxGeometry(2.2, 0.55, 0.6), at(-3.4, 0.15, -2.2, 0, 0.7, 0.05), STONE_DARK, { top: MOSS });
  return b.build();
}
