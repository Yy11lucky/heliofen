import * as T from 'three'
import { Clay, light, mix } from './clay.ts'
import type { Vec } from './clay.ts'
import type { Palette } from './flora.ts'
const pine = 0x185c55,
  walnut = 0x603831,
  ochre = 0xbe703d,
  brass = 0xf8aa2b,
  milk = 0xfff0c6,
  green = 0x427646,
  rose = 0xf86556,
  ocean = 0x19828d
const vertical: Vec = [0, 0, 0],
  forward: Vec = [Math.PI / 2, 0, 0]

// A cupped terracotta pantile. The curved lip hangs below the roof course.
// It is shared while baking, so a whole cottage stays a single solid draw.
function pantile() {
  const geo = new T.BufferGeometry(),
    vertices: number[] = [],
    faces: number[] = []
  const count = 9
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < count; i++) {
      const t = (i / (count - 1)) * 2 - 1,
        roll = Math.sqrt(Math.max(0, 1 - t * t))
      const x = [-0.142, 0.059, 0.084 + roll * 0.071, 0.078 + roll * 0.065][row]
      const y = [0.024, 0.051, 0.049, 0.012][row] + 0.041 * roll
      vertices.push(x, y, t * 0.0998)
      const n = row * count + i
      if (i < count - 1 && row < 3) faces.push(n, n + 1, n + count + 1, n, n + count + 1, n + count)
    }
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}
const tile = pantile()

export function tileRoof(s: Clay, palette: Palette, side: number) {
  const roof = palette.accent
  // Lower courses are darker near the overhang. There are no overlapping
  // coplanar faces between the roof timbers and the curved clay pieces.
  s.brick(light(roof, 0.53), [side * 0.346, 1.191, 0], [0.922, 0.098, 1.21], [0, 0, -side * 0.735])
  for (let j = 0; j < 4; j++) {
    const x = 0.111 + j * 0.157,
      y = 1.397 - j * 0.142
    for (let k = 0; k < 6; k++) {
      const col = mix(roof, 0xffb257, ((j * 7 + k * 13) % 11) * 0.016)
      s.add(
        tile,
        light(col, 1.02 - 0.061 * j + 0.024 * ((k + j) % 4)),
        [x * side, y, k * 0.2 - 0.5],
        [1, 1, 1],
        [0, side > 0 ? 0 : Math.PI, -0.736],
      )
    }
  }
  const rim: Vec = [0, 0, -side * 0.738]
  for (const end of [-1, 1]) {
    s.brick(walnut, [side * 0.343, 1.095, 0.602 * end], [0.963, 0.113, 0.054], rim)
    s.brick(ochre, [side * 0.343, 1.119, 0.632 * end], [0.976, 0.036, 0.032], rim)
    for (let k = 0; k < 4; k++)
      s.pearl(
        brass,
        [side * (0.122 + 0.164 * k), 1.29 - 0.149 * k, 0.65 * end],
        [0.016, 0.018, 0.012],
        vertical,
        6,
      )
  }
  // Lanterns and timber brackets on the gable ends.
  s.brick(ochre, [side * 0.452, 0.716, 0.491], [0.065, 0.27, 0.074], [0, 0, -side * 0.81])
  s.brick(pine, [side * 0.56, 0.444, -0.217], [0.052, 0.384, 0.227])
  s.brick(0xffbf69, [side * 0.597, 0.458, -0.217], [0.022, 0.293, 0.162])
  s.brick(milk, [side * 0.612, 0.458, -0.217], [0.025, 0.02, 0.17])
  s.brick(milk, [side * 0.611, 0.458, -0.217], [0.025, 0.307, 0.02])
}

