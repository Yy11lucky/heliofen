import type { Sky } from './atlas.ts'
export const buses = ['music', 'effects', 'ambience'] as const
export type Bus = (typeof buses)[number]
export type Levels = Record<Bus, number> & { muted: boolean }

export function readLevels(raw: string | null): Levels {
  const levels: Levels = { muted: false, music: 68, effects: 79, ambience: 55 }
  if (!raw) return levels
  try {
    const saved = JSON.parse(raw)
    levels.muted = saved?.muted === true
    for (const key of buses) {
      const value = saved?.[key]
      if (Number.isFinite(value)) levels[key] = Math.max(0, Math.min(100, Math.round(value)))
    }
  } catch {
    // A corrupt volume setting must never affect a save game.
  }
  return levels
}

export function fader(percent: number) {
  return (percent / 100) ** 1.45
}

export function gardenBed(sky: Sky) {
  switch (sky) {
    case 'rain':
      return { breeze: 0.105, rain: 0.8 }
    case 'mist':
      return { breeze: 0.28, rain: 0.12 }
    case 'wind':
      return { breeze: 0.78, rain: 0 }
    case 'warm':
      return { breeze: 0.58, rain: 0 }
    case 'clear':
      return { breeze: 0.49, rain: 0 }
  }
}
