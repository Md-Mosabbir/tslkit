/**
 * A farm's wind pump: a steel tower, a wheel of many sails and a red tail, and
 * the trough it fills. After Too Close (MIT-0, spawnite/arcade), with fatter
 * legs and sails. From jeep-world. Draw with softMaterial({ hub: WIND_PUMP_HUB }).
 */
import { BoxGeometry, CylinderGeometry, Matrix4, Quaternion, Vector3, type BufferGeometry } from "three/webgpu";
import { at, type RGB } from "../lib/builder";
import { linear } from "../lib/color";
import { SoftBuilder } from "../lib/soft-builder";

/** The hub of the wind pump's wheel. */
export const WIND_PUMP_HUB = [0, 9.6, 0.5] as const;

export function windPumpGeometry(): BufferGeometry {
  const b = new SoftBuilder();
  const steel = linear(0x7f8ea0);
  const pale = linear(0xdfe8ee);
  const red = linear(0xd8352a);
  const [hx, hy, hz] = WIND_PUMP_HUB;
  const wide = (y: number) => 1.2 - (y / hy) * 1;
  /** A bar between two points. */
  const bar = (p: readonly [number, number, number], q: readonly [number, number, number], r: number, colour: RGB) => {
    const d = new Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    const long = d.length();
    const m = new Matrix4().makeRotationFromQuaternion(
      new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()),
    );
    m.setPosition((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
    b.add(new CylinderGeometry(r, r, long, 8), m, colour);
  };
  const corners = [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ] as const;
  const levels = [0, 3.4, 6.5, hy - 0.2];
  corners.forEach(([sx, sz], i) => {
    const [nx, nz] = corners[(i + 1) % 4]!;
    bar([sx * wide(-0.5), -0.5, sz * wide(-0.5)], [sx * wide(hy - 0.2), hy - 0.2, sz * wide(hy - 0.2)], 0.1, steel);
    for (let k = 0; k < 3; k++) {
      const [lo, hi] = [levels[k]!, levels[k + 1]!];
      if (k < 2) bar([sx * wide(hi), hi, sz * wide(hi)], [nx * wide(hi), hi, nz * wide(hi)], 0.06, steel);
      if (k < 2) bar([sx * wide(lo), lo, sz * wide(lo)], [nx * wide(hi), hi, nz * wide(hi)], 0.045, steel);
    }
  });
  b.add(new CylinderGeometry(0.24, 0.24, 1.5, 12), at(hx, hy, hz - 0.65, Math.PI / 2), steel);
  b.add(new CylinderGeometry(0.34, 0.34, 0.3, 14), at(hx, hy, hz + 0.1, Math.PI / 2), red, { spin: 1 });
  const sails = 12;
  for (let i = 0; i < sails; i++) {
    const a = (i / sails) * Math.PI * 2;
    // Each sail is a flat paddle, a little turned to the wind.
    const m = at(hx, hy, hz + 0.1, 0, 0, a).multiply(at(0, 1.12, 0, 0, 0.42, 0));
    b.add(new BoxGeometry(0.52, 1.35, 0.07), m, i % 3 ? pale : red, { spin: 1 });
  }
  // The tail that keeps it to the wind.
  bar([0, hy, hz - 1.2], [0, hy, hz - 2.4], 0.06, steel);
  b.add(new BoxGeometry(0.1, 1.05, 1.3), at(0, hy + 0.1, hz - 2.8), red);
  // The trough.
  b.add(new CylinderGeometry(1.05, 1.05, 1.1, 18), at(2.3, 0.15, 0.5), pale);
  b.add(new CylinderGeometry(0.92, 0.92, 0.04, 18), at(2.3, 0.71, 0.5), linear(0x3fa9c9));
  return b.build(true);
}
