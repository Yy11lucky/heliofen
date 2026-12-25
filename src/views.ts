import { sound } from './audio.ts'
import { campaign, chartById, custom, daySeed, types, weather, worldXZ } from './atlas.ts'
import type { Chart, Build } from './atlas.ts'
import { costs, refuse, price, isBuild, active, stars, milestones } from './garden.ts'
import type { State, Projection, Action, Gain } from './garden.ts'
import { sym, miniature, crest } from './icons.ts'
import type { Icon } from './icons.ts'
import { starCount } from './journal.ts'
import type { Archive, Journal } from './journal.ts'
import {
  names,
  detail,
  weatherName,
  weatherIcon,
  effect,
  gifts,
  symbols,
  conditions,
  needs,
  errors,
} from './text.ts'
import { nudge, opening } from './planning.ts'
import type { Lens } from './stage.ts'

export const two = (n: number) => String(n).padStart(2, '0')
export function iconButton(action: string, i: Icon, title: string, disabled = false, extra = '') {
  return `<button class="circle ${extra}" data-do="${action}" aria-label="${title}" title="${title}" ${disabled ? 'disabled' : ''}>${sym(i)}</button>`
}
export function btn(action: string, i: Icon, label: string, style = '', disabled = false) {
  return `<button class="button ${style}" data-do="${action}" ${disabled ? 'disabled' : ''}>${sym(i)}<span>${label}</span>${style.includes('major') ? sym('forward') : ''}</button>`
}
const amount = (k: 'light' | 'seed' | 'life' | 'action', n: number | string, plus = false) =>
  `<span class="amt ${k}">${sym(k)}${plus ? '+' : ''}${n}</span>`
