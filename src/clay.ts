import * as T from 'three'
import { movingGlaze } from './water.ts'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export type Vec = [number, number, number]
export type Tint = number | T.Color
const shapes = new Map<string, T.BufferGeometry>()
const cache = (key: string, make: () => T.BufferGeometry) => {
  if (!shapes.has(key)) shapes.set(key, make())
  return shapes.get(key)!
}
const quat = new T.Quaternion(),
  rotation = new T.Euler(),
  mat = new T.Matrix4(),
  normalMat = new T.Matrix3()
const axis = new T.Vector3(0, 1, 0),
  vertex = new T.Vector3(),
  nn = new T.Vector3(),
  tmp = new T.Vector3()
export const mix = (a: Tint, b: Tint, k: number) => new T.Color(a).lerp(new T.Color(b), k)
export const light = (tone: Tint, power: number) => new T.Color(tone).multiplyScalar(power)
type Rot = Vec | T.Quaternion

// Bake each small model into one mesh, keeping curved normals on ceramics and
// hard edges on joinery. Values in the colour buffer are already linear RGB.
export class Clay {
  vertices: number[] = []
  colors: number[] = []
  normals: number[] = []
  indices: number[] = []
  add(g: T.BufferGeometry, c: Tint, at: Vec, scale: Vec, rot: Rot = [0, 0, 0], shade = 0.095) {
    const color = new T.Color(c)
    const q = Array.isArray(rot) ? quat.setFromEuler(rotation.set(...rot, 'YXZ')) : rot
    mat.compose(vertex.set(...at), q, tmp.set(...scale))
    normalMat.getNormalMatrix(mat)
    const p = g.attributes.position,
      n = g.attributes.normal
    const start = this.vertices.length / 3
    for (let i = 0; i < p.count; i++) {
      vertex.fromBufferAttribute(p, i).applyMatrix4(mat)
      nn.fromBufferAttribute(n, i).applyNormalMatrix(normalMat)
      const k = 1 + shade * (Math.max(-1, Math.min(1, p.getY(i))) - 0.34)
      this.vertices.push(vertex.x, vertex.y, vertex.z)
      this.normals.push(nn.x, nn.y, nn.z)
      this.colors.push(color.r * k, color.g * k, color.b * k)
    }
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) this.indices.push(start + g.index.getX(i))
    } else for (let i = 0; i < p.count; i++) this.indices.push(start + i)
  }
  brick(tone: Tint, pos: Vec, size: Vec, orient: Rot = [0, 0, 0], soft = false) {
    const shape = soft
      ? cache('loaf', () => new RoundedBoxGeometry(1, 1, 1, 1, 0.108))
      : cache('cube', () => new T.BoxGeometry())
    this.add(shape, tone, pos, size, orient)
  }
  pearl(tone: Tint, pos: Vec, size: Vec, orient: Rot = [0, 0, 0], n = 9) {
    const sphere = cache('orb' + n, () => new T.SphereGeometry(1, n, Math.max(5, Math.round(n * 0.68))))
    this.add(sphere, tone, pos, size, orient, 0.147)
  }
  pebble(tone: Tint, pos: Vec, size: Vec, orient: Rot = [0, 0, 0]) {
    this.add(
      cache('gem', () => new T.DodecahedronGeometry()),
      tone,
      pos,
      size,
      orient,
      0.14,
    )
  }
  taper(
    tone: Tint,
    pos: Vec,
    top: number,
    base: number,
    h: number,
    n = 10,
    rot: Rot = [0, 0, 0],
    facets = false,
  ) {
    const k = top / base
    const key = 'frustum' + n + '_' + k.toFixed(3) + '_' + facets
    const geo = cache(key, () => {
      const m = new T.CylinderGeometry(k, 1, 1, n)
      if (!facets) return m
      const a = m.toNonIndexed()
      m.dispose()
      a.computeVertexNormals()
      return a
    })
    this.add(geo, tone, pos, [base, h, base], rot, 0.14)
  }
  stick(tone: Tint, a: Vec, b: Vec, r: number, tip = r, n = 7) {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    this.taper(
      tone,
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      tip,
      r,
      d.length(),
      n,
      new T.Quaternion().setFromUnitVectors(axis, d.normalize()),
    )
  }
  ring(tone: Tint, pos: Vec, r: number, wire: number, rot: Rot = [Math.PI / 2, 0, 0], n = 24, arc = 1) {
    const k = wire / r
    const g = cache(
      'rim' + [n, k.toFixed(3), arc].join('_'),
      () => new T.TorusGeometry(1, k, 6, n, arc * Math.PI * 2),
    )
    this.add(g, tone, pos, [r, r, r], rot)
  }
  tri(tone: Tint, a: Vec, b: Vec, c: Vec) {
    const normal = new T.Vector3()
      .crossVectors(
        new T.Vector3().fromArray(b).sub(vertex.fromArray(a)),
        new T.Vector3().fromArray(c).sub(vertex),
      )
      .normalize()
    const color = new T.Color(tone),
      start = this.vertices.length / 3
    this.vertices.push(...a, ...b, ...c)
    this.indices.push(start, start + 1, start + 2)
    for (let j = 0; j < 3; j++) {
      this.colors.push(color.r, color.g, color.b)
      this.normals.push(...normal.toArray())
    }
  }
  mesh(material: T.Material = clayMat, cast = true) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.vertices, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.indices)
    g.computeBoundingSphere()
    const mesh = new T.Mesh(g, material)
    mesh.castShadow = cast
    mesh.receiveShadow = true
    return mesh
  }
}
export const clayMat = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.91,
  metalness: 0,
  side: T.DoubleSide,
})
export const glowMat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
export const glazeMat = new T.MeshPhongMaterial({
  vertexColors: true,
  shininess: 77,
  specular: 0x33555d,
  side: T.DoubleSide,
})
movingGlaze(glazeMat)
export function release(root: T.Object3D) {
  const geometries = new Set<T.BufferGeometry>(),
    materials = new Set<T.Material>()
  root.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line) {
      geometries.add(o.geometry)
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m)
    }
    if (o instanceof T.DirectionalLight) o.shadow.dispose()
  })
  for (const g of geometries) g.dispose()
  for (const m of materials)
    if (m !== clayMat && m !== glowMat && m !== glazeMat) {
      for (const v of Object.values(m)) if (v instanceof T.Texture) v.dispose()
      m.dispose()
    }
  root.clear()
}
