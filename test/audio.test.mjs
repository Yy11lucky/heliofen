import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { fader, readLevels } from '../src/levels.ts'
import { Mixer } from '../src/mixer.ts'

test('volumes survive partial or corrupt storage and clamp without coercion', () => {
  const defaults = readLevels(null)
  for (const s of ['true', '{', 'null', '[]', '0']) assert.deepEqual(readLevels(s), defaults)
  assert.deepEqual(readLevels('{"music":-12,"ambience":115,"effects":54.8,"muted":true}'), {
    music: 0,
    ambience: 100,
    effects: 55,
    muted: true,
  })
  assert.deepEqual(readLevels('{"music":"33","effects":false,"muted":"yes"}'), defaults)
})

test('faders are monotone from silence to unity with room at the low end', () => {
  assert.equal(fader(0), 0)
  assert.equal(fader(100), 1)
  assert.ok(fader(20) < 0.15)
  for (let i = 1; i <= 100; i++) assert.ok(fader(i) > fader(i - 1))
})

test('loading a scene needs no browser or audio device', () => {
  const mix = new Mixer({ a: '', b: '', ambient: '' }, 'test', [
    ['a', 'Opening', '序曲'],
    ['b', 'Finale', '终曲'],
  ])
  mix.music('a', 1)
  mix.music('b', 0.7)
  mix.loop('ambient', 'ambience', 0.42)
  mix.play('a')
  assert.match(mix.panel(true, 'icon'), /终曲/)
  assert.match(mix.panel(false, 'icon'), /Finale/)
  assert.match(mix.button(true, 'icon'), /开启声音/)
  assert.equal((mix.panel(true, 'icon').match(/type="range"/g) || []).length, 3)
})

test('a stale decode cannot start a loop in the next scene', async () => {
  const mix = new Mixer({ a: '', b: '' }, 'test', [
    ['a', 'A', '甲'],
    ['b', 'B', '乙'],
  ])
  const plays = [],
    ready = {}
  mix.graph = { context: { currentTime: 0 } }
  mix.buffer = (id) => new Promise((resolve) => (ready[id] = resolve))
  const param = () => ({
    value: 0,
    cancelScheduledValues() {},
    setTargetAtTime(v) {
      this.value = v
    },
  })
  mix.channel = (id) => ({
    source: { start: () => plays.push(id), playbackRate: param(), stop() {} },
    gain: { gain: param() },
  })
  mix.music('a', 0.7)
  mix.music('b', 0.9)
  ready.b('b')
  ready.a('a')
  await Promise.resolve()
  mix.music('b', 0.3)
  assert.deepEqual(plays, ['b'])
  assert.equal(mix.loops.get('b').voice.gain.gain.value, 0.3)
})

test('every local MP3 is embedded once and contains an MPEG audio frame', () => {
  const url = new URL('../assets/sound/', import.meta.url)
  const files = readdirSync(url)
    .filter((f) => f.endsWith('.mp3'))
    .sort()
  const manifest = readFileSync(new URL('../src/audio.ts', import.meta.url), 'utf8')
  const names = [...manifest.matchAll(/assets\/sound\/([\w-]+\.mp3)/g)].map((m) => m[1]).sort()
  assert.deepEqual(names, files)
  assert.equal(files.length, 13)
  let themes = 0
  for (const file of files) {
    const bytes = readFileSync(new URL(file, url))
    assert.ok(bytes.length > 2000, file)
    const tag =
      bytes.toString('ascii', 0, 3) === 'ID3'
        ? 10 + bytes.subarray(6, 10).reduce((n, b) => 128 * n + b, 0)
        : 0
    assert.equal(bytes[tag], 255, file)
    assert.equal(bytes[tag + 1] & 224, 224, file)
    if (bytes.length > 700000) themes++
  }
  assert.equal(themes, 3)
})
import { gardenBed } from '../src/levels.ts'
test('the weather bed separates wind, mist and full rain', () => {
  assert.ok(gardenBed('clear').rain === 0)
  assert.ok(gardenBed('wind').breeze > gardenBed('warm').breeze)
  assert.ok(gardenBed('rain').rain > gardenBed('mist').rain)
  assert.ok(gardenBed('mist').rain > 0)
  assert.ok(gardenBed('rain').breeze < gardenBed('clear').breeze)
})

test('a primed action cue starts synchronously before an expensive scene update', async () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document')
  Object.defineProperty(globalThis, 'document', { value: { hidden: false }, configurable: true })
  try {
    const mix = new Mixer({ theme: '', tap: '', slow: '' }, 'test', [['theme', 'Theme', '标题']])
    const starts = [],
      stops = []
    let finish
    mix.graph = { context: { currentTime: 1 } }
    mix.buffer = () => new Promise((resolve) => (finish = resolve))
    mix.transients.set('tap', 'warm cue')
    mix.channel = (id) => ({
      source: { start: (t) => starts.push([id, t]), stop: () => stops.push(id), playbackRate: {} },
      gain: { gain: {} },
    })
    mix.play('tap')
    assert.deepEqual(starts, [['warm cue', 1]])
    mix.play('tap')
    assert.equal(starts.length, 1)
    mix.play('slow')
    mix.quiet()
    finish('should have been cancelled')
    await Promise.resolve()
    assert.deepEqual(stops, ['warm cue'])
    assert.equal(starts.length, 1)
    mix.levels.muted = true
    mix.play('tap')
    assert.equal(starts.length, 1)
  } finally {
    if (previous) Object.defineProperty(globalThis, 'document', previous)
    else delete globalThis.document
  }
})

test('the sound bank is primed exactly once per short cue', () => {
  const code = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8')
  const call = code.match(/sound\.bind\(([\s\S]*?)\)/)
  assert.ok(call)
  const names = [...call[1].matchAll(/['"]([\w-]+)['"]/g)].map((item) => item[1])
  assert.equal(names.length, new Set(names).size)
  assert.equal(names.length, 8)
  const source = code + readFileSync(new URL('../src/audio.ts', import.meta.url), 'utf8')
  for (const m of source.matchAll(/sound\.play\(\s*['"]([\w-]+)['"]/g))
    assert.ok(names.includes(m[1]), m[1])
})
