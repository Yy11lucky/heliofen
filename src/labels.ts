import { clamp } from './atlas.ts'

export type Box = { x: number; y: number; w: number; h: number }
export type Point = [number, number]

// Try the top of the tower first. Seen from the opposite shore, a tall
// beacon can appear to sit right on top of a buildable hex. Float the badge
// outside the island there, retaining the original tap target on the ground.
export function placePin(
  anchor: Point,
  preferred: Point,
  bounds: Box,
  blocked: Box[],
  centers: Point[],
  placed: Point[],
  radius: number,
  scale: number,
): Point {
  const [x, y] = anchor
  const bearing = Math.atan2(y - bounds.y - bounds.h / 2, x - bounds.x - bounds.w / 2)
  const keepIn = (p: Point): Point => [
    clamp(p[0], bounds.x + radius, bounds.x + bounds.w - radius),
    clamp(p[1], bounds.y + radius, bounds.y + bounds.h - radius),
  ]
  function works([u, v]: Point) {
    const pad = radius + 3
    return (
      !blocked.some(
        (b) => u > b.x - pad && u < b.x + b.w + pad && v > b.y - pad && v < b.y + b.h + pad,
      ) &&
      !centers.some(([i, j]) => (i - u) ** 2 + (j - v) ** 2 < (radius + 6) ** 2) &&
      !placed.some(([i, j]) => (i - u) ** 2 + (j - v) ** 2 < (radius * 2 + 4) ** 2)
    )
  }
  const first = keepIn(preferred)
  if (works(first)) return first
  for (const distance of [scale + radius * 0.78, scale * 1.51 + radius * 0.7]) {
    for (const step of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
      const a = bearing + (step * Math.PI) / 9
      const p = keepIn([x + Math.cos(a) * distance, y + Math.sin(a) * distance])
      if (works(p)) return p
    }
  }
  // A surrounded interior beacon is itself a valid selection target.
  return [x, y]
}
