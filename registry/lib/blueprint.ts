/**
 * Buildings as plain data: a list of boxes, drums and balls, each with a place,
 * a colour and a skin, turned into one smooth geometry by blueprintGeometry().
 * With helpers for posts, blocks, ramps and cobbled squares. Local +z is the
 * front. From jeep-world (its barns, gates and temples are lists like this).
 */
import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, IcosahedronGeometry } from "three/webgpu";
import { at } from "./builder";
import { linear } from "./color";
import { hash2 } from "./hash";
import type { Skin } from "./skins";
import { SoftBuilder } from "./soft-builder";

export type V3 = readonly [number, number, number];

interface Common {
  /** Centre of the part. */
  at: V3;
  /** Turned about x, then y, then z (radians). */
  turn?: V3;
  colour: number;
  /** Colour of the faces that point up. */
  top?: number;
  /** Shines (more at night). */
  glow?: number;
  /** False for things you can walk through: for your own collision shapes; nothing here reads it. */
  solid?: boolean;
  /** The top is laid with stones of these colours (drums only). */
  cobbles?: readonly number[];
  /** What it is painted as (see skins.ts). */
  skin?: Skin;
  /** Not drawn: a plain stand-in for collision shapes. */
  hidden?: boolean;
}
export type Part =
  | (Common & { box: V3 })
  /** A round or many-sided block, narrower or wider at the top: towers, roofs, pyramids, spikes. */
  | (Common & { drum: { bottom: number; top: number; height: number; sides: number } })
  /** A ball, squashed to these half sizes: domes, clouds, boulders. `fine` for big ones you look at closely. */
  | (Common & { ball: V3; fine?: boolean })
  /** A shape of its own, only looked at: put hidden parts where it is solid. It keeps its colours if it has any. */
  | (Common & { made: () => BufferGeometry; solid: false });

export type Blueprint = readonly Part[];

export function blueprintGeometry(parts: Blueprint): BufferGeometry {
  const b = new SoftBuilder();
  for (const p of parts) {
    if (p.hidden) continue;
    if (p.cobbles && "drum" in p)
      b.add(cobbleStones(p.drum.top, p.drum.bottom, p.drum.height, p.cobbles), at(...p.at), null, { skin: "plain" });
    if ("made" in p) {
      const g = p.made();
      b.add(g, at(...p.at, ...(p.turn ?? [0, 0, 0])), g.hasAttribute("color") ? null : linear(p.colour), {
        glow: p.glow ?? 0,
        ...(p.skin ? { skin: p.skin } : {}),
      });
      continue;
    }
    const g =
      "ball" in p
        ? new IcosahedronGeometry(1, p.fine ? 4 : 2).scale(...p.ball)
        : "box" in p
          ? new BoxGeometry(...p.box)
          : new CylinderGeometry(
              p.drum.top,
              p.drum.bottom,
              p.drum.height,
              p.drum.sides < 9 ? p.drum.sides : p.drum.sides < 20 ? p.drum.sides * 2 : p.drum.sides,
            );
    b.add(g, at(...p.at, ...(p.turn ?? [0, 0, 0])), linear(p.colour), {
      ...(p.top === undefined ? {} : { top: linear(p.top) }),
      glow: p.glow ?? 0,
      skin: p.glow ? "plain" : (p.skin ?? "plain"),
      ...("ball" in p
        ? { round: Math.max(p.ball[0], p.ball[2]) }
        : "drum" in p && p.drum.sides > 5
          ? { round: Math.max(p.drum.top, p.drum.bottom) }
          : {}),
    });
  }
  return b.build(true);
}

