import { BufferGeometry, CylinderGeometry } from "three/webgpu";
import { Builder, at, seeded } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const BASALT = [C(0x555b68), C(0x5f6573), C(0x4c5260)];
const BASALT_TOP = C(0xa6a8b0);
const MOSS = C(0x8f9d45);

/** Basalt: hexagonal columns on a hex grid, tallest in the middle, stepping down. */
export function basaltGeometry(seed: number): BufferGeometry {
  const r = seeded(seed);
  const b = new Builder();
  const rad = 0.52;
  const w = rad * Math.sqrt(3); // flat-to-flat spacing
  const R = 3;
  for (let q = -R; q <= R; q++) {
    for (let s = -R; s <= R; s++) {
      const t = -q - s;
      const ring = Math.max(Math.abs(q), Math.abs(s), Math.abs(t));
      if (ring > R) continue;
      if (ring === R && r() < 0.45) continue;
      const x = w * (q + s / 2);
      const z = s * w * (Math.sqrt(3) / 2);
      const k = 1 - ring / (R + 0.6);
      const h = 0.35 + 3.4 * k * k * (0.8 + 0.4 * r());
      const below = 1.2;
      const side = BASALT[Math.floor(r() * BASALT.length)]!;
      const top = r() < 0.18 ? MOSS : BASALT_TOP;
      const rr = rad * (0.93 + 0.05 * r());
      // A few columns broken in two, with a thin gap.
      if (h > 1.6 && r() < 0.25) {
        const cut = h * (0.45 + 0.2 * r());
        b.add(
          new CylinderGeometry(rr, rr, cut + below, 6),
          at(x, (cut - below) / 2, z, 0, Math.PI / 6 + r() * 0.1),
          side,
          { top: BASALT_TOP },
        );
        b.add(
          new CylinderGeometry(rr * 0.97, rr * 0.97, h - cut - 0.05, 6),
          at(x, cut + 0.05 + (h - cut - 0.05) / 2, z, (r() - 0.5) * 0.06, Math.PI / 6 + r() * 0.2, (r() - 0.5) * 0.06),
          side,
          { top },
        );
      } else {
        b.add(
          new CylinderGeometry(rr, rr, h + below, 6),
          at(x, (h - below) / 2, z, 0, Math.PI / 6 + (r() - 0.5) * 0.12),
          side,
          { top },
        );
      }
    }
  }
  return b.build();
}
