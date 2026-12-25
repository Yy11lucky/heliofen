import * as T from 'three'
import { worldXZ } from './atlas.ts'
import { project } from './garden.ts'
import type { Action, State, Tile } from './garden.ts'

type Style = 'water' | 'soil' | 'sun' | 'beacon'
const colors: Record<Style, number[]> = {
  water: [0x43e7ff, 0xcffffc, 0x32dabe],
  soil: [0x8edb53, 0xf9ff95, 0xfca564],
  sun: [0xffc041, 0xffef9e, 0xffffe6],
  beacon: [0xffb844, 0xfffc99, 0xccfff2],
}
const budget = 208
const sparkle = new T.Color()

/** The pool only sees accepted moves. Previews and photo history never
 * create or advance game actions, and replacing a tile cannot leak meshes. */
export class Flourish {
  private count = 0
  private seeds = new Float32Array(budget * 4)
  private geo = new T.BufferGeometry()
  private xyz = new Float32Array(budget * 3)
  private ink = new Float32Array(budget * 3)
  private life = new Float32Array(budget * 3)
  private mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { elapsed: { value: 0 }, unit: { value: 1 } },
    vertexShader: `
    attribute vec4 seed;
    attribute vec3 tint;
    attribute vec3 times;
    varying float alpha;
    varying vec3 color;
    varying float kind;
    uniform float elapsed,unit;
    void main(){
      float f=clamp((elapsed-times.x)/times.y,0.,1.);
      kind=times.z;
      float water=1.-step(.5,kind);
      float tower=step(2.5,kind);
      float phase=seed.x+f*(.34+3.7*tower);
      float r=seed.y*(1.-pow(1.-f,3.))+.07+tower*.16;
      vec3 p=position+vec3(r*cos(phase),0.,r*sin(phase));
      p.y+=seed.z*mix(f,4.*f*(1.-f),water);
      p.y+=.055*sin(phase+f*5.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=clamp(unit*seed.w*(.71+.36*sin(f*3.1416)),2.,29.);
      color=tint;
      alpha=smoothstep(.0,.083,f)*(1.-smoothstep(.45,1.,f));
    }`,
    fragmentShader: `varying vec3 color; varying float alpha,kind;
    void main(){
      vec2 p=2.*gl_PointCoord-1.;
      vec2 q=abs(p);
      float roundDot=1.-smoothstep(.48,.84,length(p));
      float star=1.-smoothstep(.86,1.07,sqrt(q.x)+sqrt(q.y));
      float body=mix(roundDot,star,step(1.5,kind));
      float aura=1.-smoothstep(.06,1.,length(q));
      gl_FragColor=vec4(mix(color,vec3(1.),aura*.36),alpha*(body+.17*aura));
      #include <colorspace_fragment>
    }`,
  })
  readonly root = new T.Points(this.geo, this.mat)
  constructor() {
    for (const [name, data, stride] of [
      ['position', this.xyz, 3],
      ['seed', this.seeds, 4],
      ['tint', this.ink, 3],
      ['times', this.life, 3],
    ] as const)
      this.geo.setAttribute(name, new T.BufferAttribute(data, stride).setUsage(T.DynamicDrawUsage))
    this.root.renderOrder = 8
    this.root.frustumCulled = false
    this.clear()
  }
  clear() {
    this.count = 0
    this.root.visible = false
    this.geo.setDrawRange(0, 0)
  }
  private emit(tile: Tile, style: Style, n: number, delay: number) {
    const [x, z] = worldXZ(tile.q, tile.r),
      wet = style === 'water',
      high = style === 'beacon'
    const index = { water: 0, soil: 1, sun: 2, beacon: 3 }[style]
    for (let j = 0; j < n && this.count < budget; j++) {
      const i = this.count++
      const id = ((j * 157 + 19) % 67) / 67
      this.xyz.set([x, high ? 1.11 : wet ? 0.13 : style === 'sun' ? 0.61 : 0.12, z], i * 3)
      this.seeds.set(
        [
          j * 2.399,
          0.26 + id * 0.48,
          (wet ? 0.18 : high ? 0.91 : 0.46) + id * (wet ? 0.27 : 0.83),
          (high ? 0.19 : wet ? 0.068 : 0.112) + 0.074 * id,
        ],
        i * 4,
      )
      this.life.set(
        [delay + 0.19 * id, wet ? 0.49 + id * 0.28 : high ? 1.46 : 0.75 + id * 0.294, index],
        i * 3,
      )
      sparkle.set(colors[style][j % 3]).toArray(this.ink, i * 3)
    }
  }
  show(action: Action, before: State, after: State) {
    this.clear()
    if ('at' in action) {
      const tile = after.tiles[action.at]
      this.emit(
        tile,
        tile.kind === 'canal'
          ? 'water'
          : action.type === 'grow' || action.type === 'turn'
            ? 'sun'
            : 'soil',
        action.type === 'turn' ? 9 : 23,
        0,
      )
    } else if (action.type === 'harvest') {
      const flux = project(before)
      for (const id of flux.awaken) this.emit(after.tiles[id], 'beacon', 29, 0.27)
      let j = 0
      for (const [id, data] of Object.entries(flux.stats)) {
        if (data.life > 0 || data.seed > 0 || data.light > 0)
          this.emit(before.tiles[id], 'sun', 7, (j++ % 5) * 0.065)
      }
    } else {
      for (const tile of Object.values(after.tiles))
        if (tile.kind === 'spring') this.emit(tile, 'beacon', 21, 0)
    }
    for (const attr of Object.values(this.geo.attributes)) attr.needsUpdate = true
    this.mat.uniforms.elapsed.value = 0
    this.geo.setDrawRange(0, this.count)
    this.root.visible = this.count > 0
  }
  tick(dt: number, unit: number) {
    if (!this.root.visible) return
    this.mat.uniforms.unit.value = unit
    this.mat.uniforms.elapsed.value += dt
    if (this.mat.uniforms.elapsed.value > 2) this.clear()
  }
}
