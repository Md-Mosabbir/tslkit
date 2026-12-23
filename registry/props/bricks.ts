import { BoxGeometry, BufferGeometry } from "three/webgpu";
import { Builder, at, seeded } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const BRICKS = [C(0xb5523b), C(0xc4634a), C(0xa3462f)];

/** A pile of bricks (his Bricks): a half-built wall and a few spilled on the grass. */
export function bricksGeometry(): BufferGeometry {
  const b = new Builder();
  const r = seeded(41);
  const bw = 0.44;
  for (let row = 0; row < 5; row++) {
    const n = 6 - Math.floor(row * 1.1);
    for (let i = 0; i < n; i++) {
      const x = (i - n / 2 + 0.5) * (bw + 0.02) + (row % 2 ? bw / 2 : 0) - 0.4;
      b.add(
        new BoxGeometry(bw, 0.2, 0.22),
        at(x, 0.1 + row * 0.21, 0, 0, (r() - 0.5) * 0.05),
        BRICKS[Math.floor(r() * BRICKS.length)]!,
      );
    }
  }
  for (let i = 0; i < 6; i++) {
    b.add(
      new BoxGeometry(bw, 0.2, 0.22),
      at(0.6 + r() * 1.6, 0.1, 0.5 + r() * 1.2, (r() - 0.5) * 0.3, r() * 6, r() < 0.3 ? Math.PI / 2 : 0),
      BRICKS[i % BRICKS.length]!,
    );
  }
  return b.build();
}
