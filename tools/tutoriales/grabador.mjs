/**
 * Graba los tutoriales de la web con la demo (la interfaz real del editor servida al navegador): un navegador
 * automático hace los pasos como una persona, con un cursor visible, y los cuadros se montan en un MP4.
 *
 *   const t = await empezar('mi-tutorial')
 *   await t.marca('importar'); await t.clic(t.p.getByRole('button', { name: 'Importar' }))
 *   await t.terminar()
 *
 * Deja web/public/media/tutoriales/<slug>.mp4, <slug>.jpg (la portada) y <slug>.json (duración y el segundo de
 * cada marca, que la web usa para los capítulos). Necesita la web en marcha (DEMO_URL, por defecto
 * http://localhost:3123/demo), Playwright y FFmpeg.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Playwright viene con el sistema (no es dependencia del repositorio).
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT ?? 'playwright')

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export const MEDIOS = path.join(RAIZ, 'tools/tutoriales/medios')
const SALIDA = path.join(RAIZ, 'web/public/media/tutoriales')
const DEMO = process.env.DEMO_URL ?? 'http://localhost:3123/demo'
const ANCHO = 1600
const ALTO = 900

/** El cursor que se ve en el video (la captura de pantalla no lleva el del sistema) y un círculo al hacer clic. */
const CURSOR = `
(() => {
  const poner = () => {
    if (document.getElementById('cursor-tutorial')) return
    const estilo = document.createElement('style')
    estilo.textContent = \`
      #cursor-tutorial { position: fixed; left: 0; top: 0; z-index: 2147483647; pointer-events: none; width: 26px; height: 26px;
        transform: translate(-100px, -100px); filter: drop-shadow(0 1px 2px rgb(0 0 0 / .45)); }
      .clic-tutorial { position: fixed; z-index: 2147483646; pointer-events: none; width: 34px; height: 34px; margin: -17px 0 0 -17px;
        border-radius: 50%; border: 2px solid rgb(120 160 255); background: rgb(120 160 255 / .25); animation: clic-tutorial .45s ease-out forwards; }
      @keyframes clic-tutorial { from { transform: scale(.4); opacity: 1 } to { transform: scale(1.6); opacity: 0 } }
      a[href*="descargar"] { visibility: hidden !important; }
    \`
    document.head.appendChild(estilo)
    const c = document.createElement('div')
    c.id = 'cursor-tutorial'
    c.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2.5v17.2l4.7-4.4 3 6.7 3.1-1.4-3-6.6h6.4z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>'
    document.body.appendChild(c)
    const situar = (x, y) => { c.style.transform = 'translate(' + (x - 4) + 'px,' + (y - 2) + 'px)' }
    // Mientras el grabador lo lleva de un sitio a otro, el cursor se pinta en cada cuadro de la página (liso);
    // los movimientos de verdad del ratón llegan más espaciados y solo sirven para el hover y los arrastres.
    let animando = 0
    const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
    window.__cursorIr = (x0, y0, x1, y1, ms) => {
      const id = ++animando
      const t0 = performance.now()
      const paso = (ahora) => {
        if (id !== animando) return
        const k = suave(Math.min(1, (ahora - t0) / ms))
        situar(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k)
        if (k < 1) requestAnimationFrame(paso)
        else animando = 0
      }
      requestAnimationFrame(paso)
    }
    addEventListener('mousemove', (e) => { if (!animando) situar(e.clientX, e.clientY) }, true)
    addEventListener('mousedown', (e) => {
      const o = document.createElement('div')
      o.className = 'clic-tutorial'
      o.style.left = e.clientX + 'px'
      o.style.top = e.clientY + 'px'
      document.body.appendChild(o)
      setTimeout(() => o.remove(), 500)
    }, true)
  }
  if (document.body) poner(); else addEventListener('DOMContentLoaded', poner)
})()
`

/** Las esperas entre pasos se alargan esto: da tiempo a ver qué cambió después de cada clic. */
const RITMO = 1.4

const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/**
 * Por defecto abre la demo; con `opciones` graba otra página: `url`, `salida` (carpeta del MP4), `ancho` y `alto`,
 * `antes(p)` (rutas y preparativos antes de abrirla) y `listo(p)` (lo que hay que esperar o preparar antes de grabar).
 */
