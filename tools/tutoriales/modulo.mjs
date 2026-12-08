/**
 * Graba el clip de un módulo de la web (`web/public/media/modulos/<id>.mp4` y .jpg): solo el panel de la demo, que baja
 * despacio y vuelve arriba con un fundido para que el bucle no dé un salto.
 *
 *   node tools/tutoriales/modulo.mjs plugins Plugins
 *
 * Necesita la web en marcha (DEMO_URL, por defecto http://localhost:3123/demo), Playwright y FFmpeg.
 * NAVEGADOR=chrome usa el Chrome instalado.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT ?? 'playwright')

const [id, boton] = process.argv.slice(2)
if (!id || !boton) throw new Error('Uso: node tools/tutoriales/modulo.mjs <id> <nombre del botón de la barra>')

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const SALIDA = path.join(RAIZ, 'web/public/media/modulos')
const DEMO = process.env.DEMO_URL ?? 'http://localhost:3123/demo'
const FPS = 30
const CUADROS = 132
const FUNDIDO = 15

const navegador = await chromium.launch(process.env.NAVEGADOR ? { channel: process.env.NAVEGADOR } : {})
const p = await navegador.newPage({ viewport: { width: 1440, height: 911 }, deviceScaleFactor: 2 })
await p.goto(DEMO, { waitUntil: 'networkidle' })
await p.getByRole('button', { name: 'Medios' }).waitFor({ timeout: 60000 })
await p.waitForTimeout(11000)
await p.getByRole('button', { name: boton, exact: true }).first().click()
await p.waitForTimeout(3000)
await p.mouse.move(1000, 640)

// El panel de la biblioteca (aside.library) y, dentro, la parte que se desplaza.
const panel = await p.evaluate(() => {
  const n = document.querySelector('aside.library')
  if (!n) return null
  const r = n.getBoundingClientRect()
  const desliza = [n, ...n.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 40 && /(auto|scroll)/.test(getComputedStyle(e).overflowY))
  desliza?.setAttribute('data-desliza', '')
  return { x: r.x, y: r.y, width: r.width, height: r.height, recorrido: desliza ? desliza.scrollHeight - desliza.clientHeight : 0 }
})
if (!panel) throw new Error('no se encuentra el panel')
console.log(JSON.stringify(panel))

const cuadros = mkdtempSync(path.join(tmpdir(), `modulo-${id}-`))
const suave = (t) => t * t * (3 - 2 * t)
const bajada = Math.min(panel.recorrido, 520)
const foto = async (i) => {
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  await p.screenshot({ path: path.join(cuadros, `${String(i).padStart(5, '0')}.png`), clip: panel })
}
const deslizar = (y) => p.evaluate((alto) => document.querySelector('[data-desliza]')?.scrollTo(0, alto), y)
for (let i = 0; i < CUADROS; i++) {
  await deslizar(bajada * suave(Math.min(Math.max((i - 20) / (CUADROS - 40), 0), 1)))
  await foto(i)
}
// El principio, para fundir el final con él.
await deslizar(0)
await p.waitForTimeout(600)
await foto(CUADROS)
await navegador.close()

const video = path.join(SALIDA, `${id}.mp4`)
const desde = (CUADROS - FUNDIDO) / FPS
execFileSync('ffmpeg', [
  '-v', 'error', '-y',
  '-framerate', String(FPS), '-start_number', '0', '-i', path.join(cuadros, '%05d.png'),
  '-loop', '1', '-framerate', String(FPS), '-i', path.join(cuadros, `${String(CUADROS).padStart(5, '0')}.png`),
  '-filter_complex',
  `[0:v]trim=end_frame=${CUADROS},scale=748:1146:force_original_aspect_ratio=increase,crop=748:1146,format=rgba[a];` +
    `[1:v]scale=748:1146:force_original_aspect_ratio=increase,crop=748:1146,format=rgba,fade=t=in:st=${desde}:d=${FUNDIDO / FPS}:alpha=1[b];` +
    `[a][b]overlay=enable='gte(t,${desde})':shortest=1,format=yuv420p`,
  '-frames:v', String(CUADROS), '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-movflags', '+faststart', '-an', video,
])
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-frames:v', '1', '-q:v', '4', path.join(SALIDA, `${id}.jpg`)])
rmSync(cuadros, { recursive: true, force: true })
console.log(`web/public/media/modulos/${id}.mp4`)
