import type { Sky, Theme } from './atlas.ts'
import type { Action } from './garden.ts'
import { gardenBed } from './levels.ts'
import { Mixer } from './mixer.ts'
import sunseed from '../assets/sound/sunseed.mp3'
import letter from '../assets/sound/water-letter.mp3'
import lantern from '../assets/sound/lantern-orchard.mp3'
import leaves from '../assets/sound/leaves.mp3'
import drizzle from '../assets/sound/drizzle.mp3'
import tap from '../assets/sound/tap.mp3'
import crystal from '../assets/sound/crystal.mp3'
import soil from '../assets/sound/soil.mp3'
import canal from '../assets/sound/canal.mp3'
import drop from '../assets/sound/drop.mp3'
import joinery from '../assets/sound/joinery.mp3'
import glint from '../assets/sound/glint.mp3'
import bloom from '../assets/sound/bloom.mp3'

export const sound = new Mixer(
  { sunseed, letter, lantern, leaves, drizzle, tap, crystal, soil, canal, drop, joinery, glint, bloom },
  'heliofen.mix.1',
  [
    ['sunseed', 'Sunseed', '晴日种子'],
    ['letter', 'Letter on the Water', '水上来信'],
    ['lantern', 'Lantern Orchard', '灯影果园'],
  ],
)

export function landscape(sky?: Sky, theme?: Theme) {
  const bed = gardenBed(sky ?? 'clear')
  const twilight = theme === 'dusk' || theme === 'snow'
  sound.music(!sky ? 'sunseed' : twilight ? 'lantern' : 'letter', sky ? 0.94 : 0.88)
  sound.loop('leaves', 'ambience', bed.breeze, sky === 'wind' ? 1.04 : 1)
  sound.loop('drizzle', 'ambience', bed.rain)
}

export function gardenCue(a: Action, side: number, awaken = false, end = false) {
  switch (a.type) {
    case 'make':
      if (a.build === 'canal') sound.play('canal', 0.9, 1, side)
      else if (a.build === 'mill' || a.build === 'lodge' || a.build === 'hive')
        sound.play('joinery', 0.92, 0.94, side)
      else if (a.build === 'lens') sound.play('crystal', 0.82, 1.03, side)
      else sound.play('soil', 0.96, a.build === 'wood' ? 0.93 : 1.14, side)
      break
    case 'turn':
      sound.play('crystal', 0.61, 0.92, side)
      break
    case 'clear':
      sound.play('soil', 0.77, 0.8, side)
      break
    case 'grow':
      sound.play('bloom', 0.8, 1.14, side)
      break
    case 'gift':
      sound.play('glint', 0.75)
      break
    case 'harvest':
      sound.play('bloom', 0.81, 1)
      if (awaken || end) sound.play('glint', 0.84, 1, 0, 0.47)
      break
  }
}
