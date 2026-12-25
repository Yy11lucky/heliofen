import type { WebGLRenderer } from 'three'

/** Draw a clean frame at up to twice the CSS size without changing the
 * saved quality setting. Snapshot before the WebGL buffer is discarded. */
export function still(renderer: WebGLRenderer, render: () => void, save: (blob: Blob | null) => void) {
  const pixelRatio = renderer.getPixelRatio()
  const canvas = renderer.domElement
  const w = canvas.width / pixelRatio,
    h = canvas.height / pixelRatio
  const target = Math.max(pixelRatio, Math.min(2, Math.sqrt(3350000 / (w * h)), 3072 / Math.max(w, h)))
  const lift = target > pixelRatio + 0.015
  try {
    if (lift) renderer.setPixelRatio(target)
    render()
    canvas.toBlob(save, 'image/png')
  } finally {
    if (lift) {
      renderer.setPixelRatio(pixelRatio)
      render()
    }
  }
}
