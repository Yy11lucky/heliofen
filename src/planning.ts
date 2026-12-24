import { around, dirs, hex, chartById, types } from './atlas.ts'
import type { Projection, State } from './garden.ts'
import { project, act } from './garden.ts'
import type { Action } from './garden.ts'
// Breadth-first search through empty land highlights the shortest water route.
export function waterPath(s: State, projection: Projection, id: string): string[] {
  if (!s.tiles[id] || projection.stats[id].linked) return []
  const q: [string, string[]][] = [[id, []]]
  const seen = new Set([id])
  for (let i = 0; i < q.length; i++) {
    const [here, path] = q[i],
      t = s.tiles[here]
    for (const k of around(t.q, t.r)) {
      if (seen.has(k) || !s.tiles[k]) continue
      seen.add(k)
      if (projection.stats[k].linked && ['spring', 'canal'].includes(s.tiles[k].kind))
        return path.reverse()
      if (s.tiles[k].kind === 'field' || s.tiles[k].kind === 'canal') q.push([k, [...path, k]])
    }
  }
  return []
}

export function opening(s: State, id: string) {
  const c = chartById(s.id),
    last = c.days ? Math.min(c.days, s.day + 5) : s.day + 5
  for (let d = s.day; d <= last; d++) if (project(s, d).stats[id]?.ready) return d
  return -1
}
// Suggest a legal location for a mirror or tree, assuming resources are
// available. The actual command is still checked by the reducer.
export function nudge(s: State, id: string): Action | null {
  const t = s.tiles[id]
  if (!t || t.kind !== 'altar' || t.awake) return null
  const f = project(s)
  if (!f.stats[id].linked) {
    const path = waterPath(s, f, id)
    const next = path.find((k) => s.tiles[k].kind === 'field')
    return next ? { type: 'make', at: next, build: 'canal', dir: 0 } : null
  }
  if (opening(s, id) !== -1) return null
  const build = t.need === 'shade' ? 'wood' : 'lens'
  if (types.indexOf(build) >= chartById(s.id).open) return null
  let best: Action | null = null,
    soon = Infinity
  for (let i = 0; i < 6; i++) {
    const [a, b] = dirs[i]
    for (let j = 1; j <= (build === 'lens' ? 3 : 2); j++) {
      const at = hex(t.q - a * j, t.r - b * j),
        u = s.tiles[at]
      if (!u) continue
      if (u.kind === 'lens' && build === 'lens') {
        let turned = s
        for (let k = 0; k < 6 && turned.tiles[at].dir !== i; k++)
          turned = act(turned, { type: 'turn', at })
        if (opening(turned, id) > 0) return { type: 'turn', at }
      }
      if (u.kind !== 'field') continue
      const move: Action = { type: 'make', at, build, dir: i }
      const candidate = act({ ...s, actions: 1, light: 10, seed: 10 }, move)
      const d = opening(candidate, id)
      if (d > 0 && d < soon) {
        best = move
        soon = d
      }
    }
  }
  return best
}
