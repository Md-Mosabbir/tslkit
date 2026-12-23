import { BoxGeometry, BufferGeometry, IcosahedronGeometry } from "three/webgpu";
import { Builder, at, seeded } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const PETAL = C(0xffffff);
const STEM_DARK = C(0x4f7a2a);

/**
 * Glowing flowers: tall, thin stems bowing under round bulbs that glow (a
 * little by day, brightly at night), in colours picked per bulb like the
 * meadow flowers. In the spirit of the luminous plants of Over the Hill (Funselektor).
 */
export function glowFlowerGeometry(seed: number): BufferGeometry {
  const b = new Builder();
  const r = seeded(seed);
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 1.1;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const h = 0.65 + r() * 0.6;
    const lean = 0.12 + r() * 0.15;
    const tag = i + 1;
    // A stem in two pieces, the top one bent over.
    b.add(new BoxGeometry(0.03, h * 0.6, 0.03), at(x, h * 0.3, z), STEM_DARK);
    const tx = x + Math.cos(a) * lean;
    const tz = z + Math.sin(a) * lean;
    b.add(
      new BoxGeometry(0.026, h * 0.45, 0.026),
      at((x + tx) / 2, h * 0.8, (z + tz) / 2, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5),
      STEM_DARK,
    );
    b.add(new IcosahedronGeometry(0.13 + r() * 0.06, 0), at(tx, h + 0.02, tz, r(), r(), r(), 1, 1.15, 1), PETAL, {
      tag,
      glow: 1,
    });
    b.add(new BoxGeometry(0.18, 0.014, 0.07), at(x, h * 0.25, z, 0, r() * 6, 0.4), STEM_DARK);
  }
  return b.build();
}
