import * as T from 'three'
import { Clay, light } from './clay.ts'
import type { Vec } from './clay.ts'

/** Two articulated wings around a shared thorax. */
export function butterfly(blue: boolean) {
  const insect = new T.Group()
  const body = new Clay()
  body.pearl(0x3a3039, [0, 0, 0], [0.017, 0.019, 0.094])
  body.pearl(0x3a3039, [0, 0.01, -0.078], [0.026, 0.026, 0.029])
  for (const side of [-1, 1]) {
    body.stick(0x24344c, [0, 0.007, -0.082], [0.043 * side, 0.037, -0.142], 0.004, 0.003, 4)
    const wing = new Clay()
    const base = blue ? 0x113e6d : 0x612d45
    const tip = blue ? 0x42d2ec : 0xf78336
    const glint = blue ? 0xaffff4 : 0xffdb5b
    for (const j of [-1, 1]) {
      const z = j === -1 ? -0.058 : 0.058,
        radius = j === -1 ? 0.108 : 0.079,
        tilt: Vec = [0, side * (j === -1 ? 0.51 : -0.29), 0]
      wing.pearl(base, [radius * side, 0, z], [radius, 0.012, radius * 0.638], tilt, 10)
      wing.pearl(
        tip,
        [radius * 0.903 * side, 0.008, z],
        [radius * 0.801, 0.011, radius * 0.498],
        tilt,
        9,
      )
      wing.pearl(glint, [side * radius, 0.016, z], [radius * 0.342, 0.009, radius * 0.251], tilt, 7)
      for (let i = 0; i < 3; i++) {
        wing.pearl(
          0xffefcd,
          [radius * side * (1.62 - 0.135 * i), 0.011, z + 0.027 * i - 0.039],
          [0.011, 0.009, 0.009],
          [0, 0, 0],
          6,
        )
      }
    }
    insect.add(wing.mesh(undefined, false))
  }
  insect.add(body.mesh(undefined, false))
  return insect
}

export function sunRing() {
  const frame = new Clay()
  frame.ring(0xffc539, [0, 0, 0], 0.496, 0.018, [0, 0, 0], 32)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    const x = Math.sin(a) * 0.493,
      y = Math.cos(a) * 0.493
    frame.pebble(i % 2 ? 0xffffff : 0xffdc65, [x, y, 0], [0.038, 0.067, 0.044], [0, 0, -a])
  }
  const gem = new Clay()
  for (let i = 0; i < 5; i++) {
    const r = 0.312 + 0.117 * i
    gem.pebble(
      light(0xffca55, 1.58),
      [Math.cos(i * 2.413) * r, 0.041 * (i % 3), Math.sin(i * 2.413) * r],
      [0.031, 0.089, 0.029],
    )
  }
  const g = new T.Group()
  g.add(frame.mesh(undefined, false), gem.mesh(new T.MeshBasicMaterial({ vertexColors: true }), false))
  g.position.y = 1.086
  return g
}
