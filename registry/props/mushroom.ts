import { BufferGeometry, CylinderGeometry, SphereGeometry } from "three/webgpu";
import { Builder, at, seeded } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const CAP_RED = C(0xd9483b);
const CAP_TAN = C(0xd7a86e);
const CREAM = C(0xf3e6cb);

/** Mushrooms at a tree's foot: pale stems, red or tan caps. */
export function mushroomGeometry(seed: number): BufferGeometry {
  const b = new Builder();
  const r = seeded(seed);
  const n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const d = 0.12 + r() * 0.3;
    const h = 0.12 + r() * 0.2;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    b.add(new CylinderGeometry(0.035, 0.05, h, 6), at(x, h / 2, z), CREAM);
    const cap = 0.1 + r() * 0.08;
    b.add(
      new SphereGeometry(cap, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2),
      at(x, h - 0.01, z, (r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3, 1, 0.75, 1),
      seed % 2 ? CAP_RED : CAP_TAN,
    );
  }
  return b.build();
}
