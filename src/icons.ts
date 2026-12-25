import type { Build } from './atlas.ts'
const paths = {
  play: '<path d="M7 4v16l13-8z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  bin: '<path d="M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7m4-7v7"/>',
  light:
    '<circle cx="12" cy="12" r="4.25"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3m15 0h3M4.6 4.6l2.1 2.1m10.6 10.6 2.1 2.1m0-14.8-2.1 2.1M6.7 17.3l-2.1 2.1"/>',
  shade:
    '<path d="M20 15a8.9 8.9 0 0 1-11-11 9 9 0 1 0 11 11Z"/><path d="m16 3 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>',
  seed: '<path d="M12 21v-5M3 6q10 0 9 10Q3 16 3 6m18-3q-9 1-9 10 10 0 9-10ZM7 21h10"/>',
  life: '<path d="M12 12Q5 4 12 2q7 2 0 10Zm0 0q4-10 9-6 3 6-9 6Zm0 0q11 0 8 7-5 3-8-7Zm0 0q6 10-1 10-6-1 1-10Zm0 0Q8 22 3 18q-2-6 9-6Zm0 0Q2 13 3 6q6-4 9 6Z"/>',
  drop: '<path d="M12 2c-2 4-7 8-7 12a7 7 0 0 0 14 0c0-4-5-8-7-12Z"/><path d="M8 14q0 3 3 3"/>',
  altar: '<path d="m12 2 5 7-5 7-5-7zM4 8q-1 8 8 11 9-3 8-11M7 22h10M12 19v3"/>',
  brush: '<path d="M3 6q10 2 18-2v10q-9 3-18 0zm0 0v15M8 6v9"/>',
  action: '<path d="m12 2 2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7Z"/>',
  atlas: '<path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3zM8 3v15m8-12v15"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.01M8 16h.01M16 8h.01m0 8h.01M12 12h.01" stroke-width="3"/>',
  wind: '<path d="M2 9h13a3 3 0 1 0-3-3M3 13h16a2.5 2.5 0 1 0 0-5M5 17h7a2.5 2.5 0 1 1-2 4"/>',
  rain: '<path d="M6 14a4 4 0 0 1 1-8 6 6 0 0 1 11 2 3 3 0 1 1 0 6H6Zm2 3-1 3m6-3-1 4m6-4-1 3"/>',
  mist: '<path d="M4 7h13M2 11h17M6 15h16M3 19h11"/>',
  warm: '<path d="M2 14h20M7 14a5 5 0 0 1 10 0M12 3v3m-8 1 2 2m14-2-2 2M5 18h14M8 21h8"/>',
  prev: '<path d="m15 5-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  forward: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
  close: '<path d="M6 6l12 12M6 18 18 6"/>',
  tick: '<path d="m4 12 5 5L20 6"/>',
  undo: '<path d="M4 5v6h6M4 11c3-8 16-7 16 1.5 0 6-5 8-10 7"/>',
  redo: '<path d="M20 5v6h-6m6 0C17 3 4 4 4 12.5c0 6 5 8 10 7"/>',
  compass: '<circle cx="12" cy="12" r="9.25"/><path d="m16.5 7.5-2.75 6.25-6.25 2.75 2.75-6.25Z"/>',
  cycle: '<path d="M20 4v6h-6m6 0a8 8 0 0 0-15-2m-1 12v-6h6m-6 0a8 8 0 0 0 15 2"/>',
  home: '<path d="m2 11 10-8 10 8M5 9v12h5v-7h4v7h5V9"/>',
  settings:
    '<circle cx="12" cy="12" r="3.5"/><path d="m9 5 1-3h4l1 3 2 1 3-.4 2 3.5-2.3 2.3v2L22 16l-2 3.5-3-.8-2 1-1 2.3h-4l-1-2.3-2-1-3 .8L2 16l2.3-2.6v-2L2 9l2-3.5L7 6Z"/>',
  book: '<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6Zm0 0v14M6 9l2 .3M6 13l2 .3m8-4 2-.3m-2 4.3 2-.3"/>',
  focus: '<path d="M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5"/><circle cx="12" cy="12" r="4.5"/>',
  camera:
    '<rect x="2" y="6" width="20" height="14" rx="3"/><circle cx="12" cy="13" r="4"/><path d="M8 6l1-3h6l1 3"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  daily:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-9 3v5m-2.5-2.5h5"/>',
  save: '<path d="M12 2v13m-5-5 5 5 5-5M4 15v6h16v-6"/>',
  open: '<path d="M12 16V3M7 8l5-5 5 5M4 15v6h16v-6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  star: '<path fill="currentColor" d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',
}
export type Icon = keyof typeof paths
export function sym(i: Icon) {
  return `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${paths[i]}</svg>`
}
const art: Record<Build, string> = {
  canal:
    '<path d="m5 32 20-12-7-12 12-5 10 19-19 13 7 9-11 3Z" fill="#62d3d9"/><path d="m12 31 18-10-5-11m-4 28 2 4" fill="none" stroke="#e8ffff" stroke-width="3"/><path d="M8 21 5 8m6 14 4-9" stroke="#679f4b" stroke-width="4"/><ellipse cx="37" cy="34" rx="8" ry="4" fill="#9cc454"/>',
  sunbud:
    '<path d="M24 23v21m-1-5Q9 40 6 29q14-2 17 10Zm2 3q12-1 16-12-12-1-16 12" fill="#78ac50" stroke="#4f873c" stroke-width="3"/><g fill="#ffc146">' +
    Array.from(
      { length: 9 },
      (_, i) => `<ellipse cx="24" cy="9" rx="5" ry="8" transform="rotate(${40 * i} 24 18)"/>`,
    ).join('') +
    '</g><circle cx="24" cy="18" r="9" fill="#a35929"/><circle cx="22" cy="16" r="5" fill="#be7935"/>',
  wood: '<path d="M22 24h6v21h-6Z" fill="#845234"/><circle cx="15" cy="25" r="12" fill="#44845b"/><circle cx="31" cy="23" r="13" fill="#449956"/><circle cx="22" cy="14" r="13" fill="#93bf52"/><path d="M11 23h1m12-10h1m7 12h1" stroke="#f07935" stroke-width="7"/>',
  morel:
    '<path d="M17 20q1 9-2 19 8 6 18 1-3-11-3-20Z" fill="#ffe7be" stroke="#cd9f6b"/><path d="M3 24C4-1 41-4 45 24Q23 34 3 24Z" fill="#e76242"/><path d="M13 19h1m10-9h1m9 9h1" stroke="#fff2d0" stroke-width="6"/>',
  hive: '<path d="M13 34v9m22-9v9" stroke="#775337" stroke-width="5"/><rect x="9" y="13" width="30" height="25" rx="4" fill="#ffbd40"/><path d="M9 22h30M9 29h30" stroke="#e69532" stroke-width="3"/><path d="m3 16 21-14 21 14Z" fill="#b95228"/><path d="M19 33h10" stroke="#714833" stroke-width="3"/>',
  mill: '<path d="m18 12-5 32h22l-5-32Z" fill="#f9db9b" stroke="#b68246"/><path d="M23 45v-7" stroke="#36716a" stroke-width="6"/><path d="M12 14 24 2l12 12Z" fill="#c45e2c"/><path d="m10 5 28 29M10 34 38 5" stroke="#895636" stroke-width="5"/><circle cx="24" cy="19" r="5" fill="#f8c350"/>',
  lens: '<path d="M25 28v15m-10 0h20" stroke="#a46d32" stroke-width="6"/><circle cx="24" cy="19" r="15" stroke="#e0a338" stroke-width="4" fill="#61c3ca"/><path d="m16 20 7-8m0 13 8-9" stroke="#edffed" stroke-width="4"/>',
  lodge:
    '<rect x="8" y="19" width="32" height="23" rx="3" fill="#f5d293"/><path d="M34 15V7" stroke="#835037" stroke-width="6"/><path d="M2 23 24 4l22 19Z" fill="#e1673a"/><path d="M19 42V31" stroke="#36756c" stroke-width="8"/><path d="M31 30h1" stroke="#985334" stroke-width="6"/>',
}
export function miniature(k: Build) {
  return `<svg class="art" aria-hidden="true" viewBox="0 0 48 48" stroke-linecap="round" stroke-linejoin="round">${art[k]}</svg>`
}
export const crest =
  '<svg aria-hidden="true" class="crest" viewBox="0 0 64 64"><path fill="#e2a536" d="M31 0h2v7h-2zm17 7 2 2-5 5-2-2zm-32 0-2 2 5 5 2-2z"/><circle cx="32" cy="22" r="12" fill="#efaa32"/><path d="M30 57C29 36 21 27 1 26c2 17 11 27 29 31m4 0C33 35 48 29 63 26c-1 18-12 28-29 31" fill="currentColor"/><path d="M11 34l16 17m26-17L37 51" fill="none" stroke="#e2cc7a" stroke-width="2"/></svg>'
