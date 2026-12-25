import test from 'node:test'
import assert from 'node:assert/strict'
import { still } from '../src/still.ts'

test('a still uses a bounded output size and restores the drawing buffer', () => {
  for (const [w, h, scale] of [
    [360, 800, 0.8],
    [1440, 900, 1],
    [2500, 1200, 0.76],
  ]) {
    let current = scale,
      saved = 0
    const renderer = {
      getPixelRatio: () => current,
      setPixelRatio: (r) => {
        current = r
      },
      domElement: {
        width: w * scale,
        height: h * scale,
        toBlob(done, type) {
          assert.equal(type, 'image/png')
          saved = current
          done({})
        },
      },
    }
    const calls = []
    still(
      renderer,
      () => calls.push(current),
      () => {},
    )
    assert.ok(saved > scale && saved <= 2)
    assert.ok(w * h * saved * saved <= 3350001)
    assert.equal(current, scale)
    assert.deepEqual(calls, [saved, scale])
  }
})
