import { BoxGeometry, BufferGeometry } from "three/webgpu";
import { Builder, at } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const IRON = C(0x3a3a3c);
const BENCH = C(0xb5703f);
const BENCH_TOP = C(0xc9864f);

/** A park bench (his Benches): slatted seat and back on dark iron legs. */
export function benchGeometry(): BufferGeometry {
  const b = new Builder();
  for (const x of [-0.85, 0.85]) {
    b.add(new BoxGeometry(0.08, 0.48, 0.5), at(x, 0.24, 0), IRON);
    b.add(new BoxGeometry(0.08, 0.6, 0.08), at(x, 0.72, -0.24, -0.2), IRON);
  }
  for (let i = 0; i < 3; i++)
    b.add(new BoxGeometry(2.0, 0.05, 0.13), at(0, 0.5, -0.17 + i * 0.16), BENCH, { top: BENCH_TOP });
  for (let i = 0; i < 2; i++)
    b.add(new BoxGeometry(2.0, 0.13, 0.05), at(0, 0.72 + i * 0.2, -0.27 - i * 0.04, -0.2), BENCH);
  return b.build();
}
