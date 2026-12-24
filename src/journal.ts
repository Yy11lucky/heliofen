import { act, parseState, stars, starting } from './garden.ts'
import type { State, Action } from './garden.ts'
import { campaign, chartById } from './atlas.ts'
import type { Chart } from './atlas.ts'
export type Language = 'zh' | 'en'
export type Result = { score: number; stars: number }
export type Archive = {
  language: Language
  quality: number
  reduced: boolean
  seen: boolean
  runs: Record<string, State>
  scores: Record<string, Result>
  last: string
}
export const storeName = 'heliofen.atlas.v1'
export function openArchive(raw: string | null, language: Language): Archive {
  const data: Archive = {
    language,
    quality: 1,
    reduced: false,
    seen: false,
    runs: {},
    scores: {},
    last: '',
  }
  try {
    if (!raw) return data
    const source = JSON.parse(raw)
    if (source.language === 'zh' || source.language === 'en') data.language = source.language
    if ([0, 1, 2].includes(source.quality)) data.quality = source.quality
    if (typeof source.reduced === 'boolean') data.reduced = source.reduced
    data.seen = source.seen === true
    for (const [id, x] of Object.entries(source.runs ?? {})) {
      const s = parseState(x)
      if (!s || s.id !== id) continue
      data.runs[id] = s
    }
    for (const [id, i] of Object.entries(source.scores ?? {})) {
      if (!/^(?:[1-9]|[ds][0-9]{1,9})$/.test(id)) continue
      const v = i as Result
      if (v && Number.isSafeInteger(v.score) && v.score >= 0 && [0, 1, 2, 3].includes(v.stars))
        data.scores[id] = { score: v.score, stars: v.stars }
    }
    if (typeof source.last === 'string' && Object.hasOwn(data.runs, source.last)) data.last = source.last
  } catch {
    /* Treat unreadable storage as a new journal. */
  }
  return data
}
export function remember(a: Archive, s: State) {
  a.last = s.id
  a.runs[s.id] = s
  if (!s.over) return
  const old = a.scores[s.id] || { score: 0, stars: 0 }
  a.scores[s.id] = { score: Math.max(old.score, s.life), stars: Math.max(old.stars, stars(s)) }
}
export function starCount(a: Archive) {
  return campaign.reduce((n, c) => n + (a.scores[c.id]?.stars || 0), 0)
}
export class Journal {
  board: State
  history: State[] = []
  future: State[] = []
  constructor(c: Chart, resume?: State) {
    this.board = resume?.id === c.id ? resume : starting(c)
  }
  apply(a: Action) {
    const s = act(this.board, a)
    if (s === this.board) return false
    this.history.push(this.board)
    if (this.history.length > 96) this.history.shift()
    this.future = []
    this.board = s
    return true
  }
  undo() {
    const old = this.history.pop()
    if (old) {
      this.future.push(this.board)
      this.board = old
    }
    return !!old
  }
  redo() {
    const next = this.future.pop()
    if (next) {
      this.history.push(this.board)
      this.board = next
    }
    return !!next
  }
}
export function exportBoard(s: State) {
  return JSON.stringify({ format: 'heliofen-1', garden: s })
}
export function importBoard(raw: string) {
  try {
    if (raw.length > 80000) return null
    const v = JSON.parse(raw)
    if (v.format !== 'heliofen-1') return null
    const s = parseState(v.garden)
    if (!s || !chartById(s.id)) return null
    return s
  } catch {
    return null
  }
}
