import { buses, fader, readLevels } from './levels.ts'
import type { Bus, Levels } from './levels.ts'

type Channel = { source: AudioBufferSourceNode; gain: GainNode; pan?: StereoPannerNode }
type Loop = { bus: Bus; volume: number; rate: number; pan: number; voice?: Channel; pending?: boolean }
type Graph = { context: AudioContext; master: GainNode; buses: Record<Bus, GainNode> }

function ramp(param: AudioParam, value: number, now: number, time: number) {
  // Avoid long automation queues when frame rate and audio clocks diverge.
  param.cancelScheduledValues(now)
  param.setTargetAtTime(value, now, time)
}

function embedded(url: string): ArrayBuffer {
  const binary = atob(url.slice(url.indexOf(',') + 1))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes.buffer
}

/** One graph per game. Voices always play the embedded recordings. */
export class Mixer<Name extends string> {
  readonly levels: Levels
  private graph?: Graph
  private bank: Record<Name, string>
  private key: string
  private buffers = new Map<Name, Promise<AudioBuffer | null>>()
  private transientKeys: Name[] = []
  private transients = new Map<Name, AudioBuffer>()
  private loops = new Map<Name, Loop>()
  private last = new Map<Name, number>()
  private shots = new Set<Channel>()
  private epoch = 0
  private failed = false
  private retiring = new Set<Channel>()

  private tracks: readonly (readonly [Name, string, string])[]
  private automatic: Name
  private soundtrack?: Name
  private scoreVolume = 0.9

  music(name: Name, level: number) {
    this.automatic = name
    this.scoreVolume = level
    const selected = this.soundtrack ?? name
    for (const [key] of this.tracks) {
      this.loop(key, 'music', selected === key ? level : 0)
      // Keep one decoded score in the cache. The previous source owns its
      // buffer until its own fade ends and can then be garbage collected.
      if (key !== selected) this.buffers.delete(key)
    }
  }

  private currentLabel(zh: boolean) {
    const selected = this.soundtrack ?? this.automatic
    const track = this.tracks.find((t) => t[0] === selected) ?? this.tracks[0]
    const mode = this.soundtrack ? (zh ? '固定' : 'Pinned') : zh ? '随场景' : 'Auto'
    return `<small>${mode}</small><span>${zh ? track[2] : track[1]}</span><svg aria-hidden="true" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="m7 4 6 6-6 6"/></svg>`
  }

  private nextTrack() {
    const n = this.tracks.findIndex((t) => t[0] === this.soundtrack)
    this.soundtrack = this.tracks[n + 1]?.[0]
    this.music(this.automatic, this.scoreVolume)
    try {
      if (this.soundtrack) localStorage.setItem(this.key + '.track', this.soundtrack)
      else localStorage.removeItem(this.key + '.track')
    } catch {
      /* A session mix still works if storage is disabled. */
    }
    const zh = document.documentElement.lang.startsWith('zh')
    for (const el of document.querySelectorAll('[data-next-track]')) el.innerHTML = this.currentLabel(zh)
  }

