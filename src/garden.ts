import { dirs, mod, hex, around, distance, weather, types, rand, chartById } from './atlas.ts'
import type { Build, Chart, Kind, Need } from './atlas.ts'
import { photograph, readAlbum, pastSeasons } from './album.ts'
import type { Picture } from './album.ts'
export const costs: Record<Build, [number, number]> = {
  canal: [0, 1],
  sunbud: [1, 1],
  wood: [2, 1],
  morel: [1, 2],
  hive: [4, 3],
  mill: [3, 3],
  lens: [5, 1],
  lodge: [4, 4],
}
export const charms = [
  'rainjar',
  'goldleaf',
  'spores',
  'orchard',
  'gears',
  'star',
  'paths',
  'birds',
] as const
export type Charm = (typeof charms)[number]
export type Tile = {
  q: number
  r: number
  kind: Kind
  level: number
  dir: number
  need?: Need
  awake?: boolean
}
export type State = {
  id: string
  day: number
  light: number
  seed: number
  life: number
  actions: number
  tiles: Record<string, Tile>
  gifts: Charm[]
  offer: Charm[]
  over: boolean
  last: Gain | null
  album: Picture[]
}
export type Gain = { light: number; seed: number; life: number }
export type TileFlux = Gain & {
  linked: boolean
  shade: boolean
  wet: boolean
  ray: boolean
  lit: boolean
  ready: boolean
  source: string | null
}
export type Projection = {
  sun: number
  sky: ReturnType<typeof weather>['sky']
  stats: Record<string, TileFlux>
  beams: [string, string][]
  total: Gain
  awaken: string[]
  awake: number
  network: number
  pool: number
}
export type Action =
  | { type: 'make'; at: string; build: Build; dir: number }
  | { type: 'turn' | 'clear' | 'grow'; at: string }
  | { type: 'gift'; gift: Charm }
  | { type: 'harvest' }
export type Refusal =
  'finished' | 'empty' | 'field' | 'fixed' | 'locked' | 'grown' | 'money' | 'action' | 'pick' | 'invalid'
