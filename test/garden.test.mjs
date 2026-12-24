import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  campaign,
  custom,
  chartById,
  daySeed,
  hex,
  distance,
  dirs,
  types,
  weather,
  around,
} from '../src/atlas.ts'
import { project, act, refuse, starting, active, stars, parseState } from '../src/garden.ts'
import { Journal, openArchive, importBoard, exportBoard, remember, starCount } from '../src/journal.ts'
import { waterPath, nudge } from '../src/planning.ts'

const solutions = JSON.parse(readFileSync(new URL('./solutions.json', import.meta.url), 'utf8'))
function decode(v) {
  if (Array.isArray(v)) return { type: 'make', at: v[1], dir: v[2], build: types[v[0]] }
  if (v === '.') return { type: 'harvest' }
  if (v.includes(',')) return { type: v[0] === 't' ? 'turn' : 'grow', at: v.slice(1) }
  return { type: 'gift', gift: v }
}
const logs = openArchive(null, 'en')
for (const [id, { expected, steps }] of Object.entries(solutions)) {
  test('legal three-star run · ' + chartById(id).name[1], () => {
    const c = chartById(id)
    let s = starting(c)
    for (const value of steps) {
      const a = decode(value)
      const before = JSON.stringify(s)
      assert.equal(refuse(s, a), null, 'day ' + s.day + ' ' + JSON.stringify(a))
      const after = act(s, a)
      assert.equal(JSON.stringify(s), before, 'source state was mutated')
      assert.ok(after.seed >= 0 && after.light >= 0 && after.actions >= 0)
      if (a.type === 'harvest') {
        const p = project(s)
        assert.equal(after.life, s.life + p.total.life)
        assert.equal(active(after), active(s) + p.awaken.length)
      }
      s = after
    }
    assert.equal(s.life, expected)
    assert.ok(s.over)
    assert.equal(s.day, c.days)
    assert.equal(active(s), c.altars.length)
    assert.equal(stars(s), 3)
    assert.equal(act(s, { type: 'harvest' }), s)
    remember(logs, s)
    assert.equal(importBoard(exportBoard(s)).life, s.life)
  })
}
test('the campaign total excludes daily results', () => assert.equal(starCount(logs), 27))
test('rotated daily charts preserve connectivity, bounds and fixed terrain', () => {
  for (let seed = 20260801; seed < 20260901; seed++) {
    const c = custom(seed, true),
      s = starting(c),
      p = project(s)
    assert.deepEqual(chartById(s.id), c)
    for (const [id, t] of Object.entries(s.tiles)) {
      assert.ok(distance(t.q, t.r) <= c.radius)
      assert.ok(around(t.q, t.r).some((k) => s.tiles[k]))
      assert.equal(hex(t.q, t.r), id)
      if (t.kind === 'altar') assert.ok(p.stats[id].linked || waterPath(s, p, id).length)
    }
  }
  assert.equal(daySeed(new Date('2026-12-31T23:59:59.999Z')), 20261231)
})
test('rain helps fields without short-circuiting a beacon', () => {
  const s = starting(campaign[0])
  s.day = 3
  const p = project(s),
    id = '2,-1'
  assert.ok(p.stats[id].wet)
  assert.ok(!p.stats[id].linked)
  assert.ok(!p.stats[id].ready)
  const hint = nudge(s, id)
  assert.equal(hint.build, 'canal')
  const irrigated = act(s, hint)
  assert.ok(project(irrigated).stats[id].linked)
  const dry = act(irrigated, { type: 'clear', at: hint.at })
  assert.ok(!project(dry).stats[id].linked)
})
test('disconnected canals stay dry until joined', () => {
  const s = starting(campaign[2])
  s.tiles['2,0'].kind = 'canal'
  assert.equal(project(s).stats['2,0'].linked, false)
  const a = act(s, { type: 'make', at: '1,0', build: 'canal', dir: 0 })
  assert.equal(project(a).stats['2,0'].linked, true)
})
test('lens relays light across shadow, with a visited set for cycles', () => {
  const s = starting(campaign[3])
  s.day = 4
  for (const t of Object.values(s.tiles)) t.kind = 'field'
  assert.equal(weather(campaign[3], 4).sun, 0)
  s.tiles['-1,0'].kind = 'lens'
  s.tiles['0,0'].kind = 'lens'
  s.tiles['0,0'].dir = 3
  const p = project(s)
  assert.ok(p.stats['0,0'].shade && p.stats['0,0'].ray && p.stats['0,0'].lit)
  assert.equal(p.beams.length, 2)
  const b = act(s, { type: 'turn', at: '0,0' })
  assert.equal(b.actions, 2)
  assert.equal(b.tiles['0,0'].dir, 4)
  assert.ok(project(b).stats['0,-1'].ray)
})
test('shadows move to the next hex every day and do not move the board', () => {
  const s = starting(campaign[0])
  for (let d = 1; d <= 6; d++) {
    const f = project(s, d),
      [q, r] = dirs[f.sun]
    assert.ok(f.stats[hex(q, r)].shade)
    assert.equal(s.day, 1)
  }
})
test('undo, redo and a new branch preserve independent snapshots', () => {
  const c = campaign[0],
    j = new Journal(c)
  const n = nudge(j.board, '2,-1')
  assert.ok(j.apply(n))
  const first = j.board
  assert.ok(j.apply({ type: 'harvest' }))
  assert.ok(j.undo())
  assert.equal(j.board, first)
  assert.ok(j.redo())
  assert.equal(j.board.day, 2)
  j.undo()
  assert.ok(j.apply({ type: 'make', build: 'sunbud', dir: 0, at: '-1,0' }))
  assert.equal(j.redo(), false)
  assert.equal(first.tiles['-1,0'].kind, 'field')
})
test('cost, action, unlock and draft checks are enforced before mutation', () => {
  const s = starting(campaign[0])
  assert.equal(refuse(s, { type: 'make', at: '-1,0', build: 'lens', dir: 0 }), 'locked')
  assert.equal(refuse(s, { type: 'clear', at: '0,0' }), 'fixed')
  assert.equal(refuse({ ...s, light: 0 }, { type: 'make', at: '-1,0', build: 'wood', dir: 0 }), 'money')
  assert.equal(
    refuse({ ...s, actions: 0 }, { type: 'make', at: '-1,0', build: 'wood', dir: 0 }),
    'action',
  )
  const four = act({ ...s, day: 3 }, { type: 'harvest' })
  assert.equal(four.offer.length, 3)
  assert.equal(four.actions, 3)
  assert.equal(refuse(four, { type: 'harvest' }), 'pick')
  assert.equal(act(four, { type: 'gift', gift: four.offer[0] }).offer.length, 0)
})
test('import reconstructs the canonical base map and rejects malformed content', () => {
  assert.equal(parseState({ id: '<b>x</b>' }), null)
  assert.equal(parseState(null), null)
  assert.equal(importBoard('{'), null)
  assert.equal(importBoard('a'.repeat(81000)), null)
  const c = starting(campaign[0])
  c.tiles['0,0'].kind = 'wood'
  c.tiles['0,0'].q = 1000000
  assert.equal(parseState(c).tiles['0,0'].kind, 'spring')
  assert.equal(parseState(c).tiles['0,0'].q, 0)
  c.tiles['1,0'].dir = 12
  assert.equal(parseState(c), null)
  assert.equal(openArchive('{', 'zh').language, 'zh')
})
test('a failed island can be retried, a free garden can continue past day 16', () => {
  const s = starting(campaign[0])
  s.day = 8
  const end = act(s, { type: 'harvest' })
  assert.ok(end.over)
  assert.equal(stars(end), 0)
  let free = starting(custom(811))
  for (let i = 0; i < 40; i++) {
    if (free.offer.length) free = act(free, { type: 'gift', gift: free.offer[0] })
    free = act(free, { type: 'harvest' })
  }
  assert.equal(free.day, 41)
  assert.ok(!free.over)
})