  private buttons() {
    const label = this.label(document.documentElement.lang.startsWith('zh'))
    for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-sound-toggle]')) {
      btn.title = label
      btn.setAttribute('aria-label', label)
      btn.setAttribute('aria-pressed', String(this.levels.muted))
      btn.toggleAttribute('data-standby', !this.graph && !this.levels.muted)
    }
  }

  constructor(
    bank: Record<Name, string>,
    key: string,
    tracks: readonly (readonly [NoInfer<Name>, string, string])[],
  ) {
    this.tracks = tracks
    this.automatic = tracks[0][0]
    try {
      const saved = localStorage.getItem(key + '.track')
      this.soundtrack = tracks.find((t) => t[0] === saved)?.[0]
    } catch {
      /* Automatic score by default. */
    }
    this.bank = bank
    this.key = key
    let raw = null
    try {
      raw = localStorage.getItem(key)
    } catch {
      /* session only */
    }
    this.levels = readLevels(raw)
  }

  private createGraph(): Graph {
    const context = new AudioContext({ latencyHint: 'interactive' })
    const master = context.createGain()
    const limiter = context.createDynamicsCompressor()
    limiter.threshold.value = -5
    limiter.knee.value = 7
    limiter.ratio.value = 12
    limiter.attack.value = 0.003
    limiter.release.value = 0.22
    master.gain.value = 0
    master.connect(limiter).connect(context.destination)
    const group = () => {
      const gain = context.createGain()
      gain.connect(master)
      return gain
    }
    return { context, master, buses: { music: group(), effects: group(), ambience: group() } }
  }

  private refresh() {
    const graph = this.graph
    if (!graph) return
    const now = graph.context.currentTime
    ramp(graph.master.gain, this.levels.muted || document.hidden ? 0 : 0.91, now, 0.018)
    for (const key of buses) ramp(graph.buses[key].gain, fader(this.levels[key]), now, 0.025)
  }

  private unlock = () => {
    if (this.failed || document.hidden || this.levels.muted) return
    if (!this.graph) {
      try {
        this.graph = this.createGraph()
      } catch {
        this.failed = true
        return
      }
      this.refresh()
      this.buttons()
      // Prime short cues on the first gesture. A scene rebuild can block
      // the main thread long enough to miss an asynchronous first play.
      for (const key of this.transientKeys) {
        void this.buffer(key).then((buffer) => {
          if (buffer) this.transients.set(key, buffer)
        })
      }
      for (const [key, slot] of this.loops) this.start(key, slot)
    }
    const ctx = this.graph.context
    if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  }

  private buffer(key: Name) {
    let future = this.buffers.get(key)
    if (!future) {
      const context = this.graph!.context
      // Yield before base64 decoding. The gesture handler can finish immediately.
      future = Promise.resolve()
        .then(() => context.decodeAudioData(embedded(this.bank[key])))
        .catch(() => null)
      this.buffers.set(key, future)
    }
    return future
  }

  private channel(buffer: AudioBuffer, bus: Bus, stereo: boolean): Channel {
    const { context, buses } = this.graph!
    const source = context.createBufferSource()
    source.buffer = buffer
    const gain = context.createGain()
    const pan = stereo && context.createStereoPanner ? context.createStereoPanner() : undefined
    source.connect(gain)
    if (pan) gain.connect(pan).connect(buses[bus])
    else gain.connect(buses[bus])
    const voice = { source, gain, pan }
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
      pan?.disconnect()
      this.shots.delete(voice)
      this.retiring.delete(voice)
    }
    return voice
  }

  private start(key: Name, slot: Loop) {
    if (!this.graph || slot.voice || slot.pending || !slot.volume) return
    slot.pending = true
    void this.buffer(key).then((buffer) => {
      slot.pending = false
      if (!buffer || this.loops.get(key) !== slot || !slot.volume) return
      const voice = this.channel(buffer, slot.bus, slot.bus !== 'music')
      slot.voice = voice
      voice.source.loop = true
      voice.source.playbackRate.value = slot.rate
      if (voice.pan) voice.pan.pan.value = slot.pan
      voice.gain.gain.value = 0
      voice.source.start()
      ramp(
        voice.gain.gain,
        slot.volume,
        this.graph!.context.currentTime,
        slot.bus === 'music' ? 0.42 : 0.2,
      )
    })
  }

  loop(key: Name, bus: Bus, volume: number, rate = 1, pan = 0) {
    const old = this.loops.get(key)
    if (volume <= 0) {
      if (!old) return
      this.loops.delete(key)
      if (old.voice) {
        const now = this.graph!.context.currentTime
        const fade = bus === 'music' ? 0.37 : bus === 'ambience' ? 0.28 : 0.095
        ramp(old.voice.gain.gain, 0, now, fade)
        old.voice.source.stop(now + 6 * fade)
        this.retiring.add(old.voice)
        if (this.retiring.size > 4) {
          const first = this.retiring.values().next().value
          if (first) {
            first.source.stop(now + 0.02)
            this.retiring.delete(first)
          }
        }
      }
      return
    }
    const slot = old ?? { bus, volume, rate, pan }
    if (slot.voice) {
      const now = this.graph!.context.currentTime
      if (Math.abs(slot.volume - volume) > 0.001)
        ramp(slot.voice.gain.gain, volume, now, bus === 'effects' ? 0.052 : 0.25)
      if (slot.rate !== rate) ramp(slot.voice.source.playbackRate, rate, now, 0.064)
      if (slot.pan !== pan && slot.voice.pan) ramp(slot.voice.pan.pan, pan, now, 0.095)
    }
    slot.volume = volume
    slot.rate = rate
    slot.pan = pan
    if (!old) {
      this.loops.set(key, slot)
      this.start(key, slot)
    }
  }

  play(key: Name, volume = 0.7, rate = 1, pan = 0, delay = 0, cooldown = 0.06) {
    const graph = this.graph
    if (!graph || document.hidden || this.levels.muted || !this.levels.effects) return
    const now = graph.context.currentTime
    if (now - (this.last.get(key) ?? -1) < cooldown) return
    this.last.set(key, now)
    const generation = this.epoch
    const trigger = (buffer: AudioBuffer | null) => {
      if (!buffer || generation !== this.epoch || document.hidden || this.shots.size >= 12) return
      const t = graph.context.currentTime
      if (t - now > 0.45 + delay) return
      const voice = this.channel(buffer, 'effects', pan !== 0)
      voice.source.playbackRate.value = rate
      voice.gain.gain.value = volume
      if (voice.pan) voice.pan.pan.value = pan
      this.shots.add(voice)
      voice.source.start(Math.max(t, now + delay))
    }
    const loaded = this.transients.get(key)
    if (loaded) trigger(loaded)
    else void this.buffer(key).then(trigger)
  }

  private save() {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.levels))
    } catch {
      /* session only */
    }
    this.refresh()
  }

  private quiet() {
    this.epoch++
    this.last.clear()
    for (const v of this.shots) v.source.stop()
    this.shots.clear()
  }

  private label(zh: boolean) {
    if (!this.graph && !this.levels.muted) return zh ? '开启声音' : 'Enable sound'
    return (this.levels.muted ? (zh ? '取消静音' : 'Unmute') : zh ? '静音' : 'Mute') + ' (M)'
  }

  button(zh: boolean, cls: string) {
    const label = this.label(zh)
    return `<button type="button" class="${cls}" data-sound-toggle ${!this.graph && !this.levels.muted ? 'data-standby' : ''} aria-label="${label}" title="${label}" aria-pressed="${this.levels.muted}"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3z"/><path class="sound-on" d="M15.5 9q2.5 3 0 6 M18.5 5.5q6.5 6.5 0 13"/><path class="sound-ready" stroke="none" fill="currentColor" d="M15 7l7 5-7 5z"/><path class="sound-off" d="m16 9 5 6m0-6-5 6"/></svg></button>`
  }

  panel(zh: boolean, cls: string) {
    const labels = zh ? ['配乐', '音效', '环境'] : ['Music', 'Effects', 'Ambience']
    return `<section class="sounddesk" aria-label="${zh ? '声音' : 'Audio'}">
      <div class="sounddesk-title"><strong>${zh ? '声音' : 'Audio'}</strong><button class="now-playing" type="button" data-next-track aria-live="polite" title="${zh ? '切换配乐，循环选择可恢复随场景播放' : 'Cycle tracks or return to Auto'}">${this.currentLabel(zh)}</button><kbd>M</kbd>${this.button(zh, cls)}</div>
      ${buses.map((key, i) => `<label><span>${labels[i]}</span><input type="range" aria-label="${labels[i]}" min="0" max="100" value="${this.levels[key]}" data-level="${key}" style="--level:${this.levels[key]}%"><output>${this.levels[key]}%</output></label>`).join('')}
    </section>`
  }

  bind(preview: Name, effects: Name[]) {
    this.transientKeys = [preview, ...effects]
    for (const event of ['pointerdown', 'keydown', 'pointerup', 'click'])
      window.addEventListener(
        event,
        (e) => {
          if (e.target instanceof Element && e.target.closest('[data-sound-toggle]')) return
          if (e instanceof KeyboardEvent && e.code === 'KeyM') return
          this.unlock()
        },
        { capture: true, passive: true },
      )
    const toggle = () => {
      this.levels.muted = !this.levels.muted
      if (this.levels.muted) this.quiet()
      else this.unlock()
      this.save()
      this.buttons()
      if (!this.levels.muted) this.play(preview)
      else
        window.setTimeout(() => {
          if (this.levels.muted && this.graph) void this.graph.context.suspend().catch(() => {})
        }, 180)
    }
    window.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return
      if (event.target.closest('[data-sound-toggle]')) {
        if (!this.graph && !this.levels.muted) {
          this.unlock()
          this.play(preview)
        } else toggle()
      } else if (event.target.closest('[data-next-track]')) {
        this.nextTrack()
        this.play(preview, 0.46)
      }
    })
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'KeyM' || e.repeat || e.metaKey || e.altKey || e.ctrlKey || e.isComposing) return
      if (e.target instanceof HTMLInputElement && e.target.type !== 'range') return
      e.preventDefault()
      toggle()
    })
    window.addEventListener('input', (e) => {
      const slider = e.target
      if (!(slider instanceof HTMLInputElement)) return
      const key = slider.dataset.level as Bus
      if (!buses.includes(key)) return
      this.levels[key] = slider.valueAsNumber
      slider.style.setProperty('--level', slider.value + '%')
      slider.nextElementSibling!.textContent = slider.value + '%'
      this.save()
    })
    window.addEventListener('change', (e) => {
      if (e.target instanceof HTMLInputElement && e.target.dataset.level === 'effects')
        this.play(preview)
    })
    const background = () => {
      this.quiet()
      if (this.graph) void this.graph.context.suspend().catch(() => {})
    }
    const foreground = () => {
      if (!this.graph || document.hidden) return
      this.refresh()
      this.unlock()
    }
    document.addEventListener('visibilitychange', () => (document.hidden ? background() : foreground()))
    window.addEventListener('pagehide', background)
    window.addEventListener('pageshow', foreground)
  }
}
