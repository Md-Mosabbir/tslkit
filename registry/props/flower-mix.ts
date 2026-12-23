import { BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry, OctahedronGeometry } from "three/webgpu";
import { Builder, at, seeded } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const STEM = C(0x6c8f2e);
const PETAL = C(0xffffff);
const EYE = C(0xffc93c);

/**
 * A meadow patch of flowers in every colour: each head gets its own `tag`, and
 * the shader picks a colour for it from the patch's place in the world, so no
 * two patches match. Daisy heads (a ring of petals round a yellow eye) and
 * little cups, on stems with a leaf or two.
 */
export function flowerMixGeometry(seed: number): BufferGeometry {
  const b = new Builder();
  const r = seeded(seed);
  for (let i = 0; i < 15; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 1.5;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const h = 0.34 + r() * 0.46;
    const tag = i + 1;
    const tilt = (r() - 0.5) * 0.5;
    b.add(new BoxGeometry(0.022, h, 0.022), at(x, h / 2, z, tilt * 0.3, 0, tilt * 0.3), STEM);
    if (r() < 0.55) {
      // Daisy: a five-sided flat head round an eye.
      b.add(
        new CylinderGeometry(0.13, 0.1, 0.025, 5),
        at(x, h + 0.01, z, (r() - 0.5) * 0.4, r() * 6, (r() - 0.5) * 0.4),
        PETAL,
        { tag },
      );
      b.add(new OctahedronGeometry(0.045, 0), at(x, h + 0.035, z, 0, 0, 0, 1, 0.6, 1), EYE);
    } else {
      // A cup, open to the sky.
      b.add(new ConeGeometry(0.1, 0.17, 6, 1, true), at(x, h + 0.08, z, Math.PI), PETAL, { tag });
      b.add(new OctahedronGeometry(0.03, 0), at(x, h + 0.03, z), EYE);
    }
    if (r() < 0.6) b.add(new BoxGeometry(0.11, 0.012, 0.045), at(x + 0.04, h * 0.4, z, 0, r() * 6, 0.35), STEM);
  }
  return b.build();
}