/** Stones in rings on a round top, each its own shade and a little askew, with the joints left open; and a kerb down its side. */
function cobbleStones(top: number, bottom: number, height: number, colours: readonly number[]): BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const y = height / 2;
  let n = 0;
  const h = (k: number) => hash2(n, k, 4177);
  const stone = (corners: V3[], rgb: readonly number[]) => {
    const [a, b, c, d] = corners as [V3, V3, V3, V3];
    for (const p of [a, b, c, a, c, d]) {
      pos.push(...p);
      col.push(...rgb);
    }
  };
  const rings = Math.floor(top / 0.95);
  const wide = top / rings;
  for (let r = 0; r < rings; r++) {
    const [r0, r1] = [r * wide + 0.05, (r + 1) * wide - 0.05];
    const kerb = r === rings - 1;
    const count = Math.max(5, Math.round((TAU * (r + 0.5) * wide) / (kerb ? 1.9 : 1.25)));
    const gap = 0.06 / Math.max(0.5, (r + 0.5) * wide);
    const from = h(1) * TAU;
    for (let i = 0; i < count; i++, n++) {
      const [a0, a1] = [from + (i / count) * TAU + gap, from + ((i + 1) / count) * TAU - gap];
      const base = linear(colours[Math.floor(h(2) * colours.length)]!);
      const k = kerb ? 1.12 : 0.86 + 0.26 * h(3);
      const lift = y + 0.03 + 0.05 * h(4);
      const at2 = (rad: number, a: number): V3 => [Math.sin(a) * rad, lift, Math.cos(a) * rad];
      stone(
        [at2(r0, a0), at2(r1, a0 + (h(5) - 0.5) * gap), at2(r1, a1), at2(r0, a1)],
        base.map((v) => v * k),
      );
      if (!kerb) continue;
      // Its outer face runs down the slope.
      const out = top + ((bottom - top) * 0.62) / 2;
      const low = y - height * 0.31;
      stone(
        [
          at2(r1 + 0.02, a0),
          [Math.sin(a0) * out, low, Math.cos(a0) * out],
          [Math.sin(a1) * out, low, Math.cos(a1) * out],
          at2(r1 + 0.02, a1),
        ],
        base.map((v) => v * 0.9),
      );
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  return g;
}
const TAU = Math.PI * 2;

export const STONE = 0xb3a898;
export const STONE_DARK = 0x8f867a;
export const SAND = 0xe3b873;
export const SAND_DARK = 0xc99a55;
export const WOOD = 0x9a6b45;
export const RED = 0xd8352a;
export const YELLOW = 0xffc32e;

/** Everything goes this far into the ground, so nothing floats. */
export const DEEP = 1.5;

/** The same parts, those that don't say otherwise painted as `skin`. */
export const clad = (skin: Skin, parts: Blueprint): Blueprint => parts.map((p) => (p.skin ? p : { ...p, skin }));
/** The same parts, higher up. */
export const lifted = (up: number, parts: Blueprint): Blueprint =>
  parts.map((p) => ({ ...p, at: [p.at[0], p.at[1] + up, p.at[2]] }));

export const post = (
  x: number,
  z: number,
  height: number,
  bottom: number,
  top: number,
  colour: number,
  sides = 8,
  y = 0,
  more: Partial<Part> = {},
): Part =>
  ({
    at: [x, y + height / 2 - (y ? 0 : DEEP / 2), z],
    colour,
    ...more,
    drum: { bottom, top, height: height + (y ? 0 : DEEP), sides },
  }) as Part;
export const block = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  colour: number,
  more: Partial<Part> = {},
): Part => ({ at: [x, y, z], box: [w, h, d], colour, ...more }) as Part;
/** A ramp up along +z (or -z when `back`), `run` long and `rise` high, starting at z. */
export function ramp(
  x: number,
  z: number,
  width: number,
  run: number,
  rise: number,
  colour: number,
  back = false,
): Part {
  const dir = back ? -1 : 1;
  const angle = Math.atan2(rise, run);
  const long = Math.hypot(run, rise);
  const thick = 0.4;
  return block(x, rise / 2 - (thick / 2) * Math.cos(angle), z + (dir * run) / 2, width, thick, long, colour, {
    turn: [-dir * angle, 0, 0],
  });
}

/**
 * A round town square, raised like a low plinth: a sloping kerb of big stones
 * and cobbles laid in rings. Its side slopes into the land.
 */
export const plaza = (radius: number, height: number, stones: readonly number[], joint: number): Part => ({
  at: [0, height / 2 - DEEP / 2, 0],
  colour: joint,
  drum: { bottom: radius + 1.4 + DEEP * 2, top: radius, height: height + DEEP, sides: 40 },
  cobbles: stones,
});

export const hide = (p: Part): Part => ({ ...p, hidden: true });