export function height(t: Tile) {
  switch (t.kind) {
    case 'mill':
    case 'rock':
      return 3
    case 'wood':
      return 1 + t.level
    case 'lodge':
      return 2
    case 'spring':
    case 'lens':
    case 'hive':
      return 1
    default:
      return 0
  }
}
export function starting(c: Chart): State {
  const tiles: State['tiles'] = {}
  for (let r = -c.radius; r <= c.radius; r++)
    for (let q = -c.radius; q <= c.radius; q++) {
      if (distance(q, r) > c.radius || c.holes.some(([a, b]) => a === q && b === r)) continue
      tiles[hex(q, r)] = { q, r, kind: 'field', level: 1, dir: 0 }
    }
  for (const [q, r] of [[0, 0], ...c.wells]) tiles[hex(q, r)].kind = 'spring'
  for (const [q, r] of c.rocks) tiles[hex(q, r)].kind = 'rock'
  for (const [q, r, need] of c.altars)
    Object.assign(tiles[hex(q, r)], { kind: 'altar', need, awake: false })
  return {
    id: c.id,
    day: 1,
    light: 6,
    seed: 6,
    life: 0,
    actions: 2,
    tiles,
    gifts: [],
    offer: [],
    over: false,
    last: null,
    album: [],
  }
}
const fertile = (k: Kind) => k === 'sunbud' || k === 'morel' || k === 'wood'
export function project(state: State, when = state.day): Projection {
  const c = chartById(state.id),
    { sun, sky } = weather(c, when)
  const board = state.tiles,
    stats: Record<string, TileFlux> = {},
    beams: Projection['beams'] = []
  const ids = Object.keys(board),
    water: string[] = [],
    awake = ids.filter((id) => board[id].awake).length
  const gifted = (name: Charm) => state.gifts.includes(name)
  const total: Gain = { light: 2, seed: 2, life: 0 }
  for (const id of ids) {
    stats[id] = {
      lit: false,
      linked: false,
      shade: false,
      wet: sky === 'rain',
      ray: false,
      ready: false,
      light: 0,
      seed: 0,
      life: 0,
      source: null,
    }
    if (board[id].kind === 'spring') {
      water.push(id)
      stats[id].linked = true
    }
  }
  // Breadth-first flood from permanent springs. Rain hydrates fields but never
  // connects a dormant beacon or an isolated stretch of aqueduct.
  for (let i = 0; i < water.length; i++) {
    const t = board[water[i]]
    for (const id of around(t.q, t.r)) {
      const u = board[id],
        f = stats[id]
      if (!u) continue
      if (!f.linked && u.kind === 'canal') water.push(id)
      f.linked = true
      f.wet = true
    }
  }
  for (const source of ids) {
    const t = board[source],
      h = height(t)
    if (!h) continue
    const [dq, dr] = dirs[sun]
    for (let j = 1; j <= h + Number(sky === 'mist'); j++) {
      const id = hex(t.q + dq * j, t.r + dr * j)
      if (!stats[id]) continue
      stats[id].shade = true
      stats[id].source = source
    }
  }
  // Light lenses can wake another lens. The queued set makes cycles harmless.
  const queue = ids.filter((id) => board[id].kind === 'lens' && !stats[id].shade)
  const queued = new Set(queue)
  for (let i = 0; i < queue.length; i++) {
    const src = queue[i],
      t = board[src],
      [dq, dr] = dirs[t.dir]
    let last = src
    for (let j = 1; j <= t.level + 2; j++) {
      const id = hex(t.q + dq * j, t.r + dr * j)
      if (!board[id]) continue
      last = id
      if (board[id].kind === 'rock') break
      stats[id].ray = true
      if (board[id].kind === 'lens') {
        if (!queued.has(id)) {
          queue.push(id)
          queued.add(id)
        }
        break
      }
      if (board[id].kind === 'wood' || board[id].kind === 'mill') break
    }
    if (src !== last) beams.push([src, last])
  }
  const awaken: string[] = []
  for (const id of ids) stats[id].lit = !stats[id].shade || stats[id].ray
  for (const id of ids) {
    const f = stats[id],
      t = board[id],
      n = t.level
    const near = around(t.q, t.r).filter((k) => !!board[k])
    const typesHere = new Set(near.map((k) => board[k].kind))
    switch (t.kind) {
      case 'altar': {
        f.ready = f.linked && (t.need === 'ray' ? f.ray : t.need === 'shade' ? !f.lit : f.lit)
        if (!t.awake && f.ready) {
          awaken.push(id)
          f.life = 12
        } else if (t.awake) f.life = 2
        break
      }
      case 'sunbud':
        if (f.lit) {
          f.light = n + (f.wet ? 1 : 0)
          f.life = (f.wet ? 3 : 1) * n + (gifted('goldleaf') ? 1 : 0)
        } else f.seed = f.wet ? 1 : 0
        break
      case 'wood':
        f.seed = (f.wet ? 2 : 1) * n
        f.life = (f.wet ? 2 : 1) * n + (typesHere.has('wood') && gifted('orchard') ? 2 : 0)
        break
      case 'morel':
        if (!f.lit) {
          f.life = (f.wet ? 5 : 2) * n + (gifted('spores') ? 2 : 0)
          f.seed = n
        } else if (f.wet) f.life = n
        break
      case 'hive': {
        const flowers = near.filter((k) => board[k].kind === 'sunbud' && stats[k].lit).length
        f.life = Math.min(10, 3 * flowers + Number(typesHere.has('wood'))) * n
        f.seed = flowers >= 2 ? n : 0
        break
      }
      case 'mill': {
        const open = 6 - near.filter((k) => height(board[k]) >= 2).length
        f.light = (open >= 4 ? 3 : 1) * n + (sky === 'wind' ? 2 : 0)
        f.life = (open >= 4 ? 3 : 1) * n + (sky === 'wind' ? 3 : 0) + (gifted('gears') ? 2 : 0)
        break
      }
      case 'lens':
        if (queued.has(id)) {
          f.life = (gifted('star') ? 4 : 2) * n
          f.light = n
        }
        break
      case 'lodge': {
        const variety = Array.from(typesHere).filter(
          (k) => types.includes(k as Build) && k !== 'lodge',
        ).length
        f.life = (Math.min(5, variety) + (variety >= 3 ? 3 : 0)) * n
        f.seed = variety >= 3 ? 1 : 0
        break
      }
      case 'canal':
        if (f.linked && gifted('paths')) f.life = 1
        break
    }
    if (fertile(t.kind)) {
      if (f.wet && gifted('rainjar')) f.life++
      if (f.lit && sky === 'warm') f.light++
      if (f.ray && gifted('star')) f.life += 2
    }
    total.light += f.light
    total.seed += f.seed
    total.life += f.life
  }
  const pool = ids.filter((k) => stats[k].wet).length
  if (gifted('birds'))
    total.life += Math.min(
      8,
      new Set(ids.map((k) => board[k].kind).filter((k) => types.includes(k as Build))).size,
    )
  return { sun, sky, stats, beams, total, awaken, awake, network: water.length, pool }
}
export const active = (s: State) => Object.values(s.tiles).filter((t) => t.awake).length
export function milestones(goal: number) {
  return [goal, Math.ceil((goal * 120) / 100), Math.ceil((goal * 145) / 100)]
}
export function stars(s: State) {
  const c = chartById(s.id)
  if (!c.days || s.life < c.goal || active(s) !== c.altars.length) return 0
  return milestones(c.goal).filter((goal) => s.life >= goal).length
}
export function isBuild(t: Kind): t is Build {
  return types.includes(t as Build)
}
export function price(action: Action, s: State): [number, number] {
  if (action.type === 'make') return costs[action.build]
  if (action.type === 'grow') return [4, 3]
  if (action.type === 'clear') {
    const t = s.tiles[action.at]
    if (t && isBuild(t.kind)) {
      const [a, b] = costs[t.kind]
      return [-Math.floor(a / 2), -Math.ceil(b / 2)]
    }
  }
  return [0, 0]
}
export function refuse(s: State, a: Action): Refusal | null {
  if (s.over) return 'finished'
  if (a.type === 'gift') return s.offer.includes(a.gift) ? null : 'invalid'
  if (s.offer.length) return 'pick'
  if (a.type === 'harvest') return null
  if (!Object.hasOwn(s.tiles, a.at)) return 'empty'
  const t = s.tiles[a.at]
  if (a.type === 'turn') return t.kind === 'lens' ? null : 'fixed'
  if (a.type === 'make') {
    if (t.kind !== 'field') return 'field'
    if (!types.includes(a.build) || !Number.isInteger(a.dir) || a.dir < 0 || a.dir > 5) return 'invalid'
    if (types.indexOf(a.build) >= chartById(s.id).open) return 'locked'
  } else {
    if (!isBuild(t.kind)) return 'fixed'
    if (a.type === 'grow' && (t.level >= 2 || t.kind === 'canal')) return 'grown'
    if (a.type !== 'grow' && a.type !== 'clear') return 'invalid'
  }
  if (!s.actions) return 'action'
  const [light, seed] = price(a, s)
  if (s.light < light || s.seed < seed) return 'money'
  return null
}
function offer(s: State, c: Chart) {
  const available = charms.filter(
    (k) =>
      !s.gifts.includes(k) &&
      (k !== 'gears' || c.open >= 6) &&
      (k !== 'star' || c.open >= 7) &&
      (k !== 'spores' || c.open >= 4),
  )
  const rnd = rand(c.seed + s.day * 113909)
  for (let i = available.length - 1; i > 0; i--) {
    const k = Math.floor(rnd() * (i + 1))
    ;[available[i], available[k]] = [available[k], available[i]]
  }
  return available.slice(0, 3)
}
// Immutable transitions keep evaluation previews, undo and saved games identical.
export function act(s: State, a: Action): State {
  if (refuse(s, a)) return s
  const next = { ...s, tiles: { ...s.tiles } }
  if (a.type === 'gift') return { ...next, offer: [], gifts: [...s.gifts, a.gift] }
  if (a.type === 'harvest') {
    const c = chartById(s.id),
      f = project(s)
    for (const id of f.awaken) next.tiles[id] = { ...s.tiles[id], awake: true }
    next.light = Math.min(999, s.light + f.total.light)
    next.seed = Math.min(999, s.seed + f.total.seed)
    next.life += f.total.life
    next.last = f.total
    if (c.days && c.days === s.day) {
      next.over = true
      next.actions = 0
      return next
    }
    next.album = [...s.album.slice(1 - pastSeasons), photograph(next)]
    next.day++
    next.actions = next.day % 4 === 0 ? 3 : 2
    if ([4, 8, 12].includes(next.day)) next.offer = offer(next, c)
    return next
  }
  const old = s.tiles[a.at],
    t = (next.tiles[a.at] = { ...old })
  const [l, b] = price(a, s)
  next.light -= l
  next.seed -= b
  if (a.type !== 'turn') next.actions--
  if (a.type === 'make') {
    t.kind = a.build
    t.dir = a.dir
    t.level = 1
  }
  if (a.type === 'turn') t.dir = mod(t.dir + 1, 6)
  if (a.type === 'grow') t.level = 2
  if (a.type === 'clear') {
    t.kind = 'field'
    t.level = 1
    t.dir = 0
  }
  return next
}
export function parseState(raw: unknown): State | null {
  try {
    if (!raw || typeof raw !== 'object') return null
    const x = raw as Partial<State>
    if (typeof x.id !== 'string') return null
    const c = chartById(x.id),
      s = starting(c)
    for (const k of ['day', 'seed', 'light', 'life', 'actions'] as const) {
      const n = x[k]
      if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0 || n > 1e9) return null
      s[k] = n
    }
    if (s.day < 1 || (c.days && s.day > c.days) || s.actions > 3 || s.seed > 999 || s.light > 999)
      return null
    for (const k of ['gifts', 'offer'] as const) {
      const v = x[k]
      if (!Array.isArray(v) || v.length > 3 || !v.every((id) => charms.includes(id))) return null
      s[k] = [...v]
    }
    if (!x.tiles || typeof x.tiles !== 'object') return null
    for (const [id, t] of Object.entries(s.tiles)) {
      const u = x.tiles[id]
      if (!u || typeof u !== 'object') return null
      if (t.kind === 'altar') {
        t.awake = u.awake === true
        continue
      }
      if (t.kind !== 'field') continue
      if (
        (u.kind !== 'field' && !isBuild(u.kind)) ||
        ![1, 2].includes(u.level) ||
        !Number.isInteger(u.dir) ||
        u.dir < 0 ||
        u.dir > 5
      )
        return null
      if (isBuild(u.kind) && types.indexOf(u.kind) >= c.open) return null
      Object.assign(t, { kind: u.kind, dir: u.dir, level: u.level })
    }
    const album = readAlbum(x.album, s)
    if (!album) return null
    s.album = album
    s.over = x.over === true && !!c.days && s.day === c.days
    return s
  } catch {
    return null
  }
}
