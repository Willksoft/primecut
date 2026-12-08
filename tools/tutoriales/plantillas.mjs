/**
 * Graba un clip corto de cada plantilla de la demo (solo el visor) para el carrusel «Plantillas» de la web.
 *
 *   node tools/tutoriales/plantillas.mjs              todas las plantillas que aún no tienen clip
 *   SOLO="Atención,Muestrario" node …                 solo esas (por nombre) y sobrescribe
 *   FORZAR=1 node …                                   graba todas de nuevo
 *   PARTE=0/3 node …                                  solo la parte 0 de 3 (para grabar en paralelo)
 *   node … indice                                     junta las fichas en web/contenido/plantillas.json
 *
 * Cada clip se hace cuadro a cuadro (la flecha → avanza uno y se captura el visor), así sale fluido aunque la
 * plantilla pese. Deja web/public/media/plantillas/<slug>.mp4, .jpg y .json (su ficha).
 * NAVEGADOR=chrome usa el Chrome instalado si no está el Chromium de Playwright.
 * Necesita la web en marcha (DEMO_URL, por defecto http://localhost:3123/demo), Playwright y FFmpeg, y salida a
 * cdn.jsdelivr.net: de ahí bajan las plantillas sus tipografías.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT ?? 'playwright')

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const SALIDA = path.join(RAIZ, 'web/public/media/plantillas')
const LISTA = path.join(RAIZ, 'web/contenido/plantillas.json')
const DEMO = process.env.DEMO_URL ?? 'http://localhost:3123/demo'
const DENSIDAD = 2
/** Segundos que dura cada clip (a 30 cuadros por segundo). */
const CLIP = 5
const FPS = 30
/** Alto máximo del video que se guarda, en píxeles. */
const ALTO_FINAL = 600

const quitarAcentos = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const slugDe = (nombre) =>
  quitarAcentos(nombre)
    .toLowerCase()
    .replace(/\(en capas\)/g, '')
    .replace(/^plantilla:\s*/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48)

const aSegundos = (txt) => {
  const m = /(\d\d):(\d\d):(\d\d):(\d\d)/.exec(txt ?? '')
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 30 : null
}

if (process.argv[2] === 'indice') {
  const fichas = readdirSync(SALIDA)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(path.join(SALIDA, f), 'utf8')))
    .sort((a, b) => a.orden - b.orden)
  writeFileSync(LISTA, `${JSON.stringify(fichas, null, 2)}\n`)
  console.log(`${fichas.length} plantillas en web/contenido/plantillas.json`)
  process.exit(0)
}

const solo = process.env.SOLO ? process.env.SOLO.split(',').map((s) => s.trim()) : null
const forzar = Boolean(process.env.FORZAR) || Boolean(solo)
mkdirSync(SALIDA, { recursive: true })
const [parte, partes] = (process.env.PARTE ?? '0/1').split('/').map(Number)

async function abrirDemo(navegador) {
  const p = await navegador.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: DENSIDAD })
  p.on('pageerror', (e) => console.error(`error en la página: ${e.message}`))
  await p.goto(DEMO, { waitUntil: 'networkidle' })
  await p.getByRole('button', { name: 'Medios' }).waitFor({ timeout: 60000 })
  await p.waitForTimeout(11000)
  await p.getByRole('button', { name: 'Plantillas', exact: true }).click()
  await p.waitForTimeout(1500)
  return p
}

/** Nombre, formato, piezas y duración de cada tarjeta del panel; la lista se carga al bajar. */
async function leerTarjetas(p) {
  const todas = new Map()
  let sinNuevas = 0
  while (sinNuevas < 4) {
    const antes = todas.size
    const lista = await p.locator('.ready-card').evaluateAll((a) =>
      a.map((x) => ({
        etiqueta: x.getAttribute('aria-label'),
        nombre: x.querySelector('strong')?.textContent ?? '',
        detalle: x.querySelector('small')?.textContent ?? '',
        duracion: x.querySelector('b')?.textContent ?? '',
      })),
    )
    for (const x of lista) todas.set(x.etiqueta, x)
    await p.locator('.ready-card').last().scrollIntoViewIfNeeded()
    await p.mouse.move(200, 500)
    await p.mouse.wheel(0, 900)
    await p.waitForTimeout(350)
    sinNuevas = todas.size === antes ? sinNuevas + 1 : 0
  }
  await p.locator('.ready-card').first().scrollIntoViewIfNeeded()
  await p.mouse.wheel(0, -20000)
  return [...todas.values()]
}

