import { BoxGeometry, BufferGeometry, IcosahedronGeometry } from "three/webgpu";
import { Builder, at, seeded } from "../lib/builder";
import type { RGB } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const STEM = C(0x6c8f2e);

/** A patch of small flowers in two colours, on stems (Bruno's are white; these add colour). */
export function flowerPatchGeometry(seed: number, colours: readonly RGB[]): BufferGeometry {
  const b = new Builder();
  const r = seeded(seed);
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 1.3;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const h = 0.3 + r() * 0.32;
    b.add(new BoxGeometry(0.025, h, 0.025), at(x, h / 2, z), STEM);
    b.add(
      new IcosahedronGeometry(0.1, 0),
      at(x, h + 0.02, z, r(), r(), r(), 1, 0.55, 1),
      colours[i % colours.length]!,
      { top: colours[i % colours.length] },
    );
    if (r() < 0.5) b.add(new BoxGeometry(0.12, 0.015, 0.05), at(x, h * 0.45, z, 0, r() * 6, 0.3), STEM);
  }
  return b.build();
}

/** Two-colour palettes for flowerPatchGeometry. */
export const FLOWER_PALETTES = {
  pink: [C(0xff8fb3), C(0xffc2d4)],
  gold: [C(0xffd23f), C(0xff9f43)],
  lilac: [C(0xb48cff), C(0xffffff)],
} as const;
