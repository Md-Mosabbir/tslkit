import { BoxGeometry, BufferGeometry } from "three/webgpu";
import { Builder, at } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const CRATE = C(0xd8352a);
const BAND = C(0xffc32e);

/** His explosive crates: a red stack with yellow bands, one fallen off. */
export function cratesGeometry(): BufferGeometry {
  const b = new Builder();
  const crate = (x: number, y: number, z: number, ry: number, rz = 0) => {
    b.add(new BoxGeometry(0.8, 0.8, 0.8), at(x, y, z, 0, ry, rz), CRATE, {
      top: CRATE,
    });
    b.add(new BoxGeometry(0.84, 0.14, 0.84), at(x, y + 0.2, z, 0, ry, rz), BAND);
    b.add(new BoxGeometry(0.84, 0.14, 0.84), at(x, y - 0.2, z, 0, ry, rz), BAND);
  };
  crate(0, 0.4, 0, 0.1);
  crate(0.86, 0.4, 0.1, -0.15);
  crate(0.4, 1.2, 0.05, 0.4);
  crate(-1.1, 0.35, 0.9, 0.9, 0.4);
  return b.build();
}
