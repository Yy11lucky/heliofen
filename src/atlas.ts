// Pointy-top axial hex coordinates. All six direction arrays are clockwise
// when seen from above. Water, shadows, sun lenses and paths share this frame.
export type Axial = [number, number]
export const dirs: Axial[] = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
]
export const mod = (x: number, n: number) => ((x % n) + n) % n
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
export const hex = (q: number, r: number) => q + ',' + r
export const worldXZ = (q: number, r: number): Axial => [Math.sqrt(3) * (q + r * 0.5), 1.5 * r]
export const distance = (q: number, r: number) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r))
export function around(q: number, r: number) {
  return dirs.map(([a, b]) => hex(q + a, r + b))
}
export function rand(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    return s / 4294967296
  }
}
export const types = ['canal', 'sunbud', 'wood', 'morel', 'hive', 'mill', 'lens', 'lodge'] as const
export type Build = (typeof types)[number]
export type Kind = Build | 'spring' | 'rock' | 'altar' | 'field'
export type Need = 'day' | 'shade' | 'ray'
export type Sky = 'clear' | 'rain' | 'wind' | 'mist' | 'warm'
export type Theme = 'meadow' | 'peach' | 'dusk' | 'snow' | 'aqua'
export type Target = [number, number, Need]
export type Chart = {
  id: string
  name: [string, string]
  theme: Theme
  seed: number
  radius: number
  days: number
  goal: number
  altars: Target[]
  rocks: Axial[]
  holes: Axial[]
  wells: Axial[]
  cycle: Sky[]
  open: number
  start: number
}
export const campaign: Chart[] = [
  {
    id: '1',
    name: ['露水庭院', 'Dewdrop Court'],
    theme: 'meadow',
    seed: 301,
    radius: 2,
    days: 8,
    goal: 104,
    altars: [[2, -1, 'day']],
    rocks: [[-2, 2]],
    holes: [],
    wells: [],
    cycle: ['clear', 'clear', 'rain', 'warm', 'wind'],
    open: 3,
    start: 4,
  },
  {
    id: '2',
    name: ['杏色溪谷', 'Apricot Run'],
    theme: 'peach',
    seed: 811,
    radius: 3,
    days: 9,
    goal: 168,
    altars: [
      [3, -2, 'day'],
      [-2, 2, 'shade'],
    ],
    rocks: [
      [-2, 1],
      [1, -2],
    ],
    holes: [
      [3, 0],
      [-3, 3],
    ],
    wells: [],
    cycle: ['warm', 'clear', 'mist', 'clear', 'wind'],
    open: 5,
    start: 0,
  },
  {
    id: '3',
    name: ['风车海岬', 'Windmill Cape'],
    theme: 'aqua',
    seed: 741,
    radius: 3,
    days: 10,
    goal: 205,
    altars: [
      [-3, 1, 'day'],
      [1, 2, 'shade'],
      [2, -2, 'day'],
    ],
    rocks: [
      [1, 1],
      [0, -2],
    ],
    holes: [
      [-1, 3],
      [0, -3],
      [-3, 0],
    ],
    wells: [],
    cycle: ['wind', 'wind', 'mist', 'clear', 'rain', 'clear'],
    open: 6,
    start: 4,
  },
  {
    id: '4',
    name: ['折光温室', 'Glasshouse'],
    theme: 'meadow',
    seed: 893,
    radius: 3,
    days: 10,
    goal: 217,
    altars: [
      [2, -2, 'ray'],
      [-3, 1, 'shade'],
      [0, 3, 'day'],
    ],
    rocks: [
      [1, -1],
      [1, 1],
      [-1, 0],
    ],
    holes: [
      [2, 1],
      [-3, 0],
    ],
    wells: [],
    cycle: ['clear', 'mist', 'warm', 'clear', 'rain', 'clear'],
    open: 7,
    start: 3,
  },
  {
    id: '5',
    name: ['薄暮邮局', 'Eventide Post'],
    theme: 'dusk',
    seed: 7192,
    radius: 3,
    days: 11,
    goal: 255,
    altars: [
      [3, -1, 'ray'],
      [-2, -1, 'day'],
      [0, 3, 'shade'],
    ],
    rocks: [
      [-1, 2],
      [-3, 3],
      [1, -2],
      [2, -1],
    ],
    holes: [
      [0, 2],
      [-2, 0],
      [2, -3],
    ],
    wells: [],
    cycle: ['mist', 'warm', 'clear', 'mist', 'clear', 'wind'],
    open: 8,
    start: 2,
  },
  {
    id: '6',
    name: ['雪松静湾', 'Cedar Sound'],
    theme: 'snow',
    seed: 189,
    radius: 3,
    days: 11,
    goal: 295,
    altars: [
      [-3, 2, 'ray'],
      [3, 0, 'shade'],
      [-1, -2, 'shade'],
      [2, -3, 'day'],
    ],
    rocks: [
      [-1, -1],
      [-2, 1],
      [2, -2],
    ],
    holes: [
      [1, 2],
      [0, 3],
      [-3, 0],
    ],
    wells: [[1, 1]],
    cycle: ['mist', 'mist', 'wind', 'clear', 'warm'],
    open: 8,
    start: 1,
  },
  {
    id: '7',
    name: ['双泉果园', 'Twinwell Orchard'],
    theme: 'peach',
    seed: 495,
    radius: 4,
    days: 12,
    goal: 331,
    altars: [
      [-4, 2, 'ray'],
      [-1, -3, 'day'],
      [2, 2, 'shade'],
      [4, -2, 'ray'],
    ],
    rocks: [
      [0, -2],
      [1, 1],
      [-2, 0],
      [3, -2],
    ],
    holes: [
      [-3, 4],
      [-2, 4],
      [-1, 4],
      [0, 4],
      [1, -4],
      [0, -4],
      [4, 0],
    ],
    wells: [[-2, 2]],
    cycle: ['clear', 'mist', 'warm', 'warm', 'wind', 'rain'],
    open: 8,
    start: 3,
  },
  {
    id: '8',
    name: ['云舟渡口', 'Cloud Ferry'],
    theme: 'aqua',
    seed: 543,
    radius: 4,
    days: 13,
    goal: 362,
    altars: [
      [0, 4, 'day'],
      [4, -1, 'shade'],
      [-4, 3, 'ray'],
      [1, -4, 'ray'],
      [-3, -1, 'shade'],
    ],
    rocks: [
      [0, -3],
      [-1, 1],
      [2, 0],
      [-3, 2],
      [-2, 0],
    ],
    holes: [
      [-4, 0],
      [3, 0],
      [3, 1],
      [-1, -2],
      [-1, 4],
      [-4, 4],
      [2, -4],
    ],
    wells: [],
    cycle: ['wind', 'mist', 'clear', 'warm', 'wind'],
    open: 8,
    start: 0,
  },
  {
    id: '9',
    name: ['永昼之心', 'Heart of Summer'],
    theme: 'dusk',
    seed: 2501,
    radius: 4,
    days: 16,
    goal: 444,
    altars: [
      [0, -4, 'ray'],
      [4, -4, 'shade'],
      [4, 0, 'ray'],
      [0, 4, 'day'],
      [-4, 4, 'shade'],
      [-4, 0, 'ray'],
    ],
    rocks: [
      [-2, 1],
      [3, -3],
      [0, 2],
      [-2, -1],
      [1, -3],
      [2, 0],
    ],
    holes: [
      [2, -2],
      [-2, 3],
      [1, 2],
      [-3, 1],
      [3, -1],
      [-1, -2],
    ],
    wells: [],
    cycle: ['mist', 'clear', 'warm', 'wind', 'clear', 'mist', 'warm'],
    open: 8,
    start: 4,
  },
]
export function daySeed(date = new Date()) {
  return Number(date.toISOString().slice(0, 10).replaceAll('-', ''))
}
// Open gardens use a seeded coastline. Preserve a connected network of
// buildable hexes and leave each beacon two approaches for water and light.
function archipelago(seed: number): Chart {
  const rng = rand(Math.imul(seed, 0x9e3779b1))
  const draw = (n: number) => Math.floor(rng() * n)
  const radius = 3 + draw(2),
    side = radius * 6
  const ring: Axial[] = [],
    cells = new Map<string, Axial>()
  for (let q = -radius; q <= radius; q++)
    for (let r = -radius; r <= radius; r++) {
      if (distance(q, r) <= radius) cells.set(hex(q, r), [q, r])
    }
  for (let d = 0; d < 6; d++) {
    const [q, r] = dirs[d],
      [x, y] = dirs[(d + 2) % 6]
    for (let step = 0; step < radius; step++) ring.push([q * radius + step * x, r * radius + step * y])
  }
  const offset = draw(side),
    size = radius + draw(2),
    requirements: Need[] = ['day', 'ray', 'shade']
  const altars: Target[] = []
  const free = new Set(cells.keys())
  for (let i = 0; i < size; i++) {
    const [q, r] = ring[(offset + Math.floor((i * side) / size) + draw(2)) % side]
    altars.push([q, r, requirements[i % 3]])
    free.delete(hex(q, r))
  }
  const ready = () => {
    const queue = ['0,0'],
      seen = new Set(queue)
    for (let i = 0; i < queue.length; i++) {
      for (const id of around(...cells.get(queue[i])!)) {
        if (free.has(id) && !seen.has(id)) {
          seen.add(id)
          queue.push(id)
        }
      }
    }
    return (
      seen.size === free.size &&
      altars.every(([q, r]) => around(q, r).filter((id) => free.has(id)).length >= 2)
    )
  }
  const holes: Axial[] = [],
    rocks: Axial[] = [],
    wells: Axial[] = []
  const candidates = Array.from(free).filter((id) => distance(...cells.get(id)!) > 1)
  for (let j = candidates.length - 1; j > 0; j--) {
    const k = draw(j + 1)
    ;[candidates[j], candidates[k]] = [candidates[k], candidates[j]]
  }
  const erosion = radius + draw(radius + 2)
  const crags = radius - 1 + draw(3)
  for (const id of candidates) {
    if (holes.length >= erosion && rocks.length >= crags) break
    const point = cells.get(id)!
    const coastal =
      distance(...point) === radius ||
      around(...point).some((k) => holes.some(([x, y]) => hex(x, y) === k))
    const list = coastal && holes.length < erosion ? holes : rocks.length < crags ? rocks : null
    if (!list) continue
    free.delete(id)
    if (ready()) list.push(point)
    else free.add(id)
  }
  if (draw(3) !== 0) {
    const sites = candidates.filter((k) => free.has(k) && distance(...cells.get(k)!) < radius)
    if (sites.length) wells.push(cells.get(sites[draw(sites.length)])!)
  }
  const seasons: Sky[] = ['clear', 'rain', 'mist', 'wind', 'warm']
  const themes: Theme[] = ['meadow', 'peach', 'dusk', 'snow', 'aqua']
  return {
    id: 's' + seed,
    seed,
    name: ['自由花园', 'Open garden'],
    theme: themes[draw(themes.length)],
    days: 0,
    goal: 0,
    radius,
    open: 8,
    holes,
    rocks,
    wells,
    altars,
    start: draw(6),
    cycle: Array.from({ length: 9 }, () => seasons[draw(seasons.length)]),
  }
}
const gardens = new Map<number, Chart>()
export function custom(seed: number, daily = false): Chart {
  if (!daily) {
    if (!gardens.has(seed)) {
      if (gardens.size >= 24) gardens.delete(gardens.keys().next().value!)
      gardens.set(seed, archipelago(seed))
    }
    return gardens.get(seed)!
  }
  const rng = rand(seed),
    base = campaign[3 + Math.floor(rng() * 3)]
  const turns = Math.floor(rng() * 6)
  function rotate([x, y]: Axial): Axial {
    for (let j = 0; j < turns; j++) [x, y] = [-y, x + y]
    return [x, y]
  }
  const themes: Theme[] = ['meadow', 'peach', 'dusk', 'snow', 'aqua']
  return {
    ...base,
    id: 'd' + seed,
    name: ['今日漂流岛', 'Daily drift'],
    theme: themes[Math.floor(rng() * themes.length)],
    days: 12,
    goal: 300,
    seed,
    start: Math.floor(rng() * 6),
    open: 8,
    cycle: Array.from(
      { length: 9 },
      () => ['clear', 'wind', 'mist', 'warm', 'rain'][Math.floor(rng() * 5)] as Sky,
    ),
    holes: base.holes.map(rotate),
    rocks: base.rocks.map(rotate),
    wells: base.wells.map(rotate),
    altars: base.altars.map(([x, y, need]) => [...rotate([x, y]), need]),
  }
}
export function chartById(id: string) {
  const chart = campaign.find((c) => c.id === id)
  if (chart) return chart
  if (/^[ds]\d{1,9}$/.test(id)) return custom(Number(id.slice(1)), id.startsWith('d'))
  throw new Error('Unknown island')
}
export function weather(c: Chart, day: number) {
  const sun = mod(c.start + day - 1, 6)
  return { sun, sky: c.cycle[(day - 1) % c.cycle.length] }
}
