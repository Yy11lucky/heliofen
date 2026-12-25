import * as T from 'three'
import { bankside, cascade } from './water.ts'
import { Contacts } from './contacts.ts'
import { Clay, light, mix, glowMat, glazeMat } from './clay.ts'
import type { Vec } from './clay.ts'
import { apple, fir, pick } from './flora.ts'
import type { Palette } from './flora.ts'
import { campaign, around, rand, distance, worldXZ } from './atlas.ts'
import type { Kind } from './atlas.ts'
import { starting } from './garden.ts'
import type { State, Projection, Tile } from './garden.ts'

export function postcard() {
  const s = starting(campaign[0])
  const design: Record<string, Kind> = {
    '0,-2': 'wood',
    '1,-2': 'field',
    '2,-2': 'rock',
    '-1,-1': 'field',
    '0,-1': 'mill',
    '1,-1': 'lodge',
    '2,-1': 'wood',
    '-2,0': 'wood',
    '-1,0': 'sunbud',
    '0,0': 'spring',
    '1,0': 'hive',
    '2,0': 'field',
    '-2,1': 'lodge',
    '-1,1': 'canal',
    '0,1': 'sunbud',
    '1,1': 'wood',
    '-2,2': 'morel',
    '-1,2': 'canal',
    '0,2': 'field',
  }
  for (const [id, kind] of Object.entries(design))
    s.tiles[id] = { ...s.tiles[id], kind, level: kind === 'lodge' ? 2 : 1 }
  s.tiles['-1,0'].level = 2
  s.tiles['0,1'].level = 2
  return s
}
export function groundPoint(t: Tile, h: number): Vec {
  const [x, z] = worldXZ(t.q, t.r)
  return [x, h, z]
}
export function terrain(s: State, p: Palette, radius: number, hero: boolean) {
  const lawn = new Clay(),
    base = new Clay(),
    rnd = rand(856 + radius * 17)
  const count = Object.values(s.tiles).length
  for (const t of Object.values(s.tiles)) {
    const [x, z] = worldXZ(t.q, t.r),
      d = distance(t.q, t.r) / radius
    const h = (1 - d) * 1.43 + 0.856 + rnd() * 0.645
    const clay = light(p.stone, 0.89 + rnd() * 0.39)
    base.taper(clay, [x, -h * 0.48 - 0.314, z], 0.966, 0.838, h, 6, [0, 0, 0], true)
    base.taper(
      light(clay, 0.61),
      [x, -h - 0.291, z],
      0.822,
      0.419,
      0.4 + rnd() * 0.564,
      6,
      [0, 0, 0],
      true,
    )
    base.taper(
      light(clay, 0.78),
      [x, -h - 0.964, z],
      0.509,
      0.05,
      0.747 + rnd() * 0.613,
      6,
      [0, 0, 0],
      true,
    )
    base.taper(mix(clay, 0xebac68, 0.6), [x, -0.294, z], 0.993, 0.967, 0.33, 6, [0, 0, 0], true)
    base.taper(mix(p.grass, 0x618032, 0.52), [x, -0.155, z], 1.004, 0.975, 0.157, 6, [0, 0, 0], true)
    const top = light(p.grass, 0.912 + rnd() * 0.165)
    lawn.taper(top, [x, -0.08, z], 0.961, 0.998, 0.161, 6, [0, 0, 0], true)
    if (!hero) {
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3
        lawn.pearl(
          0xf2efae,
          [x + 0.893 * Math.sin(a), 0.008, z + 0.893 * Math.cos(a)],
          [0.031, 0.016, 0.031],
          [0, 0, 0],
          6,
        )
      }
    }
    const near = around(t.q, t.r)
    for (let j = 0; j < 6; j++) {
      if (s.tiles[near[j]]) continue
      const a = (j * Math.PI) / 3
      for (let i = 0; i < 3; i++) {
        const u = (i - 1) * 0.29,
          b = 0.125 + rnd() * 0.211
        const xx = x + Math.cos(a) * 0.877 - Math.sin(a) * u,
          zz = z + Math.sin(a) * 0.877 + Math.cos(a) * u
        // Keep the spillway open instead of growing vines through the falls.
        if (hero && t.q === -1 && t.r === 2 && zz > 3.4 && Math.abs(xx) < 0.538) continue
        if (rnd() > 0.28)
          base.pebble(
            mix(p.grass, 0x447438, 0.32 + rnd() * 0.41),
            [xx, -0.132, zz],
            [b, b * 0.69, b],
            [0, a, 0],
          )
        if (rnd() > 0.59) {
          const length = 2 + Math.floor(rnd() * 7)
          for (let k = 0; k < length; k++) {
            const v = (1 - k / (length + 1)) * 0.132
            const along = k % 2 ? 1 : -1
            const pos: Vec = [
              xx + Math.cos(a) * 0.136 + Math.sin(a) * along * v * 0.61,
              -0.25 - 0.139 * k,
              zz + Math.sin(a) * 0.135 - Math.cos(a) * along * v * 0.61,
            ]
            base.pearl(
              k % 2 ? 0x509144 : 0x83ab40,
              pos,
              [v * 1.316, v * 1.47, v * 0.627],
              [0, Math.PI * 0.5 - a, along * 0.594],
              7,
            )
            if (k === length - 2 && i === 0) {
              base.pearl(0xff9b47, [pos[0], pos[1] - 0.074, pos[2]], [0.064, 0.086, 0.071], [0, a, 0], 7)
            }
          }
        } else if (rnd() > 0.6) {
          base.pebble(
            light(clay, 1.2),
            [xx, -0.951, zz],
            [0.286, 0.41 + rnd() * 0.417, 0.28],
            [0.156, a, 0.18],
          )
        }
      }
    }
  }
  if (count > 19)
    base.taper(p.stone, [0, -2.2, 0], radius * 0.979, radius * 0.377, 1.68, 9, [0, 0, 0], true)
  const root = new T.Group()
  root.add(base.mesh(), lawn.mesh())
  return root
}
// The pool and its outlets share a centre, so the union is star-shaped.
// Trace the outer edge once per layer to keep banks out of Y and T junctions.
function basin(
  layer: Clay,
  tone: number,
  x: number,
  y: number,
  z: number,
  ports: number[],
  pool: number,
  half: number,
) {
  const end = Math.sqrt(3) / 2 + 0.001
  const angles = Array.from({ length: 48 }, (_, i) => (i * Math.PI) / 24)
  for (const a of ports) {
    const corner = Math.atan2(half, end)
    angles.push(a - corner, a + corner)
  }
  const points = angles
    .map((a) => (a + Math.PI * 2) % (Math.PI * 2))
    .sort((a, b) => a - b)
    .map((theta): Vec => {
      let r = pool
      for (const a of ports) {
        const cos = Math.cos(theta - a)
        if (cos > 0) r = Math.max(r, Math.min(end / cos, half / Math.abs(Math.sin(theta - a))))
      }
      return [x + r * Math.cos(theta), y, z + r * Math.sin(theta)]
    })
  for (let i = 0; i < points.length; i++)
    layer.tri(tone, [x, y, z], points[(i + 1) % points.length], points[i])
}
export function irrigation(s: State, f: Projection, hero = false) {
  const contact = new Contacts()
  const river = new Clay(),
    bank = new Clay(),
    rays = new Clay()
  const root = new T.Group()
  for (const [id, t] of Object.entries(s.tiles)) {
    const point = groundPoint(t, 0),
      [x, , z] = point,
      wet = f.stats[id].linked
    if (t.kind === 'canal' || t.kind === 'spring') {
      const ports: number[] = []
      for (const [i, k] of around(t.q, t.r).entries()) {
        const to = s.tiles[k]
        if (!to || !['canal', 'spring'].includes(to.kind)) continue
        const a = (i * Math.PI) / 3
        ports.push(a)
      }
      if (hero && id === '-1,2') ports.push(Math.PI / 2)
      if (t.kind === 'canal') bankside(bank, x, z, ports, wet, Math.abs(x + 2 * z))
      basin(bank, 0xe7bc77, x, 0.035, z, ports, 0.418, 0.352)
      basin(river, wet ? 0x139dae : 0xab754a, x, 0.058, z, ports, 0.331, 0.281)
      if (hero && id === '-1,2') root.add(cascade(x, z + 0.793))
    }
    if (t.kind !== 'field' && t.kind !== 'canal') {
      const w = t.kind === 'wood' || t.kind === 'rock' || t.kind === 'lodge' ? 0.628 : 0.484
      contact.seed(
        x,
        z,
        Math.min(0.918, w + 0.298),
        t.kind === 'lodge' ? 0.823 : Math.min(0.911, w + 0.29),
      )
    }
  }
  for (const [a, b] of f.beams) {
    const from = groundPoint(s.tiles[a], 1.036),
      to = groundPoint(s.tiles[b], 0.925)
    rays.stick(0x8afffd, from, to, 0.028, 0.017, 6)
    rays.pearl(0xe2fffb, to, [0.101, 0.101, 0.101])
  }
  root.add(bank.mesh(), river.mesh(glazeMat, false), contact.mesh())
  if (f.beams.length) root.add(rays.mesh(glowMat, false))
  return root
}
export function tinyIsland(p: Palette, k: number, snow = false) {
  const s = new Clay(),
    r = rand(k)
  s.taper(light(p.stone, 1.23), [0, -0.52, 0], 1.28, 0.75, 1.09, 8, [0, 0.25, 0], true)
  s.taper(light(p.stone, 0.82), [0.045, -1.39, 0], 0.787, 0.18, 0.745, 7, [0, 0.24, 0], true)
  s.taper(p.grass, [0, 0.063, 0], 1.224, 1.331, 0.245, 8, [0, 0.25, 0], true)
  // Chipped turf, hanging roots and a tiny lookout anchor the satellite isles.
  const ledges = rand(k + 128)
  for (let j = 0; j < 14; j++) {
    const a = (j * Math.PI) / 7,
      x = 1.085 * Math.cos(a),
      z = 1.085 * Math.sin(a)
    const size = 0.13 + 0.21 * ledges()
    s.pebble(light(p.stone, 1.07 + ledges() * 0.51), [x, -0.25, z], [size, 0.24 + ledges() * 0.48, size])
    s.pebble(light(p.grass, 0.86 + ledges() * 0.43), [x, 0.044, z], [size + 0.035, 0.15, size + 0.035])
    if (j % 3 === 1) {
      const leaf = pick(p.leaves, ledges)
      const tip = 3 + Math.floor(ledges() * 5)
      for (let i = 0; i < tip; i++)
        s.pebble(
          light(leaf, 0.82 + 0.42 * ledges()),
          [x * 1.25 + 0.065 * Math.sin(i * 2.2), 0.01 - i * 0.124, z * 1.25],
          [0.143 - 0.01 * i, 0.14, 0.123 - 0.01 * i],
        )
    }
  }
  if (k !== 771) {
    s.taper(0xffe1af, [0, 0.682, 0], 0.245, 0.314, 1.018, 7)
    s.taper(0x664735, [0, 1.184, 0], 0.328, 0.37, 0.108, 7)
    s.taper(0xffcd68, [0, 1.334, 0], 0.212, 0.214, 0.23, 8)
    s.taper(p.accent, [0, 1.626, 0], 0.044, 0.423, 0.413, 7)
    s.stick(0x825444, [0, 1.78, 0], [0, 2.27, 0], 0.024)
    s.tri(p.accent, [0, 2.256, 0], [0.406, 2.145, 0], [0, 2.025, 0])
  }
  for (let j = 0; j < 5; j++) {
    const a = j * 2.1,
      x = 0.7 * Math.cos(a),
      z = 0.696 * Math.sin(a)
    if (j === 3) apple(s, x, 0.1, z, 0.68 + r() * 0.714, p, r, false)
    else fir(s, x, 0.12, z, 0.47 + r(), pick(p.leaves, r), snow)
  }
  for (let j = 0; j < 4; j++)
    s.pebble(
      light(p.stone, 1.44),
      [r() * 1.83 - 0.75, -1.785 - r() * 0.627, r() - 0.5],
      [0.126, 0.243, 0.188],
    )
  return s.mesh()
}