async function grabar(p, tarjeta, orden) {
  const { etiqueta, nombre, detalle, duracion } = tarjeta
  const slug = slugDe(nombre)
  const [mm, ss] = duracion.split(':').map(Number)
  const duracionS = Number.isFinite(mm) && Number.isFinite(ss) ? mm * 60 + ss : 10
  const boton = p.getByRole('button', { name: etiqueta, exact: true }).first()
  await boton.scrollIntoViewIfNeeded()
  await boton.click()
  // La plantilla carga sus piezas y sus tipografías: se espera a que el reloj marque su duración y un poco más.
  await p.waitForFunction(() => [...document.querySelectorAll('*')].some((n) => n.children.length === 0 && /^00:00:00:00$/.test(n.textContent ?? '')), null, { timeout: 30000 }).catch(() => {})
  await p.waitForTimeout(4500)

  const caja = await p.evaluate(() => {
    const c = [...document.querySelectorAll('canvas')]
      .map((e) => e.getBoundingClientRect())
      .find((r) => r.x > 400 && r.y < 300 && r.height > 200 && r.width > 100)
    return c ? { x: c.x, y: c.y, w: c.width, h: c.height } : null
  })
  if (!caja) throw new Error('no se encuentra el visor')

  // Empieza un poco dentro: las plantillas arrancan con una entrada que aún no dice nada.
  const inicio = Math.min(Math.max(duracionS * 0.12, 1.2), 6)
  await p.keyboard.press('Home')
  for (let i = 0; i < Math.round(inicio * 3); i++) await p.keyboard.press('Shift+ArrowRight') // 10 cuadros cada vez
  await p.waitForTimeout(500)

  const cuadros = mkdtempSync(path.join(tmpdir(), `plantilla-${slug}-`))
  const clip = { x: caja.x, y: caja.y, width: caja.w, height: caja.h }
  const dosCuadros = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  for (let i = 0; i < CLIP * FPS; i++) {
    await dosCuadros()
    await p.screenshot({ path: path.join(cuadros, `${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 90, clip })
    await p.keyboard.press('ArrowRight')
  }

  const video = path.join(SALIDA, `${slug}.mp4`)
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(cuadros, '%05d.jpg'), '-vf', `scale=-2:'min(ih,${ALTO_FINAL})',format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-movflags', '+faststart', '-an', video])
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '2.5', '-i', video, '-frames:v', '1', '-q:v', '4', path.join(SALIDA, `${slug}.jpg`)])
  const dim = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', video]).toString().trim().split(',').map(Number)
  rmSync(cuadros, { recursive: true, force: true })
  const [formato, piezas] = detalle.split('·').map((s) => s.trim())
  const ficha = { orden, slug, nombre, formato, piezas: Number(piezas?.replace(/\D/g, '')) || 0, duracion, ancho: dim[0], alto: dim[1] }
  writeFileSync(path.join(SALIDA, `${slug}.json`), `${JSON.stringify(ficha)}\n`)
  console.log(`[${slug}] ${dim[0]}×${dim[1]}`)
  return ficha
}

const navegador = await chromium.launch(process.env.NAVEGADOR ? { channel: process.env.NAVEGADOR } : {})
let p = await abrirDemo(navegador)
const tarjetas = await leerTarjetas(p)
console.log(`${tarjetas.length} plantillas en el panel`)
const fallos = []
for (const [orden, t] of tarjetas.entries()) {
  if (orden % partes !== parte) continue
  const slug = slugDe(t.nombre)
  if (solo ? !solo.includes(t.nombre) : !forzar && existsSync(path.join(SALIDA, `${slug}.json`))) continue
  try {
    await grabar(p, t, orden)
  } catch (e) {
    console.error(`[${slug}] falló: ${e.message}`)
    fallos.push(t.nombre)
    await p.close().catch(() => {})
    p = await abrirDemo(navegador)
  }
}
await navegador.close()
console.log(`Parte ${parte}/${partes} hecha. Fallaron: ${fallos.length ? fallos.join(', ') : 'ninguna'}`)