export async function empezar(slug, opciones = {}) {
  const { url = DEMO, salida = SALIDA, ancho = ANCHO, alto = ALTO, antes, listo } = opciones
  const lanzar = process.env.CANAL ? { channel: process.env.CANAL } : {}
  // Con ventana de verdad (puesta fuera de la pantalla): sin ventana, Chrome pinta el visor a unos 14 cuadros por
  // segundo y los videos se ven a tirones; con ella llega a los 24 de los clips. OCULTO=1 graba sin ventana.
  if (!process.env.OCULTO) Object.assign(lanzar, { headless: false, args: ['--window-position=-2400,0'] })
  const navegador = await chromium.launch(lanzar)
  const p = await navegador.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 1 })
  p.on('pageerror', (e) => console.error(`[${slug}] error en la página: ${e.message}`))
  await p.addInitScript(CURSOR)
  if (antes) await antes(p)
  await p.goto(url, { waitUntil: 'networkidle' })
  if (listo) await listo(p)
  else {
    await p.getByRole('button', { name: 'Medios' }).waitFor({ timeout: 60000 })
    // La intro de la marca tarda unos segundos.
    await p.waitForTimeout(Number(process.env.ESPERA_INTRO ?? 11000))
  }

  const cuadros = mkdtempSync(path.join(tmpdir(), `tutorial-${slug}-`))
  const tiempos = []
  const cdp = await p.context().newCDPSession(p)
  const escrituras = []
  let relojes = null
  cdp.on('Page.screencastFrame', (f) => {
    // Primero la respuesta: Chrome no manda el cuadro siguiente hasta recibirla, y guardar antes lo frena.
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {
      // La página ya se cerró: el último cuadro no necesita respuesta.
    })
    // El reloj de los cuadros no es el de Node (el de las marcas y las esperas): se pasa a este con la diferencia
    // que había al llegar el primero, y se conserva el espaciado exacto entre cuadros.
    relojes ??= Date.now() / 1000 - f.metadata.timestamp
    tiempos.push(f.metadata.timestamp + relojes)
    escrituras.push(writeFile(path.join(cuadros, `${String(tiempos.length - 1).padStart(6, '0')}.jpg`), Buffer.from(f.data, 'base64')))
  })

  let x = ancho / 2
  let y = alto / 2
  await p.mouse.move(x, y)
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 })
  const inicio = Date.now() / 1000
  const marcas = []
  /** Las esperas que se acortan al montar: de qué segundo a cuál (reloj del sistema) y en cuánto se quedan. */
  const esperas = []

  const centro = async (destino) => {
    if (Array.isArray(destino)) return { x: destino[0], y: destino[1] }
    // Al centro de su panel: pegado al borde puede quedar debajo de un pie o de un botón flotante.
    await destino.evaluate((e) => e.scrollIntoView({ block: 'center', inline: 'nearest' }))
    const caja = await destino.boundingBox()
    if (!caja) throw new Error(`[${slug}] no se ve el elemento al que hay que ir`)
    return { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 }
  }

  const t = {
    p,
    /** Un capítulo: el segundo del video en que empieza este paso. */
    async marca(id) {
      marcas.push({ id, t: Math.max(0, Date.now() / 1000 - inicio) })
    },
    /** Hace algo que tarda (un análisis, por ejemplo) y lo deja en `queda` segundos del video. */
    async acortar(hacer, queda = 1.5) {
      const desde = Date.now() / 1000
      await hacer()
      esperas.push({ desde, hasta: Date.now() / 1000, queda })
    },
    pausa: (ms) => p.waitForTimeout(ms * RITMO),
    /** Lleva el cursor con un movimiento suave (más largo cuanto más lejos). */
    async mover(destino, ms) {
      const d = await centro(destino)
      const distancia = Math.hypot(d.x - x, d.y - y)
      // Sin prisa: que se pueda seguir con la vista adónde va.
      const dura = (ms ?? Math.min(1100, 350 + distancia * 0.7)) * 1.5
      await p.evaluate(([a, b, c, e, f]) => window.__cursorIr?.(a, b, c, e, f), [x, y, d.x, d.y, dura])
      // El ratón de verdad sigue la misma curva por el reloj, no por pasos fijos: cada movimiento tarda lo que
      // tarde la página en contestar, y así no se retrasa respecto al cursor que se ve.
      const t0 = Date.now()
      for (;;) {
        const k = suave(Math.min(1, (Date.now() - t0) / dura))
        await p.mouse.move(x + (d.x - x) * k, y + (d.y - y) * k)
        if (k >= 1) break
        await p.waitForTimeout(12)
      }
      x = d.x
      y = d.y
    },
    async clic(destino, { doble = false, espera = 800 } = {}) {
      await t.mover(destino)
      await p.waitForTimeout(250)
      await p.mouse.click(x, y, { clickCount: doble ? 2 : 1 })
      await p.waitForTimeout(espera * RITMO)
    },
    /** Arrastra de un sitio a otro, despacio, como una persona. */
    async arrastrar(desde, hasta, ms = 900) {
      await t.mover(desde)
      await p.mouse.down()
      await p.waitForTimeout(150)
      await t.mover(hasta, ms)
      await p.waitForTimeout(150)
      await p.mouse.up()
      await p.waitForTimeout(400)
    },
    async escribir(texto, retraso = 70) {
      await p.keyboard.type(texto, { delay: retraso })
    },
    async tecla(nombre, espera = 400) {
      await p.keyboard.press(nombre)
      await p.waitForTimeout(espera * RITMO)
    },
    /** Importa archivos de tools/tutoriales/medios por el botón «Importar», como si se eligieran en la ventana de Windows. */
    async importar(boton, archivos) {
      const [selector] = await Promise.all([p.waitForEvent('filechooser'), t.clic(boton, { espera: 0 })])
      await selector.setFiles(archivos.map((a) => path.join(MEDIOS, a)))
      await p.waitForTimeout(1500)
    },
    /** Cierra la grabación y monta el MP4, la portada (en el segundo `portada`) y los capítulos. */
    async terminar({ portada = null } = {}) {
      await p.waitForTimeout(600)
      const fin = Date.now() / 1000
      await cdp.send('Page.stopScreencast')
      await navegador.close()
      await Promise.all(escrituras)
      if (tiempos.length < 2) throw new Error(`[${slug}] la grabación no tiene cuadros`)
      const lista = tiempos.map((ts, i) => {
        // Una página quieta no manda cuadros: uno solo puede durar la espera entera, y lo que se acorta es el tiempo.
        const hasta = tiempos[i + 1] ?? fin
        const dura = esperas.reduce((queda, e) => {
          const pisa = Math.max(0, Math.min(hasta, e.hasta) - Math.max(ts, e.desde))
          return queda - pisa * (1 - Math.min(1, e.queda / (e.hasta - e.desde)))
        }, hasta - ts)
        return `file '${path.join(cuadros, `${String(i).padStart(6, '0')}.jpg`)}'\nduration ${Math.max(0.001, dura).toFixed(4)}`
      })
      lista.push(`file '${path.join(cuadros, `${String(tiempos.length - 1).padStart(6, '0')}.jpg`)}'`)
      const concat = path.join(cuadros, 'lista.txt')
      writeFileSync(concat, lista.join('\n'))
      mkdirSync(salida, { recursive: true })
      const video = path.join(salida, `${slug}.mp4`)
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', concat, '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-movflags', '+faststart', '-an', video])
      const duracion = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video]).toString().trim())
      const enPortada = portada ?? duracion * 0.7
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(enPortada), '-i', video, '-frames:v', '1', '-q:v', '3', path.join(salida, `${slug}.jpg`)])
      // Los cuadros empiezan un poco después de pedirlos: las marcas se cuentan desde el primero.
      const desfase = tiempos[0] - inicio
      // Y se les resta lo que se quitó de las esperas acortadas que hubo antes.
      const quitado = (hasta) => esperas.reduce((suma, e) => suma + Math.max(0, Math.min(hasta, e.hasta) - e.desde) * (1 - Math.min(1, e.queda / (e.hasta - e.desde))), 0)
      const capitulos = marcas.map((m) => ({ id: m.id, t: Math.max(0, Number((m.t - desfase - quitado(inicio + m.t)).toFixed(2))) }))
      writeFileSync(path.join(salida, `${slug}.json`), `${JSON.stringify({ duracion: Number(duracion.toFixed(2)), marcas: capitulos }, null, 2)}\n`)
      rmSync(cuadros, { recursive: true, force: true })
      console.log(`[${slug}] ${duracion.toFixed(1)} s, ${tiempos.length} cuadros → ${path.relative(RAIZ, video)}`)
    },
  }
  return t
}