export function porch(s: Clay, palette: Palette) {
  for (let i = 0; i < 7; i++) {
    const z = -0.543 + 0.181 * i
    s.taper(light(palette.accent, 1.08 - (i % 2) * 0.14), [0, 1.498, z], 0.074, 0.092, 0.19, 13, forward)
  }
  for (let i = 0; i < 4; i++) {
    const y = 1.253 + i * 0.083
    s.brick(i % 2 ? 0x8e4b3b : 0xac5c43, [-0.391, y, -0.26], [0.211, 0.072, 0.225])
    s.brick(0xe0ac83, [-0.391, y - 0.037, -0.26], [0.21, 0.011, 0.225])
    s.brick(0xe4ae89, [-0.391 + 0.054 * (i % 2 ? 1 : -1), y, -0.143], [0.012, 0.071, 0.009])
  }
  s.brick(0x452520, [-0.391, 1.66, -0.26], [0.172, 0.016, 0.173])
  s.taper(0xffda94, [0, 1.003, 0.51], 0.081, 0.081, 0.013, 18, forward)
  s.brick(pine, [0, 1.003, 0.523], [0.014, 0.173, 0.011])
  s.brick(pine, [0, 1.003, 0.523], [0.173, 0.016, 0.011])
  s.ring(milk, [-0.213, 0.473, 0.537], 0.064, 0.013, vertical, 12)
  s.taper(0xffca5b, [-0.213, 0.473, 0.544], 0.051, 0.051, 0.012, 14, forward)
  s.brick(ochre, [-0.213, 0.212, 0.538], [0.214, 0.031, 0.022])
  s.brick(ochre, [-0.213, 0.39, 0.538], [0.214, 0.022, 0.022])
  // Window shutters with an herb box and a trailing nasturtium.
  for (const side of [-1, 1]) {
    const x = 0.229 + side * 0.203
    s.brick(pine, [x, 0.462, 0.483], [0.088, 0.308, 0.066])
    for (let j = 0; j < 5; j++)
      s.brick(ocean, [x, 0.374 + j * 0.044, 0.527], [0.067, 0.023, 0.021], [0.23, 0, 0])
    s.brick(ochre, [0.229 + side * 0.164, 0.245, 0.524], [0.036, 0.096, 0.052], [0.436, 0, 0])
  }
  s.brick(0x935237, [0.229, 0.307, 0.618], [0.429, 0.044, 0.036])
  for (let j = 0; j < 10; j++) {
    const x = 0.05 + j * 0.04,
      y = 0.341 + Math.sin(3.7 * j) * 0.028
    s.pearl(
      j % 2 ? green : 0x74a446,
      [x, y, 0.613],
      [0.049, 0.031, 0.026],
      [0, 0, Math.sin(j) * 0.72],
      6,
    )
    if (j % 3 === 1)
      s.pearl(j === 4 ? milk : rose, [x, y + 0.049, 0.618], [0.036, 0.031, 0.025], vertical, 7)
  }
  for (let j = 0; j < 9; j++) {
    const x = 0.552 - Math.max(0, j - 3) * 0.039 + 0.019 * Math.sin(j * 3)
    const y = 0.78 - j * 0.073
    s.pearl(
      j % 2 ? green : 0x6ea742,
      [x, y, 0.488 + (j > 3 ? 0.096 : 0)],
      [0.053, 0.073, 0.036],
      [0, 0, j % 2 ? 0.61 : -0.54],
      7,
    )
    if (j === 2 || j === 5)
      s.pearl(rose, [x + 0.034, y, 0.552 + (j > 3 ? 0.064 : 0)], [0.041, 0.038, 0.04], vertical, 7)
  }
  const hook: Vec = [-0.408, 0.656, 0.688]
  s.stick(walnut, [-0.408, 0.655, 0.438], hook, 0.017)
  s.stick(walnut, hook, [-0.408, 0.56, 0.688], 0.01)
  s.taper(brass, [-0.408, 0.554, 0.688], 0.027, 0.083, 0.062, 8)
  s.pearl(0xffdf87, [-0.408, 0.489, 0.688], [0.06, 0.077, 0.06])
  s.taper(walnut, [-0.408, 0.432, 0.688], 0.055, 0.031, 0.028, 8)
  for (let j = 0; j < 3; j++)
    s.pebble(
      0xe0b98c,
      [-0.204 + 0.023 * Math.sin(j), 0.024, 0.739 + j * 0.079],
      [0.162 - 0.019 * j, 0.034, 0.076],
    )
}

