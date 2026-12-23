/**
 * A tall feather banner on a pole, like the flags at a race start: a cloth
 * strip that ripples in the wind (a travelling wave in the vertex shader,
 * stronger towards the free edge), painted with your text along its length.
 * Original to tslkit; the wave follows the wind direction of Bruno Simon's
 * Wind.js (0.6π).
 */
import {
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardNodeMaterial,
  PlaneGeometry,
  SphereGeometry,
} from "three/webgpu";
import { positionLocal, sin, texture, time, uniform, uv, vec3 } from "three/tsl";
import { paintText } from "../lib/paint";

export interface BannerOptions {
  height?: number;
  width?: number;
  background?: string;
  ink?: string;
  /** How hard the cloth flaps, 0..1. */
  wind?: number;
}

export function makeBanner(text = "GO", o: BannerOptions = {}) {
  const H = o.height ?? 4;
  const W = o.width ?? 1;
  const group = new Group();
  group.name = "banner";

  const pole = new Mesh(
    new CylinderGeometry(0.05, 0.06, H + 0.6, 10),
    new MeshStandardNodeMaterial({ color: 0x3a3a3c, roughness: 0.5, metalness: 0.4 }),
  );
  pole.position.y = (H + 0.6) / 2;
  const knob = new Mesh(
    new SphereGeometry(0.09, 12, 8),
    new MeshStandardNodeMaterial({ color: 0xffc32e, roughness: 0.4 }),
  );
  knob.position.y = H + 0.65;
  pole.castShadow = knob.castShadow = true;

  // Text runs up the strip: paint it wide, then turn the uv a quarter.
  const map = paintText(text, {
    width: 1024,
    height: Math.round((1024 * W) / (H * 0.9)),
    background: o.background ?? "#d8352a",
    ink: o.ink ?? "#fbf7ef",
  });
  const strength = uniform(o.wind ?? 0.6);
  const m = new MeshStandardNodeMaterial({ side: DoubleSide, roughness: 0.9 });
  const u = uv();
  m.colorNode = texture(map, vec3(u.y, u.x.oneMinus(), 0).xy);
  // Free edge (x = W) flaps most; the wave travels outwards from the pole.
  const along = positionLocal.x.div(W);
  const wave = sin(positionLocal.x.mul(3).sub(time.mul(5))).add(
    sin(positionLocal.y.mul(1.3).sub(time.mul(3.1))).mul(0.4),
  );
  m.positionNode = positionLocal.add(vec3(0, 0, wave.mul(along).mul(strength).mul(0.18)));
  m.name = "bannerCloth";
  const geo = new PlaneGeometry(W, H * 0.9, 16, 24);
  geo.translate(W / 2 + 0.05, H * 0.55, 0);
  const cloth = new Mesh(geo, m);
  cloth.castShadow = true;

  group.add(pole, knob, cloth);
  return { group, cloth, map, strength };
}
