/**
 * Wooden power poles with teal insulators, and wires that hang between them.
 * Give it the places of the poles. One draw for the poles and one for the
 * wires: a wire is one hanging shape, a metre long, stretched and slanted from
 * pole to pole. The idea and the pole's outline are from Too Close (MIT-0,
 * spawnite/arcade), thicker and with coloured caps. From jeep-world.
 */
import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Vector3,
  type BufferGeometry,
} from "three/webgpu";
import { at } from "../lib/builder";
import { linear } from "../lib/color";
import { SoftBuilder } from "../lib/soft-builder";
import { softMaterial } from "../lib/soft-material";

/** Where the wires hang: across the pole, and up. */
const HOOKS = [
  [-1.25, 8.42],
  [0, 9.05],
  [1.25, 8.42],
] as const;
const SAG = 1.1;

export function poleGeometry(): BufferGeometry {
  const b = new SoftBuilder();
  const wood = linear(0x7d5a42);
  const dark = linear(0x5b4030);
  b.add(new CylinderGeometry(0.17, 0.24, 10.4, 12), at(0, 4, 0), wood, { top: linear(0xe3c48f) });
  b.add(new BoxGeometry(3, 0.24, 0.22), at(0, 8.1, 0), dark);
  for (const s of [-1, 1]) b.add(new BoxGeometry(1.15, 0.12, 0.12), at(s * 0.55, 7.75, 0, 0, 0, s * 0.7), dark);
  for (const [x, y] of HOOKS) b.add(new CylinderGeometry(0.09, 0.13, 0.28, 10), at(x, y - 0.1, 0), linear(0x3fb0a8));
  b.add(new CylinderGeometry(0.3, 0.3, 0.95, 14), at(0.42, 6.7, 0), linear(0x9fb4c4));
  return b.build(true);
}

/** Along z from 0 to 1, hanging by SAG in the middle. Flat ribbons crossed, so it shows from every side. */
function wireGeometry(): BufferGeometry {
  const b = new SoftBuilder();
  const n = 8;
  const drop = (t: number) => -4 * SAG * t * (1 - t);
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [i / n, (i + 1) / n];
    // A slanted bar from one point of the curve to the next.
    const shear = new Matrix4().set(
      1,
      0,
      0,
      0,
      0,
      1,
      (drop(t1) - drop(t0)) * n,
      (drop(t0) + drop(t1)) / 2,
      0,
      0,
      1,
      (t0 + t1) / 2,
      0,
      0,
      0,
      1,
    );
    b.add(new BoxGeometry(0.05, 0.05, 1 / n), shear, linear(0x2b2a33));
  }
  return b.build();
}

const _m = new Matrix4();
const _a = new Vector3();
const _b = new Vector3();

/** Poles at these places (x, y of the ground, z), wired one to the next. */
export function makePowerLine(places: readonly (readonly [number, number, number])[]): Group {
  const group = new Group();
  group.name = "powerLine";
  const material = softMaterial();
  const poles = new InstancedMesh(poleGeometry(), material, places.length);
  const wires = new InstancedMesh(wireGeometry(), material, Math.max(1, places.length - 1) * HOOKS.length);
  // Each pole looks along the line, half way between the wire that comes and the one that goes.
  const yaws = places.map((_, i) => {
    const [p, q] = [places[Math.max(0, i - 1)]!, places[Math.min(places.length - 1, i + 1)]!];
    return Math.atan2(q[0] - p[0], q[2] - p[2]);
  });
  const hook = (i: number, k: number, into: Vector3) => {
    const [[x, y, z], [hx, hy], a] = [places[i]!, HOOKS[k]!, yaws[i]!];
    return into.set(x + Math.cos(a) * hx, y + hy, z - Math.sin(a) * hx);
  };
  let n = 0;
  places.forEach(([x, y, z], i) => {
    poles.setMatrixAt(i, _m.makeRotationY(yaws[i]!).setPosition(x, y, z));
    if (i + 1 >= places.length) return;
    HOOKS.forEach((_, k) => {
      hook(i, k, _a);
      hook(i + 1, k, _b).sub(_a);
      const flat = Math.hypot(_b.x, _b.z) || 1;
      wires.setMatrixAt(
        n++,
        _m.set(_b.z / flat, 0, _b.x, _a.x, 0, 1, _b.y, _a.y, -_b.x / flat, 0, _b.z, _a.z, 0, 0, 0, 1),
      );
    });
  });
  wires.count = n;
  poles.castShadow = poles.receiveShadow = true;
  group.add(poles, wires);
  return group;
}
