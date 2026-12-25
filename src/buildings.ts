import * as T from 'three'
import { butterfly, sunRing } from './wildlife.ts'
import { tileRoof, porch, millwork, spinner, gondola } from './village.ts'
import { Clay, glowMat, glazeMat, light } from './clay.ts'
import type { Vec, Tint } from './clay.ts'
import { fir, apple, pick, flower, mushroom, fence, groundcover } from './flora.ts'
import type { Palette } from './flora.ts'
import type { Tile, TileFlux } from './garden.ts'
import { rand } from './atlas.ts'

const plaster = 0xffedc3,
  dark = 0x643e30,
  timber = 0x9c5b32,
  roof = 0xdc5128,
  gold = 0xfcae28,
  blue = 0x176e75,
  mint = 0x67e6d7,
  ink = 0x153e49,
  cream = 0xfff7de
export type Anim = {
  obj: T.Object3D
  mode: 'sails' | 'halo' | 'bee' | 'flutter' | 'smoke' | 'eddy'
  phase: number
  y: number
}
export function animatePart(
  root: T.Group,
  anims: Anim[],
  obj: T.Object3D,
  mode: Anim['mode'],
  phase: number,
) {
  root.add(obj)
  anims.push({ obj, mode, phase, y: obj.position.y })
}
function portal(s: Clay, x: number, y: number, z: number, width: number, h: number, tone: Tint) {
  s.brick(dark, [x, y + h * 0.411, z], [width + 0.062, h * 0.822, 0.061])
  s.taper(dark, [x, y + h * 0.807, z], width * 0.58, width * 0.58, 0.063, 16, [Math.PI / 2, 0, 0])
  s.brick(tone, [x, y + h * 0.4, z + 0.038], [width, h * 0.8, 0.047])
  s.taper(tone, [x, y + h * 0.807, z + 0.038], width * 0.48, width * 0.48, 0.045, 16, [
    Math.PI / 2,
    0,
    0,
  ])
}
function cottage(s: Clay, up: boolean, p: Palette) {
  s.brick(timber, [0, 0.079, 0], [1.25, 0.156, 1.02], [0, 0, 0], true)
  s.brick(plaster, [0, 0.444, 0], [1.09, 0.715, 0.867])
  for (const sign of [-1, 1]) {
    s.tri(plaster, [-0.55, 0.78, sign * 0.433], [0.55, 0.78, sign * 0.433], [0, 1.358, sign * 0.433])
    s.brick(dark, [0.496 * sign, 0.412, 0.443], [0.065, 0.724, 0.062])
    s.brick(dark, [0.56 * sign, 0.42, 0], [0.046, 0.71, 0.06])
    s.brick(dark, [0.31 * sign, 1.056, 0], [0.949, 0.138, 1.189], [0, 0, -sign * 0.744], true)
    tileRoof(s, p, sign)
    s.brick(blue, [sign * 0.553, 0.518, 0.189], [0.072, 0.264, 0.22])
    s.brick(0xffc351, [sign * 0.599, 0.538, 0.19], [0.029, 0.198, 0.16])
    s.brick(dark, [sign * 0.62, 0.513, 0.19], [0.023, 0.215, 0.022])
  }
  porch(s, p)
  s.brick(dark, [0, 0.779, 0.444], [1.16, 0.066, 0.071])
  s.taper(blue, [0, 1.003, 0.46], 0.117, 0.117, 0.06, 12, [Math.PI / 2, 0, 0])
  s.ring(cream, [0, 1.003, 0.503], 0.096, 0.018, [0, 0, 0])
  portal(s, -0.213, 0.13, 0.47, 0.257, 0.453, blue)
  s.pearl(gold, [-0.15, 0.317, 0.548], [0.026, 0.026, 0.026])
  for (let i = 0; i < 2; i++)
    s.brick(timber, [-0.206, 0.11 - i * 0.05, 0.556 + i * 0.122], [0.392, 0.079, 0.158])
  s.brick(dark, [0.229, 0.46, 0.464], [0.318, 0.321, 0.041])
  s.brick(0xffc25f, [0.229, 0.465, 0.5], [0.268, 0.27, 0.045])
  s.brick(plaster, [0.229, 0.453, 0.53], [0.028, 0.277, 0.023])
  s.brick(plaster, [0.229, 0.453, 0.53], [0.262, 0.031, 0.023])
  s.brick(timber, [0.229, 0.286, 0.548], [0.417, 0.099, 0.128])
  for (let j = 0; j < 4; j++)
    s.pearl(j % 2 ? 0xf76051 : 0xffcf53, [0.088 + j * 0.094, 0.37, 0.57], [0.066, 0.074, 0.06])
  s.brick(0xaa694d, [-0.391, 1.31, -0.26], [0.197, 0.62, 0.223], [0, 0, 0], true)
  s.brick(0x743d37, [-0.391, 1.6, -0.26], [0.249, 0.103, 0.259], [0, 0, 0], true)
  if (up) {
    s.stick(timber, [0.43, 0.94, -0.31], [0.43, 1.84, -0.31], 0.021)
    s.tri(0xe34636, [0.43, 1.84, -0.31], [0.85, 1.744, -0.31], [0.43, 1.624, -0.31])
  }
}
function windmill(s: Clay, up: boolean) {
  millwork(s, up)
  s.taper(timber, [0, 0.114, 0], 0.494, 0.574, 0.244, 12)
  s.taper(plaster, [0, 0.894, 0], 0.316, 0.474, 1.481, 14)
  for (const h of [0.225, 0.294, 0.997, 1.506])
    s.ring(h > 1 ? dark : timber, [0, h, 0], 0.49 - h * 0.092, 0.037)
  s.taper(dark, [0, 1.592, 0], 0.425, 0.473, 0.148, 12)
  s.taper(roof, [0, 1.831, 0], 0.069, 0.479, 0.473, 12)
  s.ring(0xf28243, [0, 1.709, 0], 0.382, 0.034)
  s.pearl(gold, [0, 2.089, 0], [0.078, 0.128, 0.078])
  portal(s, 0, 0.178, 0.44, 0.22, 0.382, blue)
  for (const side of [-1, 1]) {
    s.brick(blue, [side * 0.361, 1.19, 0.064], [0.087, 0.211, 0.116])
    s.brick(gold, [side * 0.381, 1.194, 0.069], [0.061, 0.151, 0.082])
    s.stick(timber, [side * 0.35, 0.885, 0], [side * 0.56, 1.02, 0], 0.036)
  }
  s.taper(dark, [0, 1.423, 0.372], 0.091, 0.101, 0.497, 10, [Math.PI / 2, 0, 0])
  if (up) {
    s.ring(dark, [0, 1.005, 0], 0.579, 0.043)
    s.ring(timber, [0, 1.22, 0], 0.573, 0.019)
    for (let j = 0; j < 14; j++) {
      const a = (j * Math.PI) / 7
      s.stick(
        timber,
        [0.574 * Math.sin(a), 1, 0.574 * Math.cos(a)],
        [0.574 * Math.sin(a), 1.22, 0.574 * Math.cos(a)],
        0.016,
      )
    }
  }
}
function sails(up: boolean) {
  const s = new Clay()
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5,
      c = Math.cos(a),
      d = Math.sin(a)
    const point = (u: number, v: number, w = 0): Vec => [c * u - d * v, d * u + c * v, w]
    const silk = up ? 0xffc75a : 0xfff1ce
    s.brick(timber, point(0.519, 0), [1.076, 0.056, 0.078], [0, 0, a])
    s.brick(silk, point(0.677, 0.109), [0.762, 0.205, 0.026], [0, 0, a])
    for (let j = 0; j < 5; j++)
      s.brick(
        j === 4 ? roof : timber,
        point(0.318 + j * 0.178, 0.116, 0.027),
        [j === 4 ? 0.086 : 0.018, 0.231, 0.033],
        [0, 0, a],
      )
    s.brick(0xc37c45, point(0.674, 0.221, 0.01), [0.772, 0.025, 0.042], [0, 0, a])
  }
  s.taper(blue, [0, 0, 0.052], 0.123, 0.152, 0.126, 14, [Math.PI / 2, 0, 0])
  s.pearl(gold, [0, 0, 0.127], [0.073, 0.073, 0.056])
  spinner(s, up)
  const o = s.mesh()
  o.position.set(0, 1.445, 0.709)
  return o
}
function hive(s: Clay, up: boolean) {
  for (const i of [-1, 1])
    for (const j of [-1, 1]) s.brick(dark, [i * 0.225, 0.146, j * 0.209], [0.078, 0.32, 0.078])
  s.brick(timber, [0, 0.295, 0], [0.76, 0.089, 0.676])
  for (let i = 0; i < 4; i++) {
    s.brick(
      i % 2 ? 0xffbd42 : 0xffda5d,
      [0, 0.39 + i * 0.134, 0],
      [0.596, 0.131, 0.541],
      [0, 0, 0],
      true,
    )
    s.brick(i % 2 ? timber : cream, [0, 0.397 + i * 0.134, 0.274], [0.186, 0.036, 0.036])
  }
  s.brick(ink, [0, 0.373, 0.291], [0.264, 0.072, 0.018])
  s.brick(dark, [0, 0.883, 0], [0.739, 0.079, 0.682])
  s.taper(up ? blue : roof, [0, 1.021, 0], 0.121, 0.529, 0.276, 4, [0, Math.PI / 4, 0], true)
  s.pearl(gold, [0, 1.2, 0], [0.077, 0.083, 0.077])
  for (let i = 0; i < 6; i++)
    flower(
      s,
      0.553 * Math.sin(i * 1.047),
      0,
      0.56 * Math.cos(i * 1.047),
      0.232,
      i % 2 ? 0xff859e : cream,
    )
}
function altar(s: Clay, t: Tile) {
  const awake = !!t.awake,
    tone = t.need === 'shade' ? 0x9864c6 : t.need === 'ray' ? 0x20bbb5 : 0xffaf23
  s.taper(0x635452, [0, 0.087, 0], 0.551, 0.653, 0.175, 6, [0, 0, 0], true)
  s.taper(0xecd5a3, [0, 0.198, 0], 0.449, 0.517, 0.121, 6)
  s.taper(0xaa8964, [0, 0.43, 0], 0.209, 0.324, 0.422, 8)
  s.ring(gold, [0, 0.589, 0], 0.267, 0.042)
  s.taper(awake ? gold : blue, [0, 0.646, 0], 0.382, 0.247, 0.114, 8)
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3
    s.pebble(
      awake ? gold : 0x5c7e75,
      [0.438 * Math.sin(angle), 0.31, 0.438 * Math.cos(angle)],
      [0.083, 0.19, 0.078],
    )
  }
  s.ring(awake ? gold : 0xad7956, [0, 1.089, 0], 0.434, 0.052, [0, 0.23, 0])
  s.ring(cream, [0, 1.089, 0], 0.36, 0.023, [0, 0.23, 0])
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6
    const x = Math.sin(angle) * 0.438
    s.pebble(
      i % 3 === 0 ? tone : cream,
      [x * 0.974, 1.089 + Math.cos(angle) * 0.438, -0.228 * x],
      i % 3 ? [0.032, 0.039, 0.044] : [0.065, 0.076, 0.073],
    )
  }
  s.pebble(awake ? 0xffec6f : tone, [0, 1.091, 0], [0.181, 0.289, 0.181])
  if (awake)
    for (let i = 0; i < 4; i++)
      flower(s, 0.47 * Math.cos(i * 1.62), 0.123, 0.575 * Math.sin(i * 1.62), 0.38, tone)
}
function lens(s: Clay, t: Tile) {
  const a = (t.dir * Math.PI) / 3
  s.taper(dark, [0, 0.089, 0], 0.375, 0.452, 0.169, 8)
  s.taper(blue, [0, 0.438, 0], 0.106, 0.312, 0.664, 8)
  s.ring(gold, [0, 0.287, 0], 0.293, 0.027)
  for (const sign of [-1, 1])
    s.stick(gold, [0, 0.534, 0], [sign * 0.39 * Math.sin(a), 0.965, -sign * 0.39 * Math.cos(a)], 0.034)
  s.pearl(mint, [0, 1, 0], [0.116, 0.392, 0.398], [0, -a, 0])
  s.ring(gold, [0, 1, 0], 0.411, 0.055, [0, Math.PI / 2 - a, 0])
  s.pearl(0xf8f8cc, [Math.cos(a) * 0.103, 1.08, Math.sin(a) * 0.103], [0.044, 0.169, 0.046])
  const pos = (l: number, w: number): Vec => [
    Math.cos(a) * l - Math.sin(a) * w,
    0.24,
    Math.sin(a) * l + Math.cos(a) * w,
  ]
  s.tri(gold, pos(0.856, 0), pos(0.489, 0.166), pos(0.489, -0.166))
}
export function buildTile(
  t: Tile,
  flux: TileFlux,
  p: Palette,
  seed: number,
  snow: boolean,
  hero = false,
) {
  const root = new T.Group(),
    anims: Anim[] = []
  const s = new Clay(),
    rnd = rand((t.q + 14) * 4079 + (t.r + 14) * 619 + seed),
    phase = rnd() * 6.28
  const up = t.level > 1
  const side = p.leaves[0]
  switch (t.kind) {
    case 'field':
      groundcover(s, p, rnd, true)
      if (hero) {
        if (rnd() < 0.51) fir(s, 0, 0, 0, 0.94 + rnd() * 0.82, pick(p.leaves, rnd), snow)
        else apple(s, 0, 0, 0, 1.15, p, rnd)
      }
      break
    case 'rock':
      groundcover(s, p, rnd, false)
      for (let j = 0; j < 3; j++) {
        const [x, z] = [
            [0.082, -0.17],
            [-0.367, 0.177],
            [0.326, 0.277],
          ][j],
          h = [1.87, 1.021, 0.79][j]
        s.pebble(
          [0x778589, 0x9ea39a, 0x5f7574][j],
          [x, h * 0.39, z],
          [0.414, h * 0.666, 0.393],
          [0, rnd(), 0.129 * (1 - j)],
        )
        s.pebble(snow ? 0xf1ffff : light(p.grass, 0.94), [x, h * 0.91, z], [0.364, 0.189, 0.321])
      }
      fir(s, -0.443, 0, -0.182, 1.235, side, snow)
      break
    case 'wood':
      apple(s, -0.095, 0, -0.1, 1.277 + (up ? 0.428 : 0), p, rnd)
      fir(s, 0.409, 0, 0.18, up ? 1.22 : 0.915, pick(p.leaves, rnd), snow)
      mushroom(s, -0.318, 0.01, 0.337, 0.284, 0xe6613f)
      groundcover(s, p, rnd, false)
      break
    case 'sunbud':
      fence(s, 0, -0.535, 0.085, 0.733)
      for (let j = 0; j < (up ? 9 : 6); j++) {
        const a = j * 2.391,
          h = 0.392 + rnd() * 0.281,
          r = Math.sqrt(j) * 0.232
        flower(
          s,
          r * Math.sin(a),
          0,
          r * Math.cos(a),
          h + (up ? 0.1 : 0),
          j % 3 ? 0xffbf14 : 0xff8432,
          true,
        )
      }
      if (hero || up) animatePart(root, anims, butterfly(t.q < 0), 'flutter', phase)
      groundcover(s, p, rnd, false)
      break
    case 'morel':
      s.pearl(0x76a658, [0, 0.036, 0], [0.638, 0.135, 0.523])
      for (let j = 0; j < (up ? 6 : 4); j++) {
        const a = j * 2.44
        mushroom(
          s,
          0.254 * Math.sqrt(j) * Math.cos(a),
          0.08,
          0.264 * Math.sqrt(j) * Math.sin(a),
          0.94 / (j * 0.36 + 1),
          j % 2 ? 0xff8748 : 0xd73c35,
        )
      }
      groundcover(s, p, rnd, false)
      break
    case 'hive': {
      hive(s, up)
      for (let j = 0; j < 3; j++) {
        const insect = new Clay()
        insect.pearl(gold, [0, 0, 0], [0.069, 0.046, 0.046])
        insect.taper(dark, [0, 0, 0], 0.049, 0.049, 0.033, 8, [0, 0, 1.571])
        insect.pearl(cream, [0, 0.046, 0], [0.034, 0.02, 0.091])
        const bee = insect.mesh()
        bee.position.y = 0.556 + j * 0.212
        animatePart(root, anims, bee, 'bee', phase + j * 2.45)
      }
      break
    }
    case 'mill':
      windmill(s, up)
      animatePart(root, anims, sails(up), 'sails', phase)
      groundcover(s, p, rnd, false)
      break
    case 'lodge':
      cottage(s, up, p)
      for (let i = 0; i < 3; i++) {
        const puff = new Clay()
        puff.pearl(0xfff6e0, [0, 0, 0], [0.086, 0.092, 0.078])
        const o = puff.mesh(
          new T.MeshBasicMaterial({
            color: 0xfff4d8,
            transparent: true,
            depthWrite: false,
            opacity: 0.54,
          }),
          false,
        )
        o.position.set(-0.391, 1.669, -0.251)
        animatePart(root, anims, o, 'smoke', phase + i * 2.094)
      }
      break
    case 'altar':
      altar(s, t)
      if (t.awake) animatePart(root, anims, sunRing(), 'eddy', phase)
      break
    case 'lens':
      lens(s, t)
      groundcover(s, p, rnd, false)
      break
    case 'spring': {
      const water = new Clay()
      water.taper(0x22b9c2, [0, 0.106, 0], 0.639, 0.656, 0.119, 28)
      water.ring(0xaffcdd, [0, 0.178, 0], 0.49, 0.019)
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6
        s.pebble(
          i % 2 ? 0xd9bd91 : 0xe5d7b4,
          [Math.sin(a) * 0.659, 0.106, Math.cos(a) * 0.659],
          [0.198, 0.174 + rnd() * 0.113, 0.173],
          [0, a, 0],
        )
      }
      s.taper(0x6ca496, [0, 0.31, 0], 0.135, 0.249, 0.391, 8)
      s.taper(0xeec878, [0, 0.558, 0], 0.359, 0.154, 0.117, 10)
      s.taper(0x38cdbb, [0, 0.635, 0], 0.315, 0.326, 0.08, 12)
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257
        const lip = (u: number): Vec => {
          const r = 0.257 + 0.231 * u - 0.052 * u * u
          return [
            Math.sin(a) * r,
            0.654 + 0.062 * Math.sin(u * Math.PI * 0.97) - 0.495 * u * u,
            Math.cos(a) * r,
          ]
        }
        for (let j = 0; j < 7; j++) water.stick(0x56dedb, lip(j / 7), lip((j + 1) / 7), 0.034, 0.035, 8)
        water.pearl(0xb0fff5, lip(1), [0.059, 0.06, 0.058])
        water.ring(0x7beadc, [lip(1)[0], 0.175, lip(1)[2]], 0.082, 0.009, undefined, 15)
        const bud = lip(0.46)
        s.pearl(gold, [bud[0], 0.558, bud[2]], [0.069, 0.091, 0.063], [0, a, 0], 7)
      }
      root.add(water.mesh(glazeMat, false))
      s.ring(gold, [0, 0.631, 0], 0.331, 0.024)
      s.ring(cream, [0, 0.529, 0], 0.288, 0.023)
      s.ring(blue, [0, 0.278, 0], 0.211, 0.035)
      const drop = new Clay()
      drop.pearl(0x56ffe4, [0, 0, 0], [0.161, 0.155, 0.161])
      drop.taper(0x7efff1, [0, 0.14, 0], 0.012, 0.154, 0.245, 12)
      const gem = drop.mesh(glazeMat)
      gem.position.y = 0.942
      animatePart(root, anims, gem, 'halo', phase)
      break
    }
    case 'canal':
      if (!flux.linked) s.ring(0x935337, [0, 0.059, 0], 0.25, 0.04)
  }
  if (s.vertices.length) root.add(s.mesh())
  if (up) {
    const tag = new Clay()
    tag.pebble(0xffe559, [0.412, 0.345, 0.45], [0.071, 0.118, 0.077])
    root.add(tag.mesh(glowMat, false))
  }
  return { root, anims }
}
export function airship() {
  const s = new Clay()
  const sun = 0xffaf4d
  s.pearl(cream, [0, 0, 0], [1.56, 0.692, 0.713], [0, 0, 0], 22)
  for (const i of [-1, 1]) {
    s.taper(sun, [i * 0.637, 0, 0], i === 1 ? 0.667 : 0.592, i === 1 ? 0.592 : 0.667, 0.299, 22, [
      0,
      0,
      Math.PI / 2,
    ])
    s.ring(0xb85b33, [i * 0.807, 0, 0], 0.605, 0.023, [0, Math.PI / 2, 0])
    s.brick(roof, [1.29, i * 0.392, 0], [0.561, 0.429, 0.09], [0, 0, 0.264 * i], true)
    s.stick(timber, [i * 0.426, -0.761, 0.134], [i * 0.828, -0.388, 0.334], 0.021)
    s.stick(timber, [i * 0.426, -0.761, -0.134], [i * 0.828, -0.388, -0.334], 0.021)
  }
  s.pearl(timber, [0, -0.839, 0], [0.631, 0.241, 0.291])
  s.brick(blue, [0, -0.76, 0], [0.844, 0.225, 0.45], [0, 0, 0], true)
  for (let i = 0; i < 4; i++) s.pearl(plaster, [-0.27 + 0.18 * i, -0.776, 0.221], [0.047, 0.054, 0.042])
  gondola(s)
  s.ring(gold, [0, 0, 0.693], 0.206, 0.037, [0, 0, 0])
  s.pebble(blue, [0, 0, 0.69], [0.116, 0.181, 0.081])
  return s.mesh()
}
