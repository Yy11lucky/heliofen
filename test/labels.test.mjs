import test from 'node:test'
import assert from 'node:assert/strict'
import { campaign, worldXZ } from '../src/atlas.ts'
import { starting } from '../src/garden.ts'
import { placePin } from '../src/labels.ts'

for (const [width, height, radius] of [
  [360, 447, 14],
  [547, 285, 17],
  [904, 613, 17],
]) {
  test('all islands keep hex centres tappable through 36 rotations · ' + width + '×' + height, () => {
    const bounds = { x: 0, y: 0, w: width, h: height }
    const blocks =
      width === 360
        ? [
            { x: 0, y: -12, w: 232, h: 34 },
            { x: 325, y: -12, w: 34, h: 115 },
          ]
        : []
    for (const c of campaign) {
      const cells = Object.values(starting(c).tiles)
      const span = (c.radius + 0.578) * 3.482
      const k = Math.min(width / span, height / (span * 0.755 + 2.013))
      for (let n = 0; n < 36; n++) {
        const a = (n * Math.PI) / 18
        const projected = (cell, y) => {
          const [x, z] = worldXZ(cell.q, cell.r)
          return [
            Math.round(width / 2 + k * (x * Math.cos(a) - z * Math.sin(a))),
            Math.round(
              height / 2 +
                k *
                  ((x * Math.sin(a) + z * Math.cos(a)) * Math.sin(0.822) +
                    (0.128 - y) * Math.cos(0.822)),
            ),
          ]
        }
        const points = cells.map((cell) => projected(cell, 0.04))
        const pins = []
        for (const [i, cell] of cells.entries()) {
          if (cell.kind !== 'altar') continue
          const top = projected(cell, 1.64)
          top[1] -= radius * 0.88
          const p = placePin(points[i], top, bounds, blocks, points, pins, radius, k)
          for (const [j, q] of points.entries()) {
            if (i === j) continue
            assert.ok(
              Math.hypot(p[0] - q[0], p[1] - q[1]) > radius,
              'obstructed island ' + c.id + ' at angle ' + n,
            )
          }
          pins.push(p)
        }
      }
    }
  })
}
