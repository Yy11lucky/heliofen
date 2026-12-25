import * as T from 'three'
import { Flourish } from './flourish.ts'
import { currents } from './water.ts'
import { placePin } from './labels.ts'
import type { Box, Point } from './labels.ts'
import { Clay, release, glowMat } from './clay.ts'
import { colours } from './flora.ts'
import { buildTile } from './buildings.ts'
import type { Anim } from './buildings.ts'
import { terrain, postcard, groundPoint, irrigation } from './island.ts'
import { sky } from './sky.ts'
import { project } from './garden.ts'
import type { Projection, State } from './garden.ts'
import { dirs, mod, chartById, hex, worldXZ, clamp } from './atlas.ts'

export type Lens = 'land' | 'water' | 'shadow'
type Patch = { root: T.Group; anims: Anim[]; key: string }
type Viewport = { x: number; y: number; w: number; h: number }
const tau = Math.PI * 2
const shadowTint = 0x334d80
function halo(col: number, wide = 0.054) {
  const s = new Clay()
  s.ring(col, [0, 0.122, 0], 0.937, wide, [Math.PI / 2, 0, 0], 6)
  const o = s.mesh(glowMat, false)
  o.rotation.y = Math.PI / 6
  return o
}
function skyhare() {
  const bunny = new Clay()
  const cream = 0xfff2d8,
    ginger = 0xd57537
  bunny.pearl(cream, [0, 0.178, 0], [0.178, 0.172, 0.224])
  bunny.pearl(cream, [0, 0.329, 0.137], [0.188, 0.171, 0.163])
  for (const sign of [-1, 1]) {
    bunny.pearl(cream, [sign * 0.077, 0.521, 0.096], [0.067, 0.179, 0.054], [-0.17, 0, sign * -0.171])
    bunny.pearl(0xf29686, [sign * 0.078, 0.532, 0.144], [0.036, 0.111, 0.024], [-0.17, 0, sign * -0.171])
    bunny.pearl(0x3c2b2a, [sign * 0.092, 0.354, 0.275], [0.021, 0.026, 0.019])
    bunny.pearl(0xffffff, [sign * 0.088, 0.365, 0.291], [0.008, 0.008, 0.008])
    bunny.pearl(0xf9ada4, [sign * 0.117, 0.321, 0.254], [0.029, 0.016, 0.017], [0, sign * 0.46, 0])
    bunny.pearl(0xfffbec, [sign * 0.034, 0.306, 0.296], [0.043, 0.035, 0.023])
    bunny.pearl(cream, [sign * 0.137, 0.191, 0.198], [0.051, 0.085, 0.064], [0.48, 0, sign * 0.19])
    bunny.pearl(cream, [sign * 0.106, 0.079, 0.101], [0.072, 0.076, 0.1])
  }
  bunny.ring(ginger, [0, 0.234, 0.078], 0.159, 0.035)
  bunny.pearl(0xedab19, [0, 0.204, 0.244], [0.034, 0.036, 0.032])
  bunny.pearl(0x523626, [0, 0.203, 0.271], [0.009, 0.014, 0.007])
  bunny.pearl(ginger, [0, 0.305, 0.32], [0.024, 0.018, 0.016])
  bunny.pearl(cream, [0, 0.218, -0.216], [0.081, 0.086, 0.097])
  return bunny.mesh()
}
export class Stage {
  canvas: HTMLCanvasElement
  scene = new T.Scene()
  renderer: T.WebGLRenderer
  camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 150)
  island = new T.Group()
  env!: ReturnType<typeof sky>
  keyLight!: T.DirectionalLight
  cells = new Map<string, Patch>()
  flow?: T.Group
  overlay?: T.Group
  active = halo(0xfff890, 0.064)
  hover = halo(0xf1fce9, 0.035)
  critter = skyhare()
  effects = new Flourish()
  all!: State
  flux!: Projection
  selected = ''
  focus = ''
  closeup = ''
  lensZoom = 1
  tilt = 0.49
  mask: Lens = 'land'
  path: string[] = []
  boardID = ''
  hero = false
  angle = 0.413
  target = 0.413
  zoom = 1
  time = 0
  intro = 0
  reduced = false
  precision = 1.43
  dragging = false
  layout?: Viewport
  ray = new T.Raycaster()
  ground = new T.Plane(new T.Vector3(0, 1, 0), -0.04)
  pointer = new T.Vector2()
  center = new T.Vector3()
  projected = new T.Vector3()
  viewW = 10
  viewH = 10
  markers: Array<[string, T.Vector3]> = []
  pinCenters: Point[] = []
  blocked: Box[] = []
  labelAngle = NaN
  waterCache = ''
  viewX = 0
  viewY = 0
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    })
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = T.PCFSoftShadowMap
    this.renderer.shadowMap.autoUpdate = false
    this.camera.rotation.order = 'YXZ'
    this.resize()
  }
  resize() {
    this.renderer.setPixelRatio(
      Math.min(this.precision, devicePixelRatio, Math.sqrt(2764800 / (innerWidth * innerHeight))),
    )
    this.renderer.setSize(innerWidth, innerHeight, false)
    this.adjust()
  }
  adjust() {
    if (!this.all) return
    const w = innerWidth,
      h = innerHeight,
      ratio = w / h,
      mobile = (w < 780 || ratio < 1.08) && !(h < 541 && ratio > 1.09)
    const radius = chartById(this.all.id).radius
    const span = (radius + 0.578) * 3.482
    const area = this.hero
      ? mobile
        ? { x: w * 0.028, y: h * 0.239, w: w * 0.944, h: h * 0.484 }
        : { x: w * 0.346, y: h * 0.046, w: w * 0.631, h: h * 0.911 }
      : this.layout || { x: w * 0.14, y: h * 0.11, w: w * 0.72, h: h * 0.73 }
    const boardH = this.hero ? 8.943 : span * 0.755 + 2.013
    this.viewH =
      Math.max((span * h) / Math.max(area.w, 80), (boardH * h) / Math.max(90, area.h)) /
      (this.hero ? 1 : this.zoom)
    if (this.closeup && !this.hero) this.viewH = Math.max(3.86, 3.92 / ratio) / this.lensZoom
    this.labelAngle = NaN
    this.viewW = this.viewH * ratio
    this.viewX = (0.5 - (area.x + area.w / 2) / w) * this.viewW
    this.viewY = ((area.y + area.h / 2) / h - 0.5) * this.viewH
    const c = this.camera
    c.left = -this.viewW / 2
    c.right = this.viewW / 2
    c.top = this.viewH / 2
    c.bottom = -this.viewH / 2
    c.updateProjectionMatrix()
    this.placeCamera()
  }
  placeCamera() {
    if (!this.all) return
    const a = this.angle + (this.hero && !this.reduced ? Math.sin(this.time * 0.12) * 0.069 : 0)
    const subject = this.closeup && this.all.tiles[this.closeup]
    const elevation = this.hero ? 0.561 : subject ? this.tilt : 0.822
    const camera = this.camera,
      shoulder = new T.Vector3(
        Math.sin(a) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(a) * Math.cos(elevation),
      )
    const side = new T.Vector3(Math.cos(a), 0, -Math.sin(a))
    const up = new T.Vector3().crossVectors(shoulder, side)
    const [x, z] = subject ? worldXZ(subject.q, subject.r) : [0, 0]
    const centerY = subject
      ? ((
          {
            mill: 1.06,
            wood: 0.75,
            lodge: 0.76,
            rock: 0.81,
            canal: 0.18,
            field: 0.18,
            altar: 0.87,
          } as Partial<Record<typeof subject.kind, number>>
        )[subject.kind] ?? 0.51)
      : this.hero
        ? -0.477
        : 0.128
    this.center.set(x, centerY, z).addScaledVector(side, this.viewX).addScaledVector(up, this.viewY)
    camera.position.copy(this.center).addScaledVector(shoulder, 39)
    camera.lookAt(this.center)
    camera.updateMatrixWorld()
  }
  create(s: State, hero = false) {
    this.effects.clear()
    const keep = [this.active, this.hover, this.critter, this.effects.root]
    for (const o of keep) o.removeFromParent()
    release(this.scene)
    this.cells.clear()
    this.flow = undefined
    this.overlay = undefined
    this.waterCache = ''
    this.hero = hero
    this.all = s
    this.boardID = hero ? 'home' : s.id
    this.island = new T.Group()
    const c = chartById(s.id),
      p = colours[c.theme]
    this.env = sky(p, hero, c.theme)
    this.scene.add(this.env.layer, this.island)
    this.island.add(terrain(s, p, c.radius, hero), ...keep)
    this.active.visible = false
    this.hover.visible = false
    this.keyLight = new T.DirectionalLight(c.theme === 'dusk' ? 0xffddbb : 0xffedc3, 2.24)
    this.keyLight.castShadow = true
    this.keyLight.shadow.mapSize.set(1536, 1536)
    const dist = c.radius * 2.6 + 1.4
    Object.assign(this.keyLight.shadow.camera, {
      left: -dist,
      right: dist,
      bottom: -dist,
      top: dist,
      near: 0.5,
      far: 70,
    })
    this.keyLight.shadow.camera.updateProjectionMatrix()
    this.keyLight.shadow.normalBias = 0.029
    this.keyLight.shadow.bias = -0.00031
    this.keyLight.shadow.radius = 3
    const skyLight = new T.HemisphereLight(
      c.theme === 'dusk' ? 0xffefff : 0xfff9ee,
      c.theme === 'dusk' ? 0xd49bdf : 0xb3c5f2,
      1.825,
    )
    const fill = new T.DirectionalLight(0xc6ebff, 1.024)
    fill.position.set(-4, 8, -7)
    this.scene.add(skyLight, this.keyLight, fill)
    this.markers = Object.entries(s.tiles)
      .filter(([, t]) => t.kind === 'altar')
      .map(([id, t]) => [id, new T.Vector3(...groundPoint(t, 1.64))])
    this.angle = this.target = hero ? 0.395 : 0.28
    this.zoom = 1
    this.closeup = ''
    this.lensZoom = 1
    this.tilt = 0.49
    this.mask = 'land'
    this.path = []
    this.focus = ''
    this.selected = ''
    this.intro = this.time
    this.adjust()
  }
  home() {
    const s = postcard()
    this.create(s, true)
    this.sync(s, project(s))
  }
  sync(s: State, f: Projection) {
    this.all = s
    this.flux = f
    const c = chartById(s.id),
      p = colours[c.theme]
    for (const [id, t] of Object.entries(s.tiles)) {
      const key = [
        t.kind,
        t.dir,
        t.level,
        Number(t.awake),
        Number(t.kind === 'canal' && f.stats[id].linked),
      ].join('.')
      const old = this.cells.get(id)
      if (old?.key === key) continue
      if (old) {
        this.island.remove(old.root)
        release(old.root)
      }
      const patch = { ...buildTile(t, f.stats[id], p, c.seed, c.theme === 'snow', this.hero), key }
      const [x, z] = worldXZ(t.q, t.r)
      patch.root.position.set(x, 0.01, z)
      this.island.add(patch.root)
      this.cells.set(id, patch)
    }
    const keyFlow =
      Object.keys(s.tiles)
        .map((k) => this.cells.get(k)!.key)
        .join(',') +
      '-' +
      f.beams.map((pair) => pair.join(':')).join(',')
    if (this.waterCache !== keyFlow) {
      if (this.flow) {
        this.island.remove(this.flow)
        release(this.flow)
      }
      this.flow = irrigation(s, f, this.hero)
      this.island.add(this.flow)
      this.waterCache = keyFlow
    }
    const [dq, dr] = dirs[f.sun],
      [dx, dz] = worldXZ(dq, dr)
    if (this.hero) this.keyLight.position.set(6.7, 12, 5.8)
    else this.keyLight.position.set(-dx * 7, f.sky === 'mist' ? 7 : 10, -dz * 7)
    this.keyLight.intensity = this.hero
      ? 2.24
      : { rain: 1.31, mist: 1.71, warm: 2.375, clear: 2.18, wind: 2.14 }[f.sky]
    this.keyLight.color.set(
      this.hero
        ? 0xffefd2
        : f.sky === 'warm'
          ? 0xffce95
          : f.sky === 'rain'
            ? 0xceeaff
            : c.theme === 'dusk'
              ? 0xffddbb
              : 0xffedc3,
    )
    this.renderer.shadowMap.needsUpdate = true
    this.tint()
  }
  tint() {
    if (this.overlay) {
      this.island.remove(this.overlay)
      release(this.overlay)
      this.overlay = undefined
    }
    if (this.hero) return
    const g = new T.Group()
    const cover = new Clay(),
      line = new Clay()
    for (const [id, t] of Object.entries(this.all.tiles)) {
      const f = this.flux.stats[id],
        at = groundPoint(t, 0.037)
      if (this.mask !== 'land') {
        const tone =
          this.mask === 'water'
            ? f.linked
              ? 0x1acee3
              : f.wet
                ? 0x8cdaff
                : 0xd78b42
            : f.ray
              ? 0x65fbfc
              : f.lit
                ? 0xffcf35
                : shadowTint
        cover.taper(tone, at, 0.936, 0.936, 0.012, 6)
      }
      if (this.path.includes(id))
        line.ring(0x70faff, groundPoint(t, 0.087), 0.819, 0.046, [Math.PI / 2, Math.PI / 6, 0], 6)
      if (t.kind === 'altar' && !t.awake)
        line.ring(
          f.ready ? 0xc6ff95 : t.need === 'day' ? 0xffd566 : t.need === 'shade' ? 0xe2bcff : 0x55fbff,
          groundPoint(t, 0.124),
          0.742,
          0.041,
          [Math.PI / 2, 0, 0],
          18,
        )
    }
    if (cover.vertices.length)
      g.add(
        cover.mesh(
          new T.MeshBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0.53,
            depthWrite: false,
          }),
          false,
        ),
      )
    if (line.vertices.length) g.add(line.mesh(glowMat, false))
    this.overlay = g
    this.island.add(g)
  }
  highlight(id: string, hover = false) {
    const ring = hover ? this.hover : this.active
    if (hover) this.focus = id
    else this.selected = id
    ring.visible = !!this.all.tiles[id] && !this.hero && (!hover || id !== this.selected)
    if (ring.visible) ring.position.set(...groundPoint(this.all.tiles[id], hover ? 0.042 : 0.068))
  }
  pick(x: number, y: number) {
    this.pointer.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2)
    this.ray.setFromCamera(this.pointer, this.camera)
    const v = new T.Vector3()
    if (!this.ray.ray.intersectPlane(this.ground, v)) return ''
    const z = v.z / 1.5,
      xq = v.x / Math.sqrt(3) - z * 0.5
    let q = Math.round(xq),
      r = Math.round(z),
      s = Math.round(-xq - z)
    const a = Math.abs(q - xq),
      b = Math.abs(r - z),
      c = Math.abs(s + xq + z)
    if (a > b && a > c) q = -r - s
    else if (b > c) r = -q - s
    const key = hex(q, r)
    return this.all.tiles[key] ? key : ''
  }
  // Only photo mode raycasts against the actual animated meshes. During
  // play, selecting the footprint through an overhanging roof stays possible.
  subject(x: number, y: number) {
    this.pointer.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2)
    this.ray.setFromCamera(this.pointer, this.camera)
    let nearest = Infinity,
      id = ''
    const hits: T.Intersection[] = []
    for (const [key, cell] of this.cells) {
      hits.length = 0
      this.ray.intersectObject(cell.root, true, hits)
      if (hits.length && hits[0].distance < nearest) {
        nearest = hits[0].distance
        id = key
      }
    }
    return id || this.pick(x, y)
  }
  rotate(dir: number) {
    this.target += (dir * Math.PI) / 3
  }
  closer(factor: number) {
    if (this.closeup) this.lensZoom = clamp(this.lensZoom * factor, 0.52, 1.76)
    else this.zoom = clamp(this.zoom * factor, 0.72, 1.64)
    this.adjust()
  }
  tick(dt: number) {
    this.time += dt * (this.reduced ? 0.17 : 1)
    const t = this.time
    currents.clock.value = t
    currents.rain.value = !this.hero && this.flux.sky === 'rain' ? 1 : 0
    this.angle += (this.target - this.angle) * (this.reduced ? 1 : 1 - Math.exp(-dt * 11.3))
    this.placeCamera()
    this.env.update(
      t,
      this.camera,
      this.center,
      this.viewW,
      this.viewH,
      this.hero ? 'clear' : this.flux.sky,
    )
    this.island.position.y = this.hero ? 0.058 * Math.cos(t * 0.763) : 0
    for (const patch of this.cells.values()) for (const anim of patch.anims) this.animate(anim, t)
    this.active.position.y = 0.09 + 0.025 * Math.sin(t * 3.5)
    const hop = Math.max(0, Math.sin(t * 3.32)) ** 3
    this.critter.position.set(this.hero ? 0.354 : 0.846, 0.087 + hop * 0.116, this.hero ? 2.276 : 0.581)
    this.critter.rotation.y = 0.446 + Math.sin(t * 0.813) * 0.747
    this.critter.scale.setScalar(this.hero ? 1.18 : 0.765)
    if (this.reduced) this.effects.clear()
    else this.effects.tick(dt, (innerHeight * this.renderer.getPixelRatio()) / this.viewH)
    this.renderer.render(this.scene, this.camera)
    if (!this.layout || this.hero || this.labelAngle === this.angle) return
    this.labelAngle = this.angle
    this.pinCenters.length = 0
    const screen = (x: number, y: number, z: number): Point => {
      const v = this.projected.set(x, y, z).project(this.camera)
      return [Math.round(innerWidth * (v.x + 1) * 0.5), Math.round(innerHeight * (1 - v.y) * 0.5)]
    }
    const centers = Object.values(this.all.tiles).map((t) => screen(...groundPoint(t, 0.04)))
    const radius = innerWidth <= 780 || innerWidth / innerHeight <= 1.08 ? 14 : 17
    const zone = this.layout
    for (const [id, p] of this.markers) {
      const el = document.getElementById('pin' + id)
      if (!el) continue
      const base = screen(p.x, 0.04, p.z),
        top = screen(p.x, p.y, p.z)
      top[1] -= radius * 0.88
      const [x, y] = placePin(
        base,
        top,
        zone,
        this.blocked,
        centers,
        this.pinCenters,
        radius,
        innerHeight / this.viewH,
      )
      this.pinCenters.push([x, y])
      const angle = Math.atan2(base[1] - y, base[0] - x) - Math.PI / 2
      el.style.setProperty('--bearing', angle + 'rad')
      el.style.setProperty('--tail', x === base[0] && y === base[1] ? '0' : '1')
      el.style.transform =
        'translate(-50%,-50%) translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)'
    }
  }
  animate({ obj: o, phase, mode, y }: Anim, t: number) {
    const a = t + phase
    if (mode === 'sails') o.rotation.z = phase - t * (this.flux.sky === 'wind' ? 1.24 : 0.646)
    else if (mode === 'flutter') {
      o.visible = this.hero || this.flux.sky !== 'rain'
      o.position.set(
        0.781 * Math.cos(0.91 * a),
        0.964 + 0.18 * Math.sin(a * 2.4),
        0.67 * Math.sin(a * 0.91),
      )
      o.rotation.set(0.21 * Math.sin(1.41 * a), -a * 0.91 + Math.PI, 0.184 * Math.cos(0.79 * a))
      const angle = 0.53 + 0.64 * Math.sin(t * 17.1 + phase)
      o.children[0].rotation.z = -angle
      o.children[1].rotation.z = angle
    } else if (mode === 'eddy') {
      o.rotation.y = a * 1.25
      o.rotation.x = 0.286 * Math.sin(a)
      o.children[0].rotation.z = -a * 0.46
      o.children[1].position.y = 0.32 + 0.266 * Math.sin(a * 1.64)
    } else if (mode === 'bee') {
      o.position.set(
        Math.sin(a * 1.852) * 0.597,
        y + Math.sin(a * 3.79) * 0.174,
        Math.cos(a * 1.852) * 0.48,
      )
      o.rotation.y = a * 1.852
    } else if (mode === 'halo') o.position.y = y + 0.061 * Math.sin(2.9 * a)
    else if (mode === 'smoke') {
      const u = mod(a, tau) / tau
      o.position.set(-0.39 - u * u * 0.576, y + u * 1.146, -0.251 + 0.071 * Math.sin(a))
      o.scale.setScalar(0.36 + Math.sin(u * Math.PI) * 1.72)
      if (o instanceof T.Mesh) o.material.opacity = 0.69 * Math.pow(1 - u, 0.56) * Math.min(1, u * 16)
    }
  }
}
