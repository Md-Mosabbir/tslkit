/**
 * A hot-air balloon in coral, cream and gold, with a basket, a burner and a
 * banner under it that you paint your own words on, one text each way. Call
 * `update(t)` to let it sway. From jeep-world.
 */
import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardNodeMaterial,
  PlaneGeometry,
  Vector2,
  type BufferGeometry,
} from "three/webgpu";
import { texture, uv } from "three/tsl";
import { at } from "../lib/builder";
import { linear } from "../lib/color";
import { paintText, type PaintOptions } from "../lib/paint";
import { SoftBuilder } from "../lib/soft-builder";
import { softMaterial } from "../lib/soft-material";

/** Width and height of the banner, and how far its middle hangs under the bag (m). */
const BANNER = { width: 11, height: 5.5, y: -6.2 };

/** Half widths of the bag from its mouth to its crown. */
const BAG: readonly (readonly [number, number])[] = [
  [1.3, 0],
  [2.2, 1.4],
  [4.1, 4.2],
  [5.7, 7.2],
  [6.4, 10],
  [6.1, 12.6],
  [4.8, 14.8],
  [2.8, 16.1],
  [0, 16.6],
];

/** The bag, basket and banner poles. The bag's mouth is at y = 0; it hangs down to about -10 and up to 16.6. */
export function balloonGeometry(): BufferGeometry {
  const b = new SoftBuilder();
  const gores = 20;
  const colours = [0xff6f59, 0xfff1d6, 0xffc145, 0xfff1d6];
  const line = BAG.map(([r, y]) => new Vector2(r, y));
  for (let i = 0; i < gores; i++)
    b.add(
      new LatheGeometry(line, 2, (i / gores) * Math.PI * 2, (Math.PI * 2) / gores),
      at(0, 0, 0),
      linear(colours[i % 4]!),
    );
  b.add(new CylinderGeometry(6.52, 6.52, 0.9, 40, 1, true), at(0, 10, 0), linear(0x5b3a78));
  const rope = linear(0x7a5238);
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      b.add(new CylinderGeometry(0.05, 0.05, 2.6, 5), at(x * 0.95, -1.1, z * 0.95, z * -0.1, 0, x * 0.1), rope);
  b.add(new BoxGeometry(2, 1.4, 2), at(0, -3, 0), linear(0xc98d4f), { top: linear(0x6e4a2f) });
  for (const y of [-2.35, -3.65]) b.add(new BoxGeometry(2.2, 0.2, 2.2), at(0, y, 0), rope);
  b.add(new CylinderGeometry(0.34, 0.22, 0.5, 10), at(0, -0.9, 0), linear(0xffd27a), { glow: 1 });
  // The banner's ropes and its two poles.
  for (const y of [BANNER.y + BANNER.height / 2 + 0.1, BANNER.y - BANNER.height / 2 - 0.1])
    b.add(new CylinderGeometry(0.12, 0.12, BANNER.width + 0.8, 8), at(0, y - 1, 0, 0, 0, Math.PI / 2), rope);
  for (const x of [-1, 1]) b.add(new CylinderGeometry(0.04, 0.04, 3.2, 5), at(x * 2.6, -4.1, 0, 0, 0, x * 1.15), rope);
  return b.build();
}

export function makeBalloon(
  front: string | string[] = "HELLO",
  back: string | string[] = front,
  paint: PaintOptions = {},
) {
  const group = new Group();
  group.name = "balloon";
  // Everything that sways; the group is yours to place.
  const sway = new Group();
  group.add(sway);
  const bag = new Mesh(balloonGeometry(), softMaterial());
  bag.castShadow = bag.receiveShadow = true;
  sway.add(bag);
  for (const [text, yaw] of [
    [front, 0],
    [back, Math.PI],
  ] as const) {
    const m = new MeshStandardNodeMaterial({ roughness: 0.9 });
    const map = texture(
      paintText(text, { width: 1024, height: 512, background: "#fff1d6", ink: "#5b3a78", border: "#ff6f59", ...paint }),
      uv(),
    );
    m.colorNode = map;
    m.emissiveNode = map.rgb.mul(0.15);
    const face = new Mesh(new PlaneGeometry(BANNER.width, BANNER.height), m);
    face.position.set(0, BANNER.y - 1, yaw ? -0.05 : 0.05);
    face.rotation.y = yaw;
    sway.add(face);
  }
  const update = (t: number) => {
    sway.position.y = 1.6 * Math.sin(t * 0.32);
    sway.rotation.set(0.02 * Math.sin(t * 0.5), 0.22 * Math.sin(t * 0.11), 0.025 * Math.sin(t * 0.43));
  };
  return { group, bag, update };
}