export function income(g: Gain) {
  return [
    g.light ? amount('light', g.light, true) : '',
    g.seed ? amount('seed', g.seed, true) : '',
    g.life ? amount('life', g.life, true) : '',
  ].join('')
}
function expense(c: [number, number]) {
  return (c[0] ? amount('light', c[0]) : '') + (c[1] ? amount('seed', c[1]) : '')
}
function starsRow(n: number) {
  return `<span class="stars">${[1, 2, 3].map((j) => `<i class="${n >= j ? 'won' : ''}">${sym('star')}</i>`).join('')}</span>`
}
function sampleMap(c: Chart) {
  const r = 5.36 / (c.radius + 0.35),
    a = 0.19
  const pts = Array.from(
    { length: 6 },
    (_, i) => Math.sin(i * 1.047) * r * 2.26 + ',' + Math.cos(i * 1.047) * r * 1.83,
  ).join(' ')
  let m = ''
  for (let q = -c.radius; q <= c.radius; q++)
    for (let y = -c.radius; y <= c.radius; y++) {
      if (Math.abs(q + y) > c.radius || c.holes.some(([x, z]) => x === q && y === z)) continue
      const [x, z] = worldXZ(q, y)
      const fill = c.rocks.some(([qx, r]) => qx === q && r === y)
        ? '#749180'
        : c.altars.some(([qx, r]) => qx === q && r === y)
          ? '#e8a038'
          : (!q && !y) || c.wells.some(([qx, r]) => qx === q && r === y)
            ? '#42aeac'
            : ['#8cb975', '#c0d679', '#94c880'][(12 + q + 2 * y) % 3]
      m += `<polygon points="${pts}" fill="${fill}" transform="translate(${(x * Math.cos(a) - z * Math.sin(a)) * r * 2.42} ${(z * Math.cos(a) + x * Math.sin(a)) * r * 2.02})"/>`
    }
  return `<svg class="atlas-map" viewBox="-27 -25 54 50" aria-hidden="true">${m}</svg>`
}
export type PlayView = {
  journal: Journal
  selected: string
  tool: Build | null
  dir: number
  mask: Lens
  forecast: number
  display: State
  flux: Projection
  trueFlux: Projection
}
export function views(save: Archive) {
  const zh = save.language === 'zh',
    lang = zh ? 0 : 1,
    t = (cn: string, en: string) => (zh ? cn : en)
  function home() {
    const run = save.runs[save.last]
    const resume = run && !run.over
    return `<div class="cover appear">
   <header><div class="studio">${crest} <span>${t('苔光群岛', 'Heliofen')}</span></div>
    <div class="navgroup"><span class="starcount">${sym('star')}${starCount(save)} <em>/ 27</em></span>
     ${sound.button(zh, 'circle')}${iconButton('guide', 'book', t('园丁手册', 'Field guide'))}${iconButton('prefs', 'settings', t('设置', 'Settings'))}
     <button class="circle" data-do="lang">${t('EN', '中')}</button></div></header>
   <main class="intro"><div class="flourish"><i></i>${sym('light')}<i></i></div>
    <h1>Heliofen</h1>
    <div class="subtitle">${t('苔 光 群 岛', 'GARDENS ABOVE THE CLOUDS')}</div>
    <p>${t('引泉水，借日光，唤醒云端的花园。', 'Guide the water. Bend the light. Wake an island.')}</p>
    <div class="startlist">
     ${btn(resume ? 'continue' : 'begin', resume ? 'seed' : 'compass', resume ? t('继续花园', 'Continue') : t('启程', 'Start a garden'), 'major')}
     ${resume ? `<div class="last">${chartById(run.id).name[lang]} &nbsp;·&nbsp; ${t('第 ', 'Day ')}${run.day}${t(' 天', '')}</div>` : ''}
     <div class="duo">${btn('atlas', 'atlas', t('岛屿图鉴', 'Atlas'))}${btn('daily', 'daily', t('每日岛', 'Daily'))}</div>
     ${btn('free', 'dice', t('自由花园', 'Open garden'), 'quiet')}
    </div>
   </main>
   <footer><button data-do="import">${sym('open')}${t('导入花园', 'Import a garden')}</button><span class="edition">HELIOFEN &nbsp;·&nbsp; 1.1</span></footer></div>`
  }
  function modal(title: string, body: string, cls = '', close = true, sub = '') {
    return `<div class="scrim"><section class="sheet appear ${cls}" role="dialog" aria-label="${title}" aria-modal="true">
    ${close ? iconButton('back', 'close', t('关闭', 'Close'), false, 'shut') : ''}
    <div class="kicker">${sub || 'H E L I O F E N'}</div><h2>${title}</h2>${body}</section></div>`
  }
  function atlas() {
    return modal(
      t('岛屿图鉴', 'Island atlas'),
      `<div class="atlas-grid">${campaign
        .map((c, i) => {
          const r = save.runs[c.id],
            sc = save.scores[c.id]
          return `<button class="island ${c.theme}" data-do="island-${i}"><div>${sampleMap(c)}</div><div><span class="chapter">${two(i + 1)} &nbsp;/&nbsp; ${c.days} ${t('天', 'days')}</span><b>${c.name[lang]}</b>${r && !r.over ? `<small>${t('进行中 · 第 ', 'Resume · Day ')}${r.day}${t(' 天', '')}</small>` : starsRow(sc?.stars || 0)}</div></button>`
        })
        .join(
          '',
        )}</div><p class="muted">${t('每座岛单独存档。建议从露水庭院开始，逐步认识八种设施。', 'Each island has its own save. Start at Dewdrop Court to learn the eight buildings.')}</p>`,
      'atlas',
      true,
      t('九座岛屿　·　', 'NINE ISLANDS　·　') + starCount(save) + ' / 27',
    )
  }
  function guide(index: number) {
    const content = [
      [
        t('唤醒信标', 'Wake every beacon'),
        t(
          '先选择水渠，再点泉眼旁的空地。确认建造后，水会流向相邻六格。信标同时满足水路与光照条件，收获时就会永久点亮。',
          'Select Canal, then choose an empty hex beside the spring. Confirm to water all six neighbours. Each beacon needs a permanent water link and the right light at harvest.',
        ),
        t(
          '在期限内点亮全部信标并积累足够生机。点信标查看最短引水路线。',
          'Meet the vitality goal and wake all beacons by the last day. Select a beacon for its water route.',
        ),
      ],
      [
        t('转动的太阳', 'The turning sun'),
        t(
          '太阳每天转过 60°。果林向背光方向投影两格，风车和山岩投影三格，雾天多一格。阴影照顾绒菇，向阳花喜光。',
          'The sun turns 60° a day. Orchards shade two hexes and mills and crags shade three. Mist adds one. Morels thrive in shade. Sunbuds prefer light.',
        ),
        t(
          '切换日照图层查看规则判定，点天气预报可预览以后两天的结果。',
          'Open the sun layer for exact shade coverage. Select a forecast to preview either of the next two days.',
        ),
      ],
      [
        t('三种光与水', 'Light and water'),
        t(
          '日辉信标需要阳光或镜光，月荫信标需要阴影，折光信标只认镜光。镜塔沿箭头射出三格，其他镜塔可以接力。旋转镜塔不消耗行动。',
          'Dawn accepts sun or a beam. Dusk needs shade. Prism needs a beam. Powered lenses reach three hexes and can activate other lenses. Turning a lens is free.',
        ),
        t(
          '雨天能浇灌植物，但只有泉眼和接通的水渠能为信标供水。',
          'Rain waters crops. Only a spring or a connected canal can feed a beacon.',
        ),
      ],
      [
        t('每天的选择', 'Plan your day'),
        t(
          '每天可行动两次，每四天多一次。建造、升级、拆除各消耗一次。第 4、8、12 天选择永久赠礼。最后一天收获后结算。',
          'Spend two actions a day, three every fourth day. Building, upgrading or removing costs one. Choose permanent gifts on days 4, 8 and 12. The final harvest ends the season.',
        ),
        t(
          '拖动或 Q / E 旋转，滚轮缩放。数字键选择设施，Z / Y 撤销或重做，回车确认建造，空格收获，Esc 取消。',
          'Drag or Q / E to rotate. Scroll to zoom. Numbers pick buildings, Z / Y undo or redo, Enter confirms, Space harvests and Esc cancels.',
        ),
      ],
    ]
    const [title, first, last] = content[index]
    return modal(
      title,
      `<div class="lesson-art">${[
        ['canal', 'sunbud', 'wood'],
        ['wood', 'mill', 'morel'],
        ['lens', 'canal', 'lens'],
        ['hive', 'lodge', 'mill'],
      ][index]
        .map((k) => miniature(k as Build))
        .join('')}</div>
     <p>${first}</p><p>${last}</p>
     <div class="steps">${iconButton('earlier', 'prev', t('上一页', 'Previous'), index === 0)}${content.map((_, j) => `<i class="${j === index ? 'on' : ''}"></i>`).join('')}${btn(index === 3 ? 'back' : 'later', index === 3 ? 'tick' : 'next', index === 3 ? t('知道了', 'Got it') : t('下一页', 'Next'), 'green')}</div>`,
      '',
      true,
      t('园丁手册　', 'FIELD GUIDE　') + two(index + 1) + ' / 04',
    )
  }
  function prefs(inGame: boolean) {
    const row = (id: string, name: string, value: string) =>
      `<button class="pref" data-do="${id}">${name}<b>${value}${sym('next')}</b></button>`
    return modal(
      t('设置', 'Settings'),
      row('lang', 'Language / 语言', zh ? '简体中文' : 'English') +
        row(
          'precision',
          t('画面精度', 'Resolution'),
          [t('流畅', 'Low'), t('标准', 'Standard'), t('精细', 'Fine')][save.quality],
        ) +
        row(
          'motion',
          t('减少动态效果', 'Reduce motion'),
          save.reduced ? t('开', 'On') : t('关', 'Off'),
        ) +
        sound.panel(zh, 'circle') +
        (inGame
          ? `<div class="duo">${btn('export', 'save', t('导出花园', 'Export'))}${btn('reset', 'cycle', t('重开本岛', 'Restart'))}</div>`
          : '') +
        `<p class="muted">${t('进度保存在此浏览器。导出文件可以转移当前花园。', 'Progress stays in this browser. Export a garden to move it to another device.')}</p>`,
    )
  }
  function mapPreview(input: string) {
    if (!/^\d{1,9}$/.test(input))
      return '<p>' + t('请输入 1 到 9 位数字。', 'Use one to nine digits.') + '</p>'
    const c = custom(Number(input))
    const theme = {
      meadow: t('晴野', 'Sunlit meadow'),
      aqua: t('浅海', 'Lagoon'),
      peach: t('桃源', 'Peach grove'),
      snow: t('雪林', 'Snow forest'),
      dusk: t('晚霞', 'Sunset'),
    }[c.theme]
    const size = 3 * c.radius * (c.radius + 1) + 1 - c.holes.length
    return (
      '<div class="mini-isle ' +
      c.theme +
      '">' +
      sampleMap(c) +
      '</div><div><b>' +
      theme +
      '</b><small>' +
      size +
      t(' 格　·　', ' hexes · ') +
      (c.wells.length + 1) +
      t(' 泉眼　·　', c.wells.length ? ' springs · ' : ' spring · ') +
      c.altars.length +
      t(' 信标', ' beacons') +
      '</small>' +
      '<div class="spell">' +
      c.cycle
        .slice(0, 5)
        .map((s) => sym(weatherIcon[s]))
        .join('') +
      '</div></div>'
    )
  }
  function free() {
    const recent = Object.keys(save.runs)
      .filter((id) => id.startsWith('s'))
      .slice(-3)
      .reverse()
    return modal(
      t('自由花园', 'Open garden'),
      `<p>${t('不限天数，可使用全部设施。相同的岛屿编号会生成相同的地形与天气。', 'All buildings, no deadline. A matching seed produces the same island and weather.')}</p>
    <div class="seed-entry"><input id="seed-input" aria-label="${t('岛屿编号', 'Seed')}" inputmode="numeric" maxlength="9" value="${daySeed() % 1000000}"/>${iconButton('roll', 'dice', t('随机编号', 'Random seed'))}</div>
    <div id="map-preview" aria-live="polite">${mapPreview(String(daySeed() % 1000000))}</div>
    ${btn('new-free', 'seed', t('打开花园', 'Open garden'), 'major')}
    ${recent.length ? `<div class="recent">${recent.map((id) => `<button data-do="resume-${id}">#${id.slice(1)} &nbsp; · &nbsp; ${t('第 ', 'Day ')}${save.runs[id].day}${t(' 天', '')}${sym('next')}</button>`).join('')}</div>` : ''}`,
    )
  }
  function draft(s: State) {
    return modal(
      t('一份来自云端的礼物', 'A gift from the clouds'),
      `<p>${t('选择一项，效果持续到本岛结束。', 'Pick one. Its effect lasts on this island.')}</p>
   <div class="giftlist">${s.offer.map((k) => `<button data-do="gift-${k}">${sym(gifts[k][2])}<span><b>${gifts[k][0][lang]}</b><small>${gifts[k][1][lang]}</small></span>${sym('next')}</button>`).join('')}</div>`,
      '',
      false,
      t('第 ', 'DAY ') + s.day + t(' 天　·　云端赠礼', '　·　CHOOSE ONE'),
    )
  }
  function results(s: State) {
    const n = stars(s),
      c = chartById(s.id),
      next = campaign[Number(s.id)]
    const higher = milestones(c.goal)[n]
    const win =
      n === 3
        ? t('三星达成。最高分已保存。', 'Three stars! Your high score is saved.')
        : t('再获得 ', 'Earn ') +
          (higher - s.life) +
          t(' 生机即可达到下一星。', ' more vitality for the next star.')
    return modal(
      n ? t('花园苏醒了', 'The garden wakes') : t('季节落幕', 'Season’s end'),
      `<div class="report">${starsRow(n)}
    <div><span>${sym('life')}${t('生机', 'Vitality')}</span><b>${s.life} / ${c.goal}</b></div>
    <div><span>${sym('altar')}${t('信标', 'Beacons')}</span><b>${active(s)} / ${c.altars.length}</b></div></div>
    <p>${n ? win : active(s) < c.altars.length ? t('还有信标在沉睡。先把水路延伸到每座信标，再调整日照。', 'Some beacons are still asleep. Connect the water first, then change their light.') : t('所有信标已亮。试着更早升级高产设施，积累更多生机。', 'All beacons woke. Try upgrading your most productive hexes earlier.')}</p>
    ${n && next ? btn('next-island', 'atlas', t('前往', 'Sail to ') + next.name[lang], 'major') : btn('reset', 'cycle', t('再试一次', 'Try again'), 'major')}
    <div class="duo">${btn('watch', 'camera', t('回看花园', 'Time-lapse'))}${btn('export', 'save', t('导出花园', 'Export'))}</div>
    <div class="duo">${btn('home', 'home', t('主菜单', 'Home'))}${n && next ? btn('reset', 'cycle', t('重玩本岛', 'Replay')) : btn('atlas', 'atlas', t('岛屿图鉴', 'Atlas'))}</div>`,
      '',
      false,
      c.name[lang],
    )
  }
  function gallery(s: State, index: number, playing: boolean, closeup: boolean) {
    const last = s.album.length,
      pic = s.album[index] || s
    const action = playing ? t('暂停回看', 'Pause') : t('播放回顾', 'Play time-lapse')
    return `<div class="game"><div class="album paper">
     ${last ? iconButton('play-album', playing ? 'pause' : 'play', action) : ''}
     <span><b>${t('第 ', 'Day ')}${pic.day}${t(' 天', '')}</b><small>${sym('life')}${pic.life}</small></span>
     ${last ? `<input type="range" min="0" max="${last}" value="${index}" step="1" id="scrub" aria-label="${t('选择日期', 'Choose a day')}"/>` : ''}
     </div>
     <div class="photo-lens paper">
     ${btn('focus-photo', closeup ? 'atlas' : 'focus', closeup ? t('全岛', 'Overview') : t('特写', 'Close-up'), 'green')}
     ${iconButton('minus', 'minus', t('缩小', 'Zoom out'))}
     ${iconButton('plus', 'plus', t('放大', 'Zoom in'))}
     </div>
     <div class="photo-controls">
     ${iconButton('rotate-L', 'prev', t('左旋', 'Left'))}${btn('snap', 'camera', t('保存照片', 'Save photo'), 'green')}
     ${iconButton('rotate-R', 'next', t('右旋', 'Right'))}${iconButton('leave-photo', 'close', t('退出', 'Exit'))}
     </div></div>`
  }
  function weatherRow(s: State, offset: number, c: Chart) {
    return `<div class="forecast">${[0, 1, 2]
      .map((j) => {
        const day = s.day + j,
          w = weather(c, day)
        return `<button data-do="ahead-${j}" title="${effect[w.sky][lang]}" class="${offset === j ? 'chosen' : ''}" ${c.days && day > c.days ? 'disabled' : ''}>${sym(weatherIcon[w.sky])}<span>${j === 0 ? t('今天', 'Today') : t('第 ', 'Day ') + day + t(' 天', '')}</span></button>`
      })
      .join('')}</div>`
  }
  function inspector(v: PlayView) {
    const { selected: id, tool, dir, flux: f, display: s } = v,
      base = v.journal.board
    const tile = base.tiles[id],
      st = f.stats[id]
    if (!tile)
      return `<b class="info-name">${tool ? miniature(tool) + names[tool][lang] : sym('seed') + t('园丁笔记', 'Field notes')}</b>
     <p>${tool ? detail[tool][lang] : t('点选信标查看引水路线，或选择下方设施。', 'Inspect a beacon for a water route, or choose a building below.')}</p>`
    const kind = tile.kind,
      k = kind === 'field' && tool ? tool : kind
    const badge = `<div class="info-name">${isBuild(k) ? miniature(k) : sym(k === 'spring' ? 'drop' : k === 'altar' ? 'altar' : 'compass')} <b>${names[k][lang]}</b>
      <span class="tags">${st.wet ? sym('drop') : ''}${sym(st.ray ? 'action' : st.lit ? 'light' : 'shade')}</span></div>`
    if (kind === 'altar') {
      const need = tile.need!,
        when = opening(base, id),
        move = nudge(base, id)
      return (
        badge +
        `<p>${needs[need][lang]} · ${conditions[need][lang]}</p>
     <strong class="tip">${tile.awake ? t('已经唤醒', 'Awake') : st.ready ? t('收获时唤醒', 'Ready at harvest') : !st.linked ? t('沿蓝色标记延伸水渠', 'Follow the blue water route') : when > 0 ? t('预计唤醒日期　', 'Ready on day ') + when : t('需要调整光照', 'Adjust the light')}</strong>
     ${move ? btn('hint', 'compass', t('查看建议', 'Suggest a move'), 'green') : ''}`
      )
    }
    const incomeInfo = `<div class="gain">${income(st) || '—'}</div>`
    if (kind === 'field' && tool) {
      const a: Action = { type: 'make', at: id, build: tool, dir }
      const error = refuse(base, a),
        delta = f.total.life - v.trueFlux.total.life
      return (
        badge +
        `<p>${detail[k][lang]}</p>
      <div class="estimate">${expense(costs[tool])}<em>${t('生机变化', 'Vitality')} ${delta >= 0 ? '+' : ''}${delta}</em></div>
      <div class="choices">${tool === 'lens' ? iconButton('turn-draft', 'cycle', t('旋转', 'Rotate')) : ''}
      ${btn('make', 'tick', error ? errors[error][lang] : t('确认建造', 'Build'), 'green', !!error)}</div>`
      )
    }
    if (!isBuild(kind)) return badge + '<p>' + detail[k][lang] + '</p>'
    const error = refuse(s, { type: 'grow', at: id })
    return (
      badge +
      `<p>${detail[k][lang]}</p>${incomeInfo}<div class="choices">
    ${kind === 'lens' ? iconButton('turn', 'cycle', t('旋转', 'Rotate')) : ''}
    ${tile.level < 2 && kind !== 'canal' ? `<button class="grow" data-do="grow" ${error ? 'disabled' : ''}>${t('升级', 'Grow')}${expense(price({ type: 'grow', at: id }, s))}</button>` : ''}
    ${iconButton('clear', 'bin', t('拆除', 'Remove'), !s.actions, 'danger')}</div>`
    )
  }
  function play(v: PlayView) {
    const { journal, tool, flux: f, forecast, mask } = v,
      s = journal.board,
      c = chartById(s.id)
    const f2 = v.trueFlux,
      seen = active(s),
      ready = f2.awaken.length
    const beacons = Object.entries(s.tiles).filter(([, t]) => t.kind === 'altar')
    const stateTag = (id: string) => (s.tiles[id].awake ? 'awake' : f.stats[id].ready ? 'ready' : '')
    return `<div class="game"><div class="topbar">
     <div class="origin">${iconButton('home', 'home', t('返回主菜单', 'Home'))}<button class="mapname" data-do="atlas"><b>${c.name[lang]}</b><small>${t('第 ', 'Day ')}${two(s.day)}${c.days ? ' / ' + c.days : ''}${t(' 天', '')}</small></button></div>
     <div class="inventory">${(['light', 'seed', 'life'] as const).map((k) => `<div title="${{ light: t('日光', 'Light'), seed: t('种子', 'Seeds'), life: t('生机', 'Vitality') }[k]}">${amount(k, s[k])}<i>+${f.total[k]}</i></div>`).join('')}</div>
     <div class="navgroup">${iconButton('undo', 'undo', t('撤销', 'Undo'), !journal.history.length)}${iconButton('redo', 'redo', t('重做', 'Redo'), !journal.future.length)}${iconButton('guide', 'book', t('手册', 'Guide'))}${iconButton('prefs', 'settings', t('设置', 'Settings'))}</div>
   </div>
   <div id="boardzone"></div>
   <div class="side goals paper"><div class="goal-hd">${sym('life')} <b>${t('生机', 'Vitality')}</b><strong>${s.life}${c.goal ? ' / ' + c.goal : ''}</strong></div>
    <div class="progress"><i style="width:${c.goal ? clampPct(s.life / c.goal) : 100}%"></i></div>
    <div class="goal-hd">${sym('altar')}<b>${t('信标', 'Beacons')}</b><strong>${seen}${ready ? ' +' + ready : ''} / ${c.altars.length}</strong></div>
    <div class="objectives">${beacons.map(([id, tile], i) => `<button data-do="pin-${id}" class="${stateTag(id)} ${v.selected === id ? 'focused' : ''}">${sym(tile.awake ? 'tick' : symbols[tile.need!])} <span>${needs[tile.need!][lang]} ${i + 1}</span><em>${f.stats[id].linked ? sym('drop') : '·'}</em></button>`).join('')}</div>
    ${s.gifts.length ? `<div class="giftbar">${s.gifts.map((g) => `<button data-do="show-${g}" title="${gifts[g][0][lang]}">${sym(gifts[g][2])}</button>`).join('')}</div>` : ''}
   </div>
   <div class="side sky-info paper">
    <div class="weather-now"><b>${sym(weatherIcon[f.sky])}${weatherName[f.sky][lang]}</b><span>${effect[f.sky][lang]}</span></div>
    ${weatherRow(s, forecast, c)}
    <div class="layers">${(['land', 'water', 'shadow'] as const).map((m, i) => `<button data-do="mask-${m}" class="${mask === m ? 'chosen' : ''}">${sym((['atlas', 'drop', 'light'] as const)[i])}${[t('地形', 'Land'), t('水路', 'Water'), t('日照', 'Light')][i]}</button>`).join('')}</div>
    ${mask !== 'land' ? `<div class="legend">${mask === 'water' ? t('蓝　通水　·　棕　干燥', 'Blue · linked　Brown · dry') : t('金　日照　·　蓝　阴影', 'Gold · light　Blue · shade')}</div>` : ''}
   </div>
   <div class="pins">${beacons.map(([id, tile], j) => `<button class="pin ${tile.need} ${stateTag(id)}" data-do="pin-${id}" id="pin${id}" aria-label="${needs[tile.need!][lang]} ${j + 1}">${sym(tile.awake ? 'tick' : symbols[tile.need!])}</button>`).join('')}</div>
   <div class="info paper ${v.selected ? 'expanded' : ''}">${v.selected ? iconButton('cancel', 'close', t('取消', 'Cancel'), false, 'tiny') : ''}${inspector(v)}</div>
   <div class="orbit">${iconButton('rotate-L', 'prev', t('左旋', 'Left'))}${iconButton('fit', 'compass', t('复位', 'Reset view'))}${iconButton('rotate-R', 'next', t('右旋', 'Right'))}
     ${iconButton('minus', 'minus', t('缩小', 'Zoom out'))}${iconButton('plus', 'plus', t('放大', 'Zoom in'))}${iconButton('photo', 'camera', t('观景', 'Photo mode'))}</div>
   <div class="sun-arrow" id="sun">${sym('light')}<i></i></div>
   ${forecast ? `<button class="reread" data-do="ahead-0">${t('预览第 ', 'Preview · day ')}${s.day + forecast}${t(' 天　回到今天', ' · Back to today')}${sym('close')}</button>` : ''}
   <div class="toolbar">
    <div class="racks paper">${types
      .slice(0, c.open)
      .map(
        (k) =>
          `<button data-do="tool-${k}" title="${detail[k][lang]}" class="card ${tool === k ? 'selected' : ''} ${s.light < costs[k][0] || s.seed < costs[k][1] ? 'poor' : ''}">${miniature(k)}<b>${names[k][lang]}</b><span>${expense(costs[k])}</span></button>`,
      )
      .join('')}</div>
    <button class="harvest" data-do="${forecast ? 'ahead-0' : 'harvest'}">
    <span>${sym(forecast ? 'undo' : 'light')}<b>${forecast ? t('今天', 'Today') : t('收获', 'Harvest')}</b>${sym('next')}</span>
    <small>${t('行动剩余 ', 'Actions left ')}${s.actions} ${'●'.repeat(s.actions)}</small></button>
   </div></div>`
  }
  return {
    zh,
    lang,
    t,
    home,
    modal,
    atlas,
    guide,
    prefs,
    free,
    draft,
    results,
    play,
    mapPreview,
    gallery,
  }
}
function clampPct(n: number) {
  return Math.min(100, n * 100)
}
