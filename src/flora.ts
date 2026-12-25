import { Clay, mix, light } from './clay.ts'
import type { Tint, Vec } from './clay.ts'
import type { Theme } from './atlas.ts'
export type Random = () => number
export type Palette = {
  grass: number
  wet: number
  leaves: number[]
  flowers: number[]
  sky: number
  haze: number
  stone: number
  accent: number
}
export const colours: Record<Theme, Palette> = {
  meadow: {
    grass: 0xa5cd62,
    wet: 0x67ba70,
    leaves: [0x277959, 0x489d55, 0x85be41, 0x92c957],
    flowers: [0xfff2d1, 0xffb62f, 0xff8266, 0xffbfd3],
    sky: 0x80cbdd,
    haze: 0xffebbd,
    stone: 0x815342,
    accent: 0xff703a,
  },
  peach: {
    grass: 0xb4c957,
    wet: 0x92ba49,
    leaves: [0xec8245, 0xfda73f, 0xf5bd3e, 0xcf5532],
    flowers: [0xff996f, 0xffdda4, 0xf96487],
    sky: 0xefa299,
    haze: 0xffedbb,
    stone: 0x904738,
    accent: 0xde5639,
  },
  aqua: {
    grass: 0x83d1a5,
    wet: 0x4dbf9e,
    leaves: [0x247967, 0x54ac81, 0x61b862, 0x267c93],
    flowers: [0xfff1d5, 0xffbd59, 0xf99697],
    sky: 0x6acdd1,
    haze: 0xfff1c6,
    stone: 0x446964,
    accent: 0xf1793c,
  },
  snow: {
    grass: 0xdbf4ed,
    wet: 0x94d9d0,
    leaves: [0x2e6868, 0x447b84, 0x5c9d9d, 0x2f625a],
    flowers: [0xff9a72, 0x7396ca, 0xf2abbd],
    sky: 0x99b5e5,
    haze: 0xffedef,
    stone: 0x5e6875,
    accent: 0xe85544,
  },
  dusk: {
    grass: 0x97bf99,
    wet: 0x519c9d,
    leaves: [0x418390, 0x396480, 0xfa9380, 0xc16fa0],
    flowers: [0xffb591, 0xf3ca63, 0xeabbee],
    sky: 0x8069bd,
    haze: 0xffc099,
    stone: 0x665379,
    accent: 0xeb626b,
  },
}
const bark = 0x824834
export const pick = <T>(array: T[], rnd: Random) => array[Math.floor(rnd() * array.length)]
export function fir(s: Clay, x: number, y: number, z: number, h: number, c: Tint, snow = false) {
  s.taper(bark, [x, y + 0.246 * h, z], h * 0.048, h * 0.083, 0.5 * h, 7)
  for (let j = 0; j < 3; j++) {
    const radius = (0.316 - 0.054 * j) * h
    s.taper(
      light(c, 0.71 + j * 0.29),
      [x, y + h * (0.456 + j * 0.189), z],
      0.016 * h,
      radius,
      h * 0.49,
      9,
      [0, j * 0.38, 0],
      true,
    )
    if (snow)
      s.taper(
        0xecfcff,
        [x, y + h * (0.538 + j * 0.189), z],
        0,
        radius * 0.787,
        h * 0.39,
        9,
        [0, j * 0.38, 0],
        true,
      )
  }
}
export function apple(
  s: Clay,
  x: number,
  y: number,
  z: number,
  h: number,
  p: Palette,
  rnd: Random,
  fruit = true,
) {
  s.taper(bark, [x, y + h * 0.3, z], h * 0.053, h * 0.085, h * 0.58, 8)
  const leaves = pick(p.leaves, rnd)
  for (let i = 0; i < 4; i++) {
    const a = i * 2.094,
      x1 = x + (i === 3 ? 0 : Math.cos(a) * h * 0.199),
      z1 = z + (i === 3 ? 0 : Math.sin(a) * h * 0.199)
    const y1 = y + h * (i === 3 ? 0.846 : 0.628) + h * rnd() * 0.078
    const b = h * (0.225 + rnd() * 0.07)
    s.stick(bark, [x, y + 0.28 * h, z], [x1, y1, z1], h * 0.042, h * 0.028)
    s.pearl(
      i === 3 ? light(leaves, 1.16) : light(leaves, 0.71 + 0.24 * i),
      [x1, y1, z1],
      [b, b * 1.08, b],
      [0, a, 0],
      13,
    )
    for (let j = 0; j < (fruit ? 9 : 3); j++) {
      const k = a + j * 2.4
      const lift = 0.17 + Math.sin(j * 5) * 0.57
      const scale = Math.sqrt(1 - lift * lift) * b
      const pos: Vec = [x1 + Math.cos(k) * scale, y1 + lift * b, z1 + Math.sin(k) * scale]
      s.pearl(
        light(leaves, 0.86 + ((j * 11) % 5) * 0.128),
        pos,
        [b * 0.188, b * 0.315, b * 0.103],
        [0.13, -k + Math.PI * 0.5, j % 2 ? 0.79 : -0.71],
        6,
      )
    }
    if (fruit)
      for (let j = 0; j < 3; j++) {
        const k = a + 2 * j
        const at: Vec = [
          x1 + Math.cos(k) * b * 0.962,
          y1 + b * (rnd() - 0.28) * 0.81,
          z1 + Math.sin(k) * b * 0.962,
        ]
        s.pearl(
          j % 2 === 0 ? 0xff6336 : 0xffcb51,
          at,
          [h * 0.051, h * 0.054, h * 0.052],
          [0, 0, 0.34],
          8,
        )
        const stem: Vec = [at[0] + h * 0.015, at[1] + h * 0.074, at[2]]
        s.stick(bark, at, stem, 0.007, 0.005, 4)
        s.pearl(
          0x98bf4f,
          [stem[0] + h * 0.019, stem[1] - 0.003, stem[2]],
          [h * 0.032, h * 0.014, h * 0.019],
          [0, k, 0.49],
          6,
        )
        s.pearl(
          0xffefa8,
          [at[0] + h * 0.012, at[1] + h * 0.029, at[2] + h * 0.036],
          [h * 0.012, h * 0.011, h * 0.013],
          [0, 0, 0],
          5,
        )
      }
  }
}
export function sprout(s: Clay, x: number, y: number, z: number, h: number, c: Tint, angle: number) {
  for (const j of [-1, 1]) {
    s.pearl(
      c,
      [x + j * h * 0.206 * Math.cos(angle), y + h * 0.334, z - j * h * 0.206 * Math.sin(angle)],
      [0.179 * h, 0.465 * h, 0.096 * h],
      [0, angle, -j * 0.665],
      6,
    )
  }
}
export function flower(s: Clay, x: number, y: number, z: number, h: number, c: Tint, detail = false) {
  s.stick(0x448849, [x, y, z], [x, y + h, z], h * 0.035, h * 0.022, 5)
  if (detail) sprout(s, x, y + 0.139 * h, z, h * 0.65, 0x519b55, 0)
  const radius = h * (detail ? 0.27 : 0.336)
  for (let i = 0; i < (detail ? 8 : 5); i++) {
    const a = (i * 6.283) / (detail ? 8 : 5)
    const xx = x + Math.sin(a) * radius * 0.658,
      zz = z + Math.cos(a) * radius * 0.658
    s.pearl(
      c,
      [xx, y + h + 0.04 * h * Math.cos(a), zz],
      [radius * 0.39, radius * 0.272, radius * 0.728],
      [-0.24, a, 0],
      6,
    )
  }
  s.pearl(
    detail ? 0x914529 : 0xffaf2a,
    [x, y + h + 0.022 * h, z],
    [radius * 0.546, radius * 0.412, radius * 0.546],
    [0, 0, 0],
    8,
  )
}
export function mushroom(s: Clay, x: number, y: number, z: number, h: number, c: Tint) {
  s.taper(0xffedd8, [x, y + h * 0.388, z], h * 0.108, h * 0.18, h * 0.746, 10)
  s.ring(0xf9dabb, [x, y + 0.48 * h, z], h * 0.145, h * 0.028)
  s.pearl(0xfde3c7, [x, y + h * 0.695, z], [h * 0.448, h * 0.111, h * 0.448])
  s.pearl(c, [x, y + h * 0.817, z], [h * 0.485, h * 0.278, h * 0.485], [0, 0, 0], 13)
  for (let i = 0; i < 5; i++) {
    const a = i * 1.256
    s.pearl(
      0xffefcf,
      [x + h * 0.294 * Math.cos(a), y + h * 1.026, z + h * 0.294 * Math.sin(a)],
      [h * 0.081, h * 0.034, h * 0.072],
      [0, 0, 0],
      6,
    )
  }
  if (h > 0.38) {
    for (let j = 0; j < 10; j++) {
      const a = (j * Math.PI) / 5 + 0.277
      const r = h * (j % 2 ? 0.057 : 0.032)
      s.pearl(
        0xffffdc,
        [x + Math.cos(a) * h * 0.438, y + h * (j % 2 ? 0.921 : 0.886), z + Math.sin(a) * h * 0.438],
        [r, r * 0.48, r],
        [-0.7, Math.PI / 2 - a, 0],
        6,
      )
    }
  }
  s.pearl(0xffefcf, [x, y + h * 1.084, z], [h * 0.103, h * 0.026, h * 0.103])
}
export function fence(s: Clay, x: number, z: number, angle: number, w: number) {
  const dir = (d: number, h: number): Vec => [x + Math.cos(angle) * d, h, z + Math.sin(angle) * d]
  for (const j of [-1, 0, 1]) {
    const a = dir(j * w * 0.5, 0.154)
    s.brick(0xac6938, a, [0.086, 0.355, 0.086], [0, -angle, 0])
    s.taper(0xe8bb7e, [a[0], 0.35, a[2]], 0, 0.065, 0.068, 4, [0, Math.PI / 4 - angle, 0])
  }
  for (const h of [0.105, 0.24]) s.stick(0xefbd78, dir(-w * 0.593, h), dir(w * 0.593, h), 0.026)
}
export function groundcover(s: Clay, p: Palette, rnd: Random, rich: boolean) {
  const n = rich ? 18 : 7
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + rnd(),
      r = rich ? 0.19 + rnd() * 0.574 : 0.632 + rnd() * 0.18
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r
    if (i % 4 === 0) {
      s.pebble(i % 8 ? 0xf3d8a6 : 0xdfceb0, [x, 0.031, z], [0.108, 0.06, 0.076], [0, a, 0])
    } else if (i % 6 === 0 || (rich && i % 3 === 0)) {
      flower(s, x, 0.01, z, 0.138 + rnd() * 0.1, pick(p.flowers, rnd))
    } else sprout(s, x, 0, z, 0.075 + rnd() * 0.14, mix(p.grass, 0x498347, 0.33 + rnd() * 0.44), a)
  }
}
