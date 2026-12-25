import { sound, landscape, gardenCue } from './audio.ts'
import { campaign, chartById, daySeed, custom, mod, types, dirs, worldXZ, clamp } from './atlas.ts'
import type { Chart, Build } from './atlas.ts'
import { still } from './still.ts'
import { Stage } from './stage.ts'
import { develop } from './album.ts'
import type { Lens } from './stage.ts'
import { act, project, refuse } from './garden.ts'
import type { Action, State, Charm } from './garden.ts'
import { openArchive, storeName, remember, Journal, importBoard, exportBoard } from './journal.ts'
import { views, btn } from './views.ts'
import type { PlayView } from './views.ts'
import { names, gifts, conditions, errors } from './text.ts'
import { nudge, waterPath } from './planning.ts'
import { sym } from './icons.ts'

const app = document.getElementById('app')!
const canvas = document.querySelector<HTMLCanvasElement>('#world')!
const notice = document.getElementById('notice')!
let raw = null
try {
  raw = localStorage.getItem(storeName)
} catch {
  /* local memory only */
}
const save = openArchive(raw, navigator.language.startsWith('zh') ? 'zh' : 'en')
if (!raw) save.reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
let V = views(save)
let stage: Stage
try {
  stage = new Stage(canvas)
} catch {
  app.innerHTML = V.modal(
    'Heliofen',
    '<p>' +
      V.t('需要 WebGL 2。请启用浏览器硬件加速。', 'Enable WebGL 2 and graphics acceleration to play.') +
      '</p>',
    '',
    false,
  )
  throw Error('WebGL 2 unavailable')
}
let timer = 0
function say(msg: string) {
  clearTimeout(timer)
  notice.textContent = msg
  timer = window.setTimeout(() => {
    notice.textContent = ''
  }, 2900)
}
function store() {
  try {
    localStorage.setItem(storeName, JSON.stringify(save))
  } catch {
    say(
      V.t(
        '浏览器存储不可用，建议从设置导出花园。',
        'Storage unavailable. Export your garden in settings.',
      ),
    )
  }
}
function settings() {
  document.documentElement.lang = save.language
  V = views(save)
  stage.reduced = save.reduced
  stage.precision = [0.85, 1.32, 2][save.quality]
  stage.resize()
}
type Popup =
  'atlas' | 'guide' | 'prefs' | 'free' | 'draft' | 'results' | 'restart' | 'import' | 'welcome' | 'pass'
let popup: Popup | null = null,
  guide = 0,
  photo = false,
  incoming: State | null = null
let journal: Journal | null = null,
  view: PlayView | undefined
let selected = '',
  tool: Build | null = 'canal',
  dir = 0,
  forecast = 0,
  mask: Lens = 'land'
let currentScroll = 0
let photoIndex = 0,
  playing = false,
  advanceAt = 0
let drag: undefined | { x: number; y: number; id: number; start: number; moved: boolean; tilt: number }
let photoSubject = '',
  savedZoom = 1
let stamp = performance.now(),
  slow = 0