// The three balcony levels and their braces still read from overhead.
export function millwork(s: Clay, up: boolean) {
  const radius = up ? 0.575 : 0.499
  s.taper(walnut, [0, 0.985, 0], radius + 0.03, radius - 0.019, 0.086, 24)
  s.ring(ochre, [0, 1.022, 0], radius, 0.027)
  if (!up) s.ring(walnut, [0, 1.167, 0], radius, 0.019)
  s.ring(brass, [0, 1.606, 0], 0.452, 0.029)
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6
    const at = (r: number, h: number): Vec => [Math.sin(a) * r, h, Math.cos(a) * r]
    s.stick(walnut, at(0.389, 0.81), at(radius, 0.97), 0.022)
    if (!up) s.stick(ochre, at(radius, 1.022), at(radius, 1.165), 0.014)
    s.stick(j % 2 ? 0xfb974c : 0xee8132, at(0.457, 1.623), at(0.061, 2.069), 0.014)
    if (j % 3 === 1) {
      s.brick(pine, at(0.358, 1.344), [0.163, 0.246, 0.078], [0, a, 0])
      s.brick(0xffc75e, at(0.402, 1.344), [0.109, 0.181, 0.03], [0, a, 0])
      s.brick(walnut, at(0.42, 1.344), [0.014, 0.194, 0.015], [0, a, 0])
    }
    const angle = a + Math.PI / 12
    s.brick(
      j % 3 ? 0xb96434 : 0x8b4835,
      [Math.sin(angle) * 0.501, 0.135, Math.cos(angle) * 0.501],
      [0.256, 0.11, 0.084],
      [0, angle, 0],
    )
  }
  for (let i = 0; i < 2; i++)
    s.brick(ochre, [0, 0.153 - i * 0.063, 0.487 + 0.088 * i], [0.334, 0.078, 0.176], vertical, true)
  s.pearl(brass, [0.063, 0.331, 0.519], [0.028, 0.025, 0.023])
  s.taper(0xffce75, [0, 0.462, 0.506], 0.044, 0.044, 0.031, 10, forward)
  s.stick(walnut, [0, 2.05, 0], [0, 2.302, 0], 0.017)
  s.tri(rose, [0, 2.284, 0], [0.234, 2.258, 0], [0, 2.176, 0])
  s.pearl(brass, [0, 2.305, 0], [0.034, 0.034, 0.034])
}

export function spinner(s: Clay, up: boolean) {
  s.ring(brass, [0, 0, 0.131], 0.118, 0.018, vertical, 18)
  for (let j = 0; j < 4; j++) {
    const a = j * Math.PI * 0.5
    const pt = (x: number, y: number, z = 0.056): Vec => [
      Math.cos(a) * x - Math.sin(a) * y,
      Math.cos(a) * y + Math.sin(a) * x,
      z,
    ]
    s.stick(walnut, pt(0.116, 0, 0.025), pt(0.312, 0.201, 0.041), 0.016)
    s.brick(pine, pt(0.882, 0.109, 0.019), [0.052, 0.189, 0.026], [0, 0, a])
    s.brick(pine, pt(0.949, 0.109, 0.019), [0.02, 0.189, 0.026], [0, 0, a])
    s.stick(up ? milk : 0xde9852, pt(0.33, 0.023), pt(0.83, 0.208), 0.009)
    s.pearl(brass, pt(0.165, 0), [0.022, 0.022, 0.019], vertical, 6)
  }
}

export function gondola(s: Clay) {
  const tomato = 0xe5532a
  for (const side of [-1, 1]) {
    for (const radius of [0.455, 1.115]) {
      const y = 0.709 * Math.sqrt(1 - (radius / 1.562) ** 2)
      s.ring(radius < 1 ? brass : tomato, [side * radius, 0, 0], y, 0.03, [0, Math.PI / 2, 0])
    }
    for (let j = 0; j < 5; j++) {
      const theta = (j - 2) * 0.37
      s.stick(walnut, [side * 0.44, -0.766, 0.169], [side * 0.45 + theta * 0.171, -0.48, 0.469], 0.012)
    }
    s.brick(walnut, [0, -0.682, 0.239 * side], [0.92, 0.059, 0.044])
    s.brick(brass, [0, -0.863, 0.221 * side], [0.843, 0.029, 0.051])
    for (let j = 0; j < 4; j++) {
      const x = -0.296 + 0.195 * j
      s.ring(brass, [x, -0.771, 0.251 * side], 0.051, 0.012, vertical, 12)
      s.pearl(0xb8fffa, [x, -0.771, 0.249 * side], [0.044, 0.044, 0.022], vertical, 8)
    }
    s.brick(tomato, [1.27, -0.031, 0.34 * side], [0.525, 0.089, 0.46], [0, -side * 0.13, 0], true)
  }
  s.pearl(pine, [-1.524, 0, 0], [0.105, 0.19, 0.189])
  s.pearl(brass, [-1.59, 0, 0], [0.105, 0.132, 0.13])
  s.stick(walnut, [-0.111, -0.925, 0], [-0.111, -1.19, 0], 0.023)
  s.pearl(brass, [-0.111, -1.213, 0], [0.088, 0.122, 0.091])
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4
    s.stick(
      brass,
      [0.223 * Math.cos(t), 0.223 * Math.sin(t), 0.723],
      [0.303 * Math.cos(t), 0.303 * Math.sin(t), 0.695],
      0.017,
    )
  }
}
