/**
 * A big painted roadside board on two wooden posts, with a frame and a
 * little roof plank, like the boards beside Frameslice's road (scene/
 * boards.ts). Paint any text on it, or pass your own texture. The face is
 * faintly lit at night so it still reads (`glow`).
 */
import { BoxGeometry, Group, Mesh, MeshStandardNodeMaterial, PlaneGeometry, type Texture } from "three/webgpu";
import { texture, uniform, uv } from "three/tsl";
import { Builder, at } from "../lib/builder";
import { linear } from "../lib/color";
import { kitMaterial } from "../lib/kit-material";
import { paintText, type PaintOptions } from "../lib/paint";

const WOOD = linear(0x9a6b45);
const DARK = linear(0x6e4a2f);
const CUT = linear(0xe3c48f);

export interface BillboardOptions extends PaintOptions {
  /** Face width and height in metres (2:1 by default). */
  faceWidth?: number;
  faceHeight?: number;
  /** Height of the face's centre. */
  faceY?: number;
  /** Your own picture for the face; `text` is ignored when given. */
  map?: Texture;
}

export function makeBillboard(text: string | string[] = "tslkit", o: BillboardOptions = {}) {
  const W = o.faceWidth ?? 6;
  const H = o.faceHeight ?? 3;
  const Y = o.faceY ?? 3.6;
  const b = new Builder();
  for (const x of [-W * 0.37, W * 0.37])
    b.add(new BoxGeometry(0.32, Y + 3, 0.32), at(x, (Y + 3) / 2 - 1.6, -0.36), DARK, { top: CUT });
  b.add(new BoxGeometry(W + 0.5, H + 0.5, 0.24), at(0, Y, -0.13), WOOD, { top: CUT });
  b.add(new BoxGeometry(W + 0.9, 0.16, 0.7), at(0, Y + H / 2 + 0.35, 0.05, 0.25), DARK, { top: WOOD });
  const frame = new Mesh(b.build(), kitMaterial());
  frame.castShadow = frame.receiveShadow = true;

  const map = o.map ?? paintText(text, { width: 1024, height: Math.round((1024 * H) / W), border: "#222222", ...o });
  const glow = uniform(0.15);
  const faceMat = new MeshStandardNodeMaterial({ roughness: 0.8 });
  const paint = texture(map, uv());
  faceMat.colorNode = paint;
  faceMat.emissiveNode = paint.rgb.mul(glow);
  faceMat.name = "billboardFace";
  const geo = new PlaneGeometry(W, H);
  geo.translate(0, Y, 0.02);
  const face = new Mesh(geo, faceMat);
  face.castShadow = true;

  const group = new Group();
  group.name = "billboard";
  group.add(frame, face);
  return { group, face, map, glow };
}
