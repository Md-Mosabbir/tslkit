/**
 * The tornado's measures, shared by its parts: a funnel 62 m high, narrow a
 * little over the ground and wide at the top, after Bruno Simon's folio-2025
 * (MIT), and the nodes that let everything lean and sway with it.
 */
import type { Node, Texture } from "three/webgpu";
import { cos, sin, vec2 } from "three/tsl";

export type F = Node<"float">;
export type V2 = Node<"vec2">;
export type V3 = Node<"vec3">;
export type V4 = Node<"vec4">;

/** Metres high at size 1. */
export const HEIGHT = 62;
/** The ring of strokes on the ground (m from the middle). */
export const RING = 54;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** How far the funnel's middle is from its foot at a height, as a share of its lean. */
export const leanShare = (up: number) => clamp01(up / HEIGHT) ** 1.4;
/** The funnel's half width at a height (m). */
export function radiusAt(up: number): number {
  const y = clamp01(up / HEIGHT);
  return 38 * ((1.7 * (y - 0.4)) ** 2 * 0.95 + 0.22);
}

/** What the tornado and all its parts share. */
export interface Whirl {
  time: F;
  /** 0..1: how far grown. */
  shown: F;
  /** Where its top stands off its foot (m). */
  lean: V3;
  streak: V3;
  dust: V3;
  /** Lightning lights the cloud from inside, 0..1. */
  flash: F;
  /** Its size: 1 is 62 m high. */
  size: F;
  perlin: Texture;
}
/** What moves it, each frame, in metres at size 1 from its foot. */
export interface Moment {
  leanX: number;
  leanZ: number;
  strength: number;
  height(x: number, z: number): number;
}

/** Where the funnel's middle has swayed and leaned to at `y` (0 foot, 1 top). */
export const bend = (w: Whirl, y: F): V2 => {
  const sway = vec2(sin(y.mul(5).sub(w.time.mul(1.3))), cos(y.mul(4).sub(w.time.mul(1.1)))).mul(y.mul(3.2));
  return w.lean.xz.mul(y.pow(1.4)).add(sway) as unknown as V2;
};
