/**
 * Paints text onto a texture for signs, boards and banners: a coloured
 * ground, an optional border and one or more centred lines in a heavy
 * typeface. Browser only (it draws on a canvas). Original to tslkit.
 */
import { CanvasTexture, SRGBColorSpace } from "three/webgpu";

export interface PaintOptions {
  /** Pixel size; keep the ratio of the face you paint. */
  width?: number;
  height?: number;
  background?: string;
  ink?: string;
  /** Border colour; none when left out. */
  border?: string;
  font?: string;
}

export function paintText(text: string | string[], o: PaintOptions = {}): CanvasTexture {
  const w = o.width ?? 1024;
  const h = o.height ?? 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d")!;
  g.fillStyle = o.background ?? "#fbf1d9";
  g.fillRect(0, 0, w, h);
  if (o.border) {
    g.strokeStyle = o.border;
    g.lineWidth = Math.min(w, h) * 0.04;
    const i = g.lineWidth * 1.2;
    g.strokeRect(i, i, w - i * 2, h - i * 2);
  }
  const lines = Array.isArray(text) ? text : text.split("\n");
  g.fillStyle = o.ink ?? "#222222";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const family = o.font ?? "800 {size}px system-ui, sans-serif";
  let size = (h * 0.62) / lines.length;
  const widest = () => Math.max(...lines.map((l) => g.measureText(l).width));
  g.font = family.replace("{size}", String(size));
  while (widest() > w * 0.84 && size > 8) {
    size *= 0.92;
    g.font = family.replace("{size}", String(size));
  }
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.1));
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