const run = () => journal!.board
function setupHome() {
  journal = null
  photo = false
  popup = null
  selected = ''
  stage.layout = undefined
  stage.home()
  landscape()
  display()
}
function start(c: Chart, reset = false, imported?: State) {
  const existing = reset ? undefined : save.runs[c.id]
  journal = new Journal(c, imported || existing)
  selected = ''
  mask = 'land'
  dir = 0
  tool = 'canal'
  forecast = 0
  photo = false
  currentScroll = 0
  stage.create(run())
  remember(save, run())
  store()
  popup = run().over
    ? 'results'
    : run().offer.length
      ? 'draft'
      : !save.seen && !imported
        ? 'welcome'
        : null
  display()
}
function chooseNext(id: string) {
  if (!journal || run().over) return
  const s = run()
  if (!Object.hasOwn(s.tiles, id)) return
  if (selected === id && tool && s.tiles[id].kind === 'field' && forecast === 0) {
    doMove({ type: 'make', build: tool, at: id, dir })
    return
  }
  selected = id
  sound.play(s.tiles[id].kind === 'spring' || s.tiles[id].kind === 'canal' ? 'drop' : 'tap', 0.72)
  display()
}
function tip() {
  if (!journal) return
  const s = run(),
    id = selected || Object.keys(s.tiles).find((k) => s.tiles[k].kind === 'altar' && !s.tiles[k].awake)
  if (!id) return
  const op = nudge(s, id),
    { t, lang } = V
  forecast = 0
  if (op?.type === 'make') {
    tool = op.build
    dir = op.dir
    selected = op.at
    say(
      t('已预览', 'Previewing ') +
        names[op.build][lang] +
        t('，确认后才会建造。', '. Confirm to build.'),
    )
  } else if (op?.type === 'turn') {
    selected = op.at
    say(t('试着转动这座镜塔，让光照向信标。', 'Try rotating this lens towards the beacon.'))
  } else {
    selected = id
    say(t('查看信标条件与天气预报。', 'Check the beacon conditions and forecast.'))
  }
  display()
}
function commit() {
  remember(save, run())
  store()
}
function doMove(a: Action) {
  if (!journal || photo) return
  if (forecast) {
    forecast = 0
    display()
    return
  }
  const s = run(),
    error = refuse(s, a)
  if (error) {
    say(errors[error][V.lang])
    return
  }
  if (!journal.apply(a)) return
  const cur = run()
  let side = 0
  if ('at' in a) {
    const { q, r } = s.tiles[a.at]
    const [x, z] = worldXZ(q, r)
    side = clamp((x * Math.cos(stage.angle) - z * Math.sin(stage.angle)) * 0.09, -0.68, 0.68)
  }
  if (!save.reduced) stage.effects.show(a, s, cur)
  gardenCue(a, side, a.type === 'harvest' && project(s).awaken.length > 0, cur.over)
  commit()
  if (a.type === 'harvest') {
    const n = project(s).awaken.length
    if (!cur.over && !cur.offer.length)
      say(
        V.t('收获　生机 +', 'Harvest · Vitality +') +
          cur.last!.life +
          (n ? V.t('　唤醒信标 × ', ' · Beacons +') + n : ''),
      )
    selected = ''
    forecast = 0
  } else if (a.type !== 'turn') selected = ''
  popup = cur.over ? 'results' : cur.offer.length ? 'draft' : null
  display()
}
function layout() {
  if (!journal) return
  const zone = document.getElementById('boardzone')?.getBoundingClientRect()
  if (zone) stage.layout = { x: zone.left, y: zone.top, w: zone.width, h: zone.height }
  stage.blocked = Array.from(app.querySelectorAll('.layers,.orbit,.inventory,.info,.reread')).map(
    (el) => {
      const { x, y, width: w, height: h } = el.getBoundingClientRect()
      return { x, y, w, h }
    },
  )
  if (photo)
    stage.layout = {
      x: innerWidth * 0.025,
      y: innerHeight * 0.028,
      w: innerWidth * 0.95,
      h: innerHeight * 0.89,
    }
  stage.adjust()
}
function picture() {
  const s = run(),
    frame = s.album[photoIndex]
  return frame ? develop(s, frame) || s : s
}
// Scrubbing keeps the same input element alive, including pointer capture.
// No playback operation writes to the journal.
function scrub(index: number, play = false) {
  if (!photo) return
  const last = run().album.length
  photoIndex = clamp(index, 0, last)
  playing = play && photoIndex < last
  advanceAt = performance.now() + 1150
  const range = document.querySelector<HTMLInputElement>('#scrub')
  const note = app.querySelector('.album span')
  const button = app.querySelector<HTMLButtonElement>('button[data-do="play-album"]')
  if (range) range.value = String(photoIndex)
  if (button) {
    button.innerHTML = sym(playing ? 'pause' : 'play')
    button.setAttribute(
      'aria-label',
      (button.title = playing ? V.t('暂停回看', 'Pause') : V.t('播放回顾', 'Play time-lapse')),
    )
  }
  const current = picture()
  if (note)
    note.innerHTML =
      '<b>' +
      V.t('第 ', 'Day ') +
      current.day +
      V.t(' 天', '') +
      '</b><small>' +
      sym('life') +
      current.life +
      '</small>'
  const flux = project(current)
  stage.sync(current, flux)
  landscape(flux.sky, chartById(run().id).theme)
  stage.tick(0)
}
function updateBoard() {
  if (!journal) return
  const s = run()
  let display = photo ? picture() : s
  if (tool && selected && !forecast && !photo && !popup && s.tiles[selected]?.kind === 'field') {
    const draft: Action = { type: 'make', at: selected, build: tool, dir }
    display = act(s, draft)
  }
  const when = display.day + forecast
  const trueFlux = project(s, when),
    flux = s === display ? trueFlux : project(display, when)
  stage.mask = photo ? 'land' : mask
  stage.path = !photo && s.tiles[selected]?.kind === 'altar' ? waterPath(s, trueFlux, selected) : []
  stage.sync(display, flux)
  landscape(flux.sky, chartById(run().id).theme)
  stage.highlight(photo ? '' : selected)
  stage.highlight('', true)
  view = { journal, selected, tool, dir, mask, forecast, display, flux, trueFlux }
}
function display() {
  const { t, lang } = V
  const rack = app.querySelector('.racks')
  if (rack) currentScroll = rack.scrollLeft
  if (journal) updateBoard()
  if (popup) {
    switch (popup) {
      case 'prefs':
        app.innerHTML = V.prefs(!!journal)
        break
      case 'atlas':
        app.innerHTML = V.atlas()
        break
      case 'guide':
        app.innerHTML = V.guide(guide)
        break
      case 'free':
        app.innerHTML = V.free()
        break
      case 'draft':
        app.innerHTML = V.draft(run())
        break
      case 'results':
        app.innerHTML = V.results(run())
        break
      case 'restart':
        app.innerHTML = V.modal(
          t('重新开始？', 'Start over?'),
          '<p>' +
            t(
              '将用新花园替换本岛的进度。已获得的最高分与星级会保留。',
              'This replaces the current garden on this island. Your personal best and stars will stay.',
            ) +
            '</p>' +
            btn('restart', 'cycle', t('重新开始', 'Start over'), 'major'),
        )
        break
      case 'pass':
        app.innerHTML = V.modal(
          t('提前收获？', 'Harvest early?'),
          '<p>' +
            t('今天还有 ', 'You have ') +
            run().actions +
            t(
              ' 次行动未使用。未用的行动不会保留到明天。',
              ' actions left. They expire at the end of the day.',
            ) +
            '</p>' +
            btn('pass', 'light', t('结束今天', 'End day'), 'major'),
        )
        break
      case 'import':
        if (incoming)
          app.innerHTML = V.modal(
            t('导入花园', 'Import garden'),
            '<p>' +
              chartById(incoming.id).name[lang] +
              t(' · 第 ', ' · Day ') +
              incoming.day +
              t(
                ' 天。此操作将替换同一岛屿的当前存档。',
                '. This replaces the current save for this island.',
              ) +
              '</p>' +
              btn('accept', 'open', t('导入并打开', 'Import and open'), 'major'),
          )
        break
      case 'welcome': {
        const c = chartById(run().id)
        app.innerHTML = V.modal(
          c.name[lang],
          '<div class="lesson-art">' +
            sym('drop') +
            sym('forward') +
            sym('altar') +
            sym('forward') +
            sym('life') +
            '</div><p>' +
            (c.goal
              ? t(
                  '在 ' +
                    c.days +
                    ' 天内唤醒 ' +
                    c.altars.length +
                    ' 座信标，并让生机达到 ' +
                    c.goal +
                    '。',
                  'Wake ' +
                    c.altars.length +
                    ' beacons and reach ' +
                    c.goal +
                    ' vitality in ' +
                    c.days +
                    ' days.',
                )
              : t(
                  '这里没有期限，按照自己的节奏布置花园。',
                  'No deadline here. Grow at your own pace.',
                )) +
            '</p><p>' +
            t(
              '从泉眼旁修一段水渠，点信标可查看通水路线。种向阳花积累生机。每天用完行动后收获。',
              'Build a canal next to the spring. Tap a beacon to see a water route. Plant sunbuds to earn vitality, then harvest.',
            ) +
            '</p>' +
            btn('lesson', 'compass', t('预览第一段水渠', 'Preview a canal'), 'major'),
          '',
          false,
          t('园丁的第一天', 'YOUR FIRST DAY'),
        )
        break
      }
    }
  } else if (!journal) app.innerHTML = V.home()
  else if (photo) app.innerHTML = V.gallery(run(), photoIndex, playing, !!stage.closeup)
  else {
    app.innerHTML = V.play(view!)
    const tools = app.querySelector('.racks') as HTMLElement
    tools.scrollLeft = currentScroll
  }
  layout()
  stage.tick(0)
  sun()
}
function sun() {
  const el = document.getElementById('sun')
  if (!el || !journal || !stage.layout) return
  const zone = stage.layout
  const [q, r] = dirs[stage.flux.sun],
    [dx, dz] = worldXZ(q, r)
  const a = stage.angle
  const x = -(dx * Math.cos(a) - dz * Math.sin(a)),
    y = -(dx * Math.sin(a) + dz * Math.cos(a))
  const angle = Math.atan2(y, x)
  const span = Math.min(
    zone.w * 0.488,
    (innerHeight / stage.viewH) * (chartById(run().id).radius + 1.075) * 1.732,
  )
  // Slide along the rim near a beacon without changing the arrow's bearing.
  const clearance = innerWidth <= 780 || innerWidth / innerHeight <= 1.08 ? 33 : 42
  let px = 0,
    py = 0
  for (const shift of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
    const a = angle + (shift * clearance * 0.81) / Math.max(span, 95)
    px = zone.x + zone.w * 0.5 + Math.cos(a) * span
    py = zone.y + zone.h * 0.5 + Math.sin(a) * Math.min(span * 0.883, zone.h * 0.475)
    if (stage.pinCenters.every(([sx, sy]) => Math.hypot(sx - px, sy - py) >= clearance)) break
  }
  el.style.left = px + 'px'
  el.style.top = py + 'px'
  el.style.transform = 'translate(-50%,-50%) rotate(' + (angle + Math.PI * 0.5) + 'rad)'
}
function rewind(redo: boolean) {
  if (!journal || popup || photo) return
  if (redo ? journal.redo() : journal.undo()) {
    stage.effects.clear()
    selected = ''
    forecast = 0
    commit()
    if (run().offer.length) popup = 'draft'
    display()
  }
}
function close() {
  if (['results', 'draft', 'welcome'].includes(popup || '')) return
  if (popup) {
    popup = journal && run().over ? 'results' : null
    incoming = null
  } else if (photo) {
    photo = false
    stage.closeup = ''
    stage.zoom = savedZoom
    playing = false
    if (run().over) popup = 'results'
  } else if (!journal) return
  else if (selected || forecast) {
    selected = ''
    forecast = 0
  } else popup = 'prefs'
  display()
}
function download(blob: Blob, name: string) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(blob)
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
}
function browse() {
  const field = document.createElement('input')
  field.type = 'file'
  field.accept = '.json,application/json'
  field.onchange = async () => {
    const file = field.files?.[0]
    if (!file) return
    try {
      incoming = file.size > 80000 ? null : importBoard(await file.text())
    } catch {
      incoming = null
    }
    if (!incoming) {
      say(V.t('无法读取此花园文件。', 'This garden file could not be read.'))
      return
    }
    popup = 'import'
    display()
  }
  field.click()
}
function previewSeed(input: HTMLInputElement) {
  const preview = document.getElementById('map-preview')
  if (preview) preview.innerHTML = V.mapPreview(input.value)
}
app.addEventListener('input', (e) => {
  if (e.target instanceof HTMLInputElement && e.target.id === 'seed-input') previewSeed(e.target)
  if (e.target instanceof HTMLInputElement && e.target.id === 'scrub') scrub(e.target.valueAsNumber)
})
function changeSubject(id: string) {
  if (!photo || !journal) return
  const entering = !!id && !stage.closeup
  stage.closeup = id
  if (id) photoSubject = id
  if (entering) {
    stage.tilt = 0.49
    stage.lensZoom = 1
  }
  if (!id) stage.zoom = 1
  display()
  if (entering) say(V.t('轻点切换特写，拖动调整角度', 'Tap a tile to focus. Drag to orbit and tilt.'))
}
function handle(id: string) {
  const { t } = V
  if (id === 'back' || id === 'leave-photo') {
    close()
    return
  }
  if (id === 'lang' || id === 'precision' || id === 'motion') {
    if (id === 'lang') save.language = V.zh ? 'en' : 'zh'
    if (id === 'precision') save.quality = (save.quality + 1) % 3
    if (id === 'motion') save.reduced = !save.reduced
    settings()
    store()
    display()
    return
  }
  if (id === 'begin') {
    const next = campaign.find((c) => !save.scores[c.id]?.stars)
    if (next) start(next)
    else {
      popup = 'atlas'
      display()
    }
    return
  }
  if (id === 'continue') {
    start(chartById(save.last))
    return
  }
  if (id === 'daily') {
    start(custom(daySeed(), true))
    return
  }
  if (id === 'atlas' || id === 'guide' || id === 'prefs' || id === 'free') {
    guide = 0
    popup = id
    display()
    return
  }
  if (id === 'roll') {
    const el = document.getElementById('seed-input') as HTMLInputElement
    el.value = String(Math.floor(1 + Math.random() * 999999998))
    previewSeed(el)
    return
  }
  if (id === 'new-free') {
    const el = document.getElementById('seed-input') as HTMLInputElement
    if (!/^\d{1,9}$/.test(el.value)) {
      say(t('请输入 1 到 9 位数字。', 'Use one to nine digits.'))
      return
    }
    start(custom(Number(el.value)))
    return
  }
  if (id.startsWith('resume-')) {
    start(chartById(id.slice(7)))
    return
  }
  if (id === 'later' || id === 'earlier') {
    guide = clamp(guide + (id === 'later' ? 1 : -1), 0, 3)
    display()
    return
  }
  if (id.startsWith('island-')) {
    start(campaign[Number(id.slice(7))])
    return
  }
  if (id === 'import') {
    browse()
    return
  }
  if (id === 'accept' && incoming) {
    start(chartById(incoming.id), false, incoming)
    incoming = null
    return
  }
  if (id === 'home') {
    setupHome()
    return
  }
  if (!journal) return
  if (id === 'export') {
    download(
      new Blob([exportBoard(run())], { type: 'application/json' }),
      'heliofen-' + run().id + '-day-' + run().day + '.json',
    )
    return
  }
  if (id === 'photo' || id === 'watch') {
    stage.effects.clear()
    savedZoom = stage.zoom
    stage.zoom = 1
    stage.closeup = ''
    photoSubject =
      selected || Object.keys(run().tiles).find((id) => run().tiles[id].kind === 'spring') || ''
    selected = ''
    forecast = 0
    photo = true
    photoIndex = run().album.length
    playing = false
    popup = null
    display()
    return
  }
  if (id === 'focus-photo' && photo) {
    changeSubject(stage.closeup ? '' : photoSubject)
    return
  }
  if (id === 'play-album') {
    scrub(photoIndex === run().album.length ? 0 : photoIndex, !playing)
    return
  }
  if (id === 'snap') {
    const file =
      'heliofen-' + run().id + '-day-' + picture().day + (stage.closeup ? '-detail' : '') + '.png'
    still(
      stage.renderer,
      () => stage.tick(0),
      (blob) => {
        if (blob) download(blob, file)
        else say(t('照片生成失败', 'Could not save the photo'))
      },
    )
    return
  }
  if (id === 'next-island') {
    start(campaign[Number(run().id)])
    return
  }
  if (id === 'reset') {
    popup = 'restart'
    display()
    return
  }
  if (id === 'restart') {
    start(chartById(run().id), true)
    return
  }
  if (id === 'lesson') {
    popup = null
    save.seen = true
    store()
    tip()
    return
  }
  if (id === 'undo' || id === 'redo') {
    rewind(id === 'redo')
    return
  }
  if (id.startsWith('gift-')) {
    doMove({ type: 'gift', gift: id.slice(5) as Charm })
    return
  }
  if (id.startsWith('show-')) {
    const gift = gifts[id.slice(5) as Charm]
    say(gift[0][V.lang] + ' · ' + gift[1][V.lang])
    return
  }
  if (id === 'rotate-L' || id === 'rotate-R') {
    stage.rotate(id === 'rotate-L' ? -1 : 1)
    return
  }
  if (id === 'plus' || id === 'minus') {
    stage.closer(id === 'plus' ? 1.15 : 1 / 1.15)
    return
  }
  if (id === 'fit') {
    stage.target = stage.angle + mod(0.28 - stage.angle + Math.PI, Math.PI * 2) - Math.PI
    stage.zoom = 1
    stage.adjust()
    return
  }
  if (id.startsWith('mask-')) {
    mask = id.slice(5) as Lens
    display()
    return
  }
  if (id.startsWith('ahead-')) {
    forecast = Number(id.slice(6))
    if (forecast && mask === 'land') mask = 'shadow'
    display()
    return
  }
  if (id.startsWith('tool-')) {
    const b = id.slice(5) as Build
    tool = b === tool ? null : b
    dir = 0
    forecast = 0
    if (selected && run().tiles[selected]?.kind !== 'field') selected = ''
    display()
    const btn = app.querySelector('[data-do="' + id + '"]')
    btn?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    return
  }
  if (id.startsWith('pin-')) {
    const key = id.slice(4)
    if (run().tiles[key]?.need) {
      mask = stage.flux.stats[key].linked ? 'shadow' : 'water'
      if (innerWidth < 780) say(conditions[run().tiles[key].need!][V.lang])
      chooseNext(key)
    }
    return
  }
  if (id === 'hint') {
    tip()
    return
  }
  if (id === 'cancel') {
    selected = ''
    display()
    return
  }
  if (id === 'make' && tool && selected) {
    doMove({ type: 'make', build: tool, at: selected, dir })
    return
  }
  if (id === 'grow' || id === 'clear' || id === 'turn') {
    if (selected) doMove({ type: id, at: selected })
    return
  }
  if (id === 'turn-draft') {
    dir = (dir + 1) % 6
    display()
    return
  }
  if (id === 'harvest' || id === 'pass') {
    if (id !== 'pass' && run().actions && !forecast) {
      const canAfford = types
        .slice(0, chartById(run().id).open)
        .some((build) =>
          Object.keys(run().tiles).some(
            (at) => refuse(run(), { type: 'make', build, at, dir: 0 }) === null,
          ),
        )
      if (canAfford) {
        popup = 'pass'
        display()
        return
      }
    }
    doMove({ type: 'harvest' })
    return
  }
}
app.addEventListener('click', (e) => {
  const el = (e.target as Element).closest<HTMLButtonElement>('button[data-do]')
  if (el && !el.disabled) {
    const id = el.dataset.do!
    if (!['make', 'turn', 'grow', 'pass', 'clear', 'harvest'].includes(id) && !id.startsWith('gift-')) {
      const leaf =
        id === 'begin' ||
        id === 'daily' ||
        id === 'continue' ||
        id === 'new-free' ||
        id.startsWith('island-')
      sound.play(
        leaf
          ? 'glint'
          : id === 'tool-canal'
            ? 'drop'
            : id.startsWith('ahead-') || id === 'photo' || id === 'snap'
              ? 'crystal'
              : 'tap',
        leaf ? 0.47 : 0.69,
      )
    }
    handle(id)
  }
})
canvas.addEventListener('pointerdown', (e) => {
  if (!journal || popup || drag) return
  drag = {
    x: e.clientX,
    y: e.clientY,
    id: e.pointerId,
    start: stage.angle,
    moved: false,
    tilt: stage.tilt,
  }
  canvas.setPointerCapture(e.pointerId)
})
canvas.addEventListener('pointermove', (e) => {
  if (!journal || popup) return
  if (drag && drag.id === e.pointerId) {
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (Math.hypot(dx, dy) > 6) drag.moved = true
    if (drag.moved) {
      stage.angle = stage.target = drag.start - dx * 0.009
      if (photo && stage.closeup) stage.tilt = clamp(drag.tilt + dy * 0.006, 0.29, 1.24)
      stage.highlight('', true)
    }
  } else if (e.pointerType === 'mouse' && !photo) {
    const id = stage.pick(e.clientX, e.clientY)
    if (id !== stage.focus) stage.highlight(id, true)
  }
})
canvas.addEventListener('pointerup', (e) => {
  if (!drag || drag.id !== e.pointerId) return
  const moved = drag.moved
  drag = undefined
  if (moved || !journal || popup) return
  if (photo) {
    const key = stage.subject(e.clientX, e.clientY)
    if (key && key !== stage.closeup) {
      sound.play('crystal', 0.51)
      changeSubject(key)
    }
    return
  }
  const at = stage.pick(e.clientX, e.clientY)
  if (!at) {
    if (selected) handle('cancel')
    return
  }
  if (e.shiftKey && tool && run().tiles[at].kind === 'field')
    doMove({ type: 'make', at, build: tool, dir })
  else chooseNext(at)
})
canvas.addEventListener('pointercancel', () => {
  drag = undefined
})
canvas.addEventListener('pointerleave', () => stage.highlight('', true))
canvas.addEventListener(
  'wheel',
  (e) => {
    if (!popup && journal) {
      e.preventDefault()
      stage.closer(Math.exp(-e.deltaY * 0.00112))
    }
  },
  { passive: false },
)
window.addEventListener('resize', () => {
  stage.resize()
  layout()
  stage.tick(0)
  sun()
})
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.repeat) return
  if (e.code === 'Escape') {
    close()
    return
  }
  if (e.target instanceof HTMLInputElement) {
    if (e.code === 'Enter' && popup === 'free') handle('new-free')
    return
  }
  if (popup || !journal) return
  if (e.code === 'KeyQ' || e.code === 'KeyE') {
    stage.rotate(e.code === 'KeyQ' ? -1 : 1)
    return
  }
  if (photo) {
    if (!e.ctrlKey && e.code === 'KeyF') handle('focus-photo')
    if (e.code === 'Equal' || e.code === 'Minus') stage.closer(e.code === 'Equal' ? 1.15 : 1 / 1.15)
    return
  }
  if (e.code === 'KeyZ' || e.code === 'KeyY') {
    e.preventDefault()
    rewind(e.code === 'KeyY' || e.shiftKey)
    return
  }
  if (e.ctrlKey) return
  const n = Number(e.key)
  if (n > 0 && n <= chartById(run().id).open) {
    handle('tool-' + types[n - 1])
    return
  }
  if (e.code === 'Space') {
    e.preventDefault()
    handle('harvest')
  }
  if (e.code === 'KeyR') handle(run().tiles[selected]?.kind === 'lens' ? 'turn' : 'turn-draft')
  if (e.code === 'Enter' && !(document.activeElement instanceof HTMLButtonElement)) handle('make')
})
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  say(V.t('暂时失去画面，进度已保留。', 'Graphics paused. Your garden is saved.'))
})
canvas.addEventListener('webglcontextrestored', () => {
  stage.renderer.shadowMap.needsUpdate = true
  display()
})
function frame(now: number) {
  requestAnimationFrame(frame)
  const dt = (now - stamp) / 1000
  if (document.hidden || popup || dt < 1 / (save.reduced ? 24 : 54)) return
  stamp = now
  if (photo && playing && now >= advanceAt) scrub(photoIndex + 1, true)
  if (dt > 0.064 && dt < 2 && save.quality === 1) {
    if (++slow >= 18 && stage.precision > 0.79) {
      stage.precision = Math.max(0.79, stage.precision * 0.78)
      stage.resize()
      slow = 0
    }
  } else slow = Math.max(0, slow - 1)
  stage.tick(Math.min(dt, 0.096))
  sun()
}
sound.bind('crystal', ['tap', 'soil', 'canal', 'drop', 'joinery', 'glint', 'bloom'])
settings()
setupHome()
requestAnimationFrame(frame)
