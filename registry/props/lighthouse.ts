import {
  BoxGeometry,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  SphereGeometry,
} from "three/webgpu";
import { Builder, at, seeded } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const WOOD_DARK = C(0x6e4a2f);
const STONE = C(0xb3a898);
const STONE_DARK = C(0x9a9184);
const LAMP = C(0xffd27a);
const IRON = C(0x3a3a3c);
const WHITE = C(0xfbf7ef);
const STRIPE = C(0xd8352a);

/** Height of a lighthouse's lantern above its base, for the beam. */
export const LANTERN_Y = 13.2;

/** A lighthouse: red and white bands on a rocky base, a lantern that lights up at night. */
export function lighthouseGeometry(): BufferGeometry {
  const b = new Builder();
  const r = seeded(41);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + r();
    b.add(
      new DodecahedronGeometry(0.9 + r() * 0.6, 0),
      at(Math.cos(a) * 2.3, 0.3, Math.sin(a) * 2.3, r(), r(), r()),
      STONE,
      { top: STONE_DARK },
    );
  }
  const bands = 4;
  for (let i = 0; i < bands; i++) {
    const r0 = 1.75 - (i / bands) * 0.6;
    const r1 = 1.75 - ((i + 1) / bands) * 0.6;
    b.add(new CylinderGeometry(r1, r0, 3, 14), at(0, 1.5 + i * 3, 0), i % 2 ? WHITE : STRIPE);
  }
  b.add(new BoxGeometry(0.8, 1.5, 0.2), at(0, 0.75, 1.72), WOOD_DARK);
  b.add(new CylinderGeometry(1.6, 1.6, 0.25, 14), at(0, 12.2, 0), IRON);
  b.add(new CylinderGeometry(0.85, 0.85, 1.5, 10), at(0, LANTERN_Y, 0), LAMP, {
    glow: 1,
  });
  b.add(new ConeGeometry(1.15, 1.2, 14), at(0, 14.5, 0), STRIPE);
  b.add(new SphereGeometry(0.18, 8, 6), at(0, 15.2, 0), IRON);
  return b.build();
}