test('open garden erosion preserves routes, approach space and all three kinds of beacon', () => {
  const contours = new Set()
  for (let seed = 0; seed < 360; seed++) {
    const c = custom(seed),
      s = starting(c),
      f = project(s)
    contours.add(JSON.stringify(c.holes))
    assert.equal(c.days, 0)
    assert.equal(Object.keys(s.tiles).length, 3 * c.radius * (c.radius + 1) + 1 - c.holes.length)
    assert.equal(new Set(c.altars.map((a) => a[2])).size, 3)
    const free = ([id, t]) => t.kind === 'field' || t.kind === 'spring'
    const todo = ['0,0'],
      seen = new Set(todo)
    for (const id of todo) {
      const t = s.tiles[id]
      for (const next of around(t.q, t.r)) {
        if (seen.has(next) || !s.tiles[next] || !free([next, s.tiles[next]])) continue
        todo.push(next)
        seen.add(next)
      }
    }
    assert.equal(todo.length, Object.entries(s.tiles).filter(free).length)
    for (const [x, y] of c.altars) {
      const id = hex(x, y)
      assert.equal(s.tiles[id].kind, 'altar')
      assert.ok(around(x, y).filter((k) => seen.has(k)).length >= 2)
      assert.ok(f.stats[id].linked || waterPath(s, f, id).length)
    }
  }
  assert.ok(contours.size > 340)
})
test('tending other gardens does not change a seed or its exported board', () => {
  const first = custom(999999999)
  const original = starting(first)
  for (let i = 0; i < 48; i++) custom(i * 7919)
  assert.deepEqual(chartById(first.id), first)
  assert.deepEqual(importBoard(exportBoard(original)), original)
})

test('a time-lapse keeps the exact board at each harvest and survives an export', async () => {
  const { develop } = await import('../src/album.ts')
  let s = starting(campaign.at(-1))
  const scenes = []
  for (const token of solutions['9'].steps) {
    const day = s.day
    s = act(s, decode(token))
    if (token === '.' && !s.over) scenes.push({ day, life: s.life, tiles: s.tiles })
  }
  const raw = exportBoard(s)
  const copy = importBoard(raw)
  assert.ok(raw.length < 80000)
  assert.equal(copy.album.length, 15)
  for (const [i, pic] of copy.album.entries()) {
    const { day, life, tiles } = develop(copy, pic)
    assert.deepEqual({ day, life, tiles }, scenes[i])
  }
  assert.deepEqual(copy.tiles, s.tiles)
  copy.album[0].cells = 'zz' + copy.album[0].cells.slice(2)
  assert.equal(importBoard(exportBoard(copy)), null)
})
test('long open gardens retain thirty past harvests, including after undo and redo', () => {
  const j = new Journal(custom(7901))
  for (let day = 1; day <= 72; day++) {
    if (j.board.offer.length) j.apply({ type: 'gift', gift: j.board.offer[0] })
    j.apply({ type: 'harvest' })
  }
  const state = j.board
  assert.equal(state.album.length, 30)
  assert.equal(state.album[0].day, 43)
  j.undo()
  assert.equal(j.board.album[0].day, 42)
  j.redo()
  assert.deepEqual(importBoard(exportBoard(j.board)).album, state.album)
})
