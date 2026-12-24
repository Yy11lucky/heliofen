import { types, chartById } from './atlas.ts'
import type { Build } from './atlas.ts'
import type { State, Tile } from './garden.ts'

// A picture is scenery, not a second playable save. Canonical axial order
// means we only need two base-36 digits per hex, even on the largest island.
export type Picture = { day: number; life: number; cells: string }
export const pastSeasons = 30

export function photograph(s: State): Picture {
  const cells = Object.values(s.tiles)
    .map((t) => {
      const kind = types.indexOf(t.kind as Build)
      const code = kind < 0 ? Number(!!t.awake) : 2 + kind * 12 + 6 * (t.level - 1) + t.dir
      return code.toString(36).padStart(2, '0')
    })
    .join('')
  return { day: s.day, life: s.life, cells }
}
export function develop(s: State, pic: Picture): State | null {
  const cells = pic.cells,
    open = chartById(s.id).open
  const list = Object.entries(s.tiles)
  if (typeof cells !== 'string' || cells.length !== list.length * 2 || !/^[0-9a-z]+$/.test(cells))
    return null
  const tiles: Record<string, Tile> = {}
  for (const [index, [id, tile]] of list.entries()) {
    const v = Number.parseInt(cells.slice(index * 2, index * 2 + 2), 36)
    if (tile.kind === 'altar') {
      if (v > 1) return null
      tiles[id] = { ...tile, awake: !!v }
    } else if (tile.kind === 'spring' || tile.kind === 'rock') {
      if (v !== 0) return null
      tiles[id] = tile
    } else if (v === 0) {
      tiles[id] = { ...tile, kind: 'field', level: 1, dir: 0 }
    } else {
      const i = Math.floor((v - 2) / 12)
      if (i < 0 || i >= open) return null
      const level = 1 + Math.floor(((v - 2) % 12) / 6)
      if (types[i] === 'canal' && level === 2) return null
      tiles[id] = { ...tile, kind: types[i], dir: (v - 2) % 6, level }
    }
  }
  return { ...s, tiles, day: pic.day, life: pic.life }
}
export function readAlbum(data: unknown, s: State): Picture[] | null {
  if (data === undefined) return []
  if (!Array.isArray(data) || data.length > pastSeasons || data.length >= s.day) return null
  const pictures: Picture[] = []
  let day = s.day - data.length
  for (const pic of data) {
    if (
      !pic ||
      pic.day !== day++ ||
      !Number.isSafeInteger(pic.life) ||
      pic.life < 0 ||
      pic.life > s.life ||
      !develop(s, pic)
    )
      return null
    pictures.push({ day: pic.day, life: pic.life, cells: pic.cells })
  }
  return pictures
}
