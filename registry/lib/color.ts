/** sRGB hex to linear floats, for vertex colours (three's vertex colours are linear). */
export function linear(hex: number): [number, number, number] {
  const c = [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
  return c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
}
