import { BoxGeometry, BufferGeometry, CylinderGeometry, SphereGeometry } from "three/webgpu";
import { Builder, at } from "../lib/builder";
import { linear } from "../lib/color";

const C = (hex: number) => linear(hex);

const PIN = C(0xf7f3ea);
const PIN_BAND = C(0xd8352a);
const BALL = C(0x3b4cc0);
const LANE = C(0xe8d5a8);

/** A bowling set (his Bowling area): ten pins in their triangle and a ball rolling up. */
export function bowlingGeometry(): BufferGeometry {
  const b = new Builder();
  const pin = (x: number, z: number) => {
    b.add(new CylinderGeometry(0.07, 0.11, 0.42, 8), at(x, 0.21, z), PIN);
    b.add(new SphereGeometry(0.1, 8, 6), at(x, 0.5, z), PIN);
    b.add(new CylinderGeometry(0.075, 0.075, 0.06, 8), at(x, 0.36, z), PIN_BAND);
  };
  for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) pin((i - row / 2) * 0.32, row * 0.3);
  b.add(new SphereGeometry(0.28, 12, 8), at(0.2, 0.28, -2.4), BALL);
  // A pale lane under them.
  b.add(new BoxGeometry(1.6, 0.04, 4.4), at(0, 0.0, -0.9), LANE);
  return b.build();
}
