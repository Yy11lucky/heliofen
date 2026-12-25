import test from 'node:test'
import assert from 'node:assert/strict'
import { OrthographicCamera, Vector3, Box3 } from 'three'
import { project } from '../src/garden.ts'
import { campaign, types } from '../src/atlas.ts'
import { colours } from '../src/flora.ts'
import { buildTile } from '../src/buildings.ts'
import { release } from '../src/clay.ts'
import { terrain, irrigation, postcard } from '../src/island.ts'
import { sky } from '../src/sky.ts'
import { Flourish } from '../src/flourish.ts'
import { cascade } from '../src/water.ts'

function inspect(root) {
  let vertices = 0
  root.traverse((o) => {
    if (!o.geometry) return
    const geom = o.geometry
    const n = geom.attributes.position.count
    vertices += n
    for (const [name, attr] of Object.entries(geom.attributes)) {
      assert.equal(attr.count, n, name)
      assert.ok(attr.array.every(Number.isFinite), name)
    }
    if (geom.index) assert.ok(geom.index.array.every((i) => i < n))
  })
  return vertices
}

test('cloud garden, fountain and banks share the board coordinates', () => {
  const s = postcard(),
    snapshot = JSON.stringify(s)
  const f = project(s)
  const ground = terrain(s, colours.meadow, campaign[0].radius, true)
  const flowing = irrigation(s, f, true)
  for (const node of [ground, flowing]) {
    assert.ok(inspect(node) > 1000)
    const box = new Box3().setFromObject(node)
    assert.ok(box.min.y < -1 && box.max.y > 0)
    release(node)
  }
  assert.equal(JSON.stringify(s), snapshot)
})

test('both tiers of the eight structures have finite solid or water geometry', () => {
  const s = postcard(),
    f = project(s),
    seen = new Set()
  for (const kind of [...types, 'spring', 'altar']) {
    for (const level of [1, 2]) {
      const t = { ...s.tiles['0,0'], kind, level, awake: level === 2 }
      const { root, anims } = buildTile(t, f.stats['0,0'], colours.meadow, 71, false, true)
      const n = inspect(root)
      if (kind !== 'canal') assert.ok(n > 0, kind)
      for (const a of anims) {
        seen.add(a.mode)
        assert.ok(root.getObjectById(a.obj.id))
      }
      release(root)
    }
  }
  assert.deepEqual([...seen].sort(), ['bee', 'eddy', 'flutter', 'halo', 'sails', 'smoke'])
})

test('the waterfall starts nearly horizontal and accelerates downward', () => {
  const fall = cascade(2, 3)
  inspect(fall)
  const g = fall.children[0].geometry
  const { position, uv } = g.attributes
  const heights = []
  for (let i = 0; i < position.count; i++) if (uv.getX(i) === 0) heights.push(position.getY(i))
  assert.ok(heights.length > 10)
  const steps = heights.slice(1).map((v, i) => heights[i] - v)
  assert.ok(steps.every((v, i) => v > 0 && (!i || v > steps[i - 1])))
  release(fall)
})

test('each weather variant can move from rain to sunshine without accumulating meshes', () => {
  const eye = new OrthographicCamera(-8, 8, 5, -5, 0.1, 80)
  eye.position.set(9, 8, 3)
  const center = new Vector3()
  eye.lookAt(center)
  for (const [name, p] of Object.entries(colours)) {
    const scene = sky(p, false, name),
      n = scene.layer.children.length
    const rain = scene.layer.children.find((o) => o.isLineSegments)
    for (const weather of ['rain', 'wind', 'mist', 'warm', 'clear']) {
      scene.update(37, eye, center, 16, 10, weather)
      assert.equal(scene.layer.children.length, n)
      assert.equal(rain.visible, weather === 'rain')
    }
    assert.ok(inspect(scene.layer) > 0)
    release(scene.layer)
  }
})

test('action feedback reuses a bounded pool and clears on request or expiry', () => {
  const s = postcard(),
    fx = new Flourish()
  const root = fx.root,
    g = root.geometry
  assert.equal(root.visible, false)
  const buffer = g.attributes.position.array
  for (let j = 0; j < 90; j++) {
    fx.show({ type: 'make', at: '-1,2', build: 'canal', dir: 0 }, s, s)
    assert.ok(root.visible)
    assert.ok(g.drawRange.count <= g.attributes.position.count)
    assert.strictEqual(g.attributes.position.array, buffer)
    assert.equal(g.attributes.times.getZ(0), 0)
  }
  fx.clear()
  assert.equal(g.drawRange.count, 0)
  fx.show({ type: 'harvest' }, s, s)
  assert.ok(root.visible)
  fx.tick(0.2, 32)
  assert.ok(root.visible)
  fx.tick(2, 32)
  assert.equal(root.visible, false)
  assert.equal(g.drawRange.count, 0)
  assert.ok(inspect(root) > 0)
})
