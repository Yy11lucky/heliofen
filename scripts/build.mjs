// Build an entirely portable game. File URLs incur no fetches or module CORS checks.
import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { watch } from 'node:fs'
import { createServer } from 'node:http'
import { resolve } from 'node:path'

const read = (p) => readFile(p, 'utf8')
const dev = process.argv.includes('--watch')
const dependencies = ['fraunces', 'nunito', 'three']
async function compile() {
  const result = await build({
    entryPoints: ['src/main.ts', 'src/style.css'],
    bundle: true,
    target: 'es2022',
    format: 'iife',
    minify: !dev,
    outdir: 'dist',
    write: false,
    loader: { '.woff2': 'dataurl', '.mp3': 'dataurl', '.webp': 'dataurl', '.svg': 'dataurl' },
    define: { __DEV__: String(dev) },
    legalComments: 'inline',
  })
  const asset = (suffix) => result.outputFiles.find((x) => x.path.endsWith(suffix)).text
  const notices =
    (await read('LICENSE')) +
    '\n\n' +
    (await Promise.all(dependencies.map((id) => read('licenses/' + id + '.txt')))).join('\n\n')
  const mark = Buffer.from(await read('assets/mark.svg')).toString('base64')
  const doc = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<title>Heliofen · 苔光群岛</title><meta name="theme-color" content="#edf3dc">
<link rel="icon" href="data:image/svg+xml;base64,${mark}">
<style>${asset('style.css')}</style></head>
<body><canvas id="world"></canvas><div id="app"></div><div id="notice" role="status" aria-live="polite"></div>
<noscript>Enable JavaScript · 请启用 JavaScript</noscript>
<script>${asset('main.js').replace(/<\/script/gi, '<\\/script')}</script>
<!-- ${notices.replaceAll('--', '—')} --></body></html>`
  await mkdir('dist', { recursive: true })
  await writeFile('dist/index.html', doc)
  console.log('Heliofen · ' + Math.ceil(Buffer.byteLength(doc) / 1024) + ' KiB · dist/index.html')
}
await compile()
if (dev) {
  let queued
  for (const dir of ['src', 'assets'])
    watch(dir, { recursive: true }, () => {
      clearTimeout(queued)
      queued = setTimeout(() => compile().catch(console.error), 100)
    })
  const port = Number(process.env.PORT || 4184)
  createServer(async (req, res) => {
    if (!['/', '/index.html'].includes(req.url.split('?')[0])) return res.writeHead(404).end()
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.end(await read(resolve('dist/index.html')))
  }).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
}
