/**
 * The Frameslice jeep: the body from jeep-body.ts, a guard over each wheel and
 * four procedural wheels (chunky tyre, rim, hub). Nose along +x, up +y.
 *
 * The game's own wheel mesh came from a model of unrecorded origin, so this
 * version builds its wheels in code instead.
 */
import {
  BufferAttribute,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardNodeMaterial,
  TorusGeometry,
  type BufferGeometry,
} from "three/webgpu";
import { attribute, uniform } from "three/tsl";
import { jeepBody, MD_WHEEL, mirroredGuard, wheelGuard, WHEEL } from "./jeep-body";

/** Glow of the head, tail and bar lamps (0 off, 1 full). */
export const jeepLamps = uniform(1);

/** Material for jeep-body geometry: rgb from `color`, glow from its alpha. */
export function jeepMaterial(): MeshStandardNodeMaterial {
  const m = new MeshStandardNodeMaterial({ roughness: 0.6, metalness: 0.05, flatShading: true });
  const c = attribute("color", "vec4");
  m.colorNode = c.rgb;
  m.emissiveNode = c.rgb.mul(c.a).mul(jeepLamps.mul(1.5));
  m.name = "jeepMaterial";
  return m;
}

const TYRE = new MeshStandardNodeMaterial({ color: 0x232327, roughness: 0.9, flatShading: true });
const RIM = new MeshStandardNodeMaterial({ color: 0x9a949a, roughness: 0.35, metalness: 0.4, flatShading: true });

/** One wheel with its axle along z. */
export function makeWheel(radius = WHEEL.r, width = 0.3): Group {
  const g = new Group();
  const tyreGeo: BufferGeometry = new TorusGeometry(radius * 0.72, radius * 0.3, 8, 18);
  const tyre = new Mesh(tyreGeo, TYRE);
  tyre.scale.z = width / (radius * 0.6);
  const rim = new Mesh(new CylinderGeometry(radius * 0.5, radius * 0.5, width * 0.8, 10), RIM);
  rim.rotation.x = Math.PI / 2;
  const hub = new Mesh(new CylinderGeometry(radius * 0.18, radius * 0.18, width, 6), TYRE);
  hub.rotation.x = Math.PI / 2;
  g.add(tyre, rim, hub);
  g.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = o.receiveShadow = true;
  });
  return g;
}

export interface Jeep {
  root: Group;
  /** The four wheel holders, front left/right then rear left/right. Turn `.rotation.y` on the front ones to steer. */
  wheels: Group[];
  /** Spin every wheel by this angle (radians) to roll. */
  roll(angle: number): void;
}

export function makeJeep(): Jeep {
  const root = new Group();
  root.name = "jeep";
  const mat = jeepMaterial();
  // The spare on the tailgate, sized like the game's wheel (jeepBody scales it up) and painted tyre-dark.
  const spare = new TorusGeometry(MD_WHEEL.r * 0.72, MD_WHEEL.r * 0.3, 8, 18).toNonIndexed();
  const n = spare.getAttribute("position").count;
  spare.setAttribute(
    "color",
    new BufferAttribute(
      new Float32Array(n * 4).map((_, i) => (i % 4 === 3 ? 0 : 0.016)),
      4,
    ),
  );
  const body = new Mesh(jeepBody(spare), mat);
  body.castShadow = body.receiveShadow = true;
  root.add(body);
  const guard = wheelGuard();
  const guardL = mirroredGuard();
  const wheels: Group[] = [];
  const spinners: Group[] = [];
  for (const [x, z] of [
    [WHEEL.x, WHEEL.z],
    [WHEEL.x, -WHEEL.z],
    [-WHEEL.x, WHEEL.z],
    [-WHEEL.x, -WHEEL.z],
  ] as const) {
    const holder = new Group();
    holder.position.set(x, WHEEL.y, z);
    const w = makeWheel();
    holder.add(w);
    const gm = new Mesh(z >= 0 ? guard : guardL, mat);
    gm.castShadow = true;
    holder.add(gm);
    root.add(holder);
    wheels.push(holder);
    spinners.push(w);
  }
  // Sit the tyres on y = 0.
  root.position.y = -WHEEL.y + WHEEL.r;
  const wrap = new Group();
  wrap.add(root);
  return {
    root: wrap,
    wheels,
    roll(angle) {
      for (const s of spinners) s.rotation.z = -angle;
    },
  };
}
