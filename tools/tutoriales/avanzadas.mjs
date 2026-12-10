/**
 * Los clips de lo avanzado (tapar y seguir, pegar a una pantalla, limpiar, 360, varias líneas de tiempo,
 * prerenderizar, sonido 5.1, contorno, modelos 3D y balance animado) que enseña la web en «Novedades en acción» y en sus funciones. Usan la aplicación de
 * verdad, servida al navegador, porque la demo no tiene FFmpeg:
 *
 *   node agent/cli.ts servidor                      # da la dirección con su clave
 *   APP_URL="http://127.0.0.1:…/?clave=…" MUESTRAS=<carpeta> node tools/tutoriales/avanzadas.mjs tapar-zona
 *
 * MUESTRAS es la carpeta con los videos: Vlog, Cartel, Hamburguesa, Noche en la jungla, Lago 360, Samurai, Superheroe,
 * Poder, Aventura 1 a 3 y DJ (.mp4), y Ambiente.mp3. «contorno», «modelo-3d» y «balance» abren los proyectos contorno,
 * dron y moto (.primecut) de esa misma carpeta, y el segundo pide además Cohete.glb (lo hace cohete.mjs). Con CANAL=chrome se usa el Chrome instalado. Deja web/public/media/avanzado/<clip>.mp4 y .jpg.
 */
import { rmSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { empezar } from './grabador.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const SALIDA = path.join(RAIZ, 'web/public/media/avanzado')
const MUESTRAS = path.resolve(process.env.MUESTRAS ?? '.').replace(/\\/g, '/')
const clip = process.argv[2]

/** Abre la aplicación con un proyecto nuevo y estos videos, y espera a que se vaya el aviso de la IA. */
async function abrir(nombre, videos, { distribucion = 'classic', acciones = [], preparar, proyecto } = {}) {
  return empezar(clip, {
    url: process.env.APP_URL,
    salida: SALIDA,
    ancho: 1280,
    alto: 800,
    listo: async (p) => {
      await p.waitForTimeout(9000)
      const orden = (x) => p.evaluate((x) => window.primecut.orden(x), x)
      if (proyecto) await orden({ orden: 'abrirArchivo', ruta: `${MUESTRAS}/${proyecto}.primecut` })
      else await orden({ orden: 'nuevo', nombre })
      if (videos.length) await orden({ orden: 'importar', rutas: videos.map((v) => `${MUESTRAS}/${v}.mp4`) })
      await orden({ orden: 'distribucion', id: distribucion })
      await p.waitForTimeout(2500)
      if (acciones.length) console.log(JSON.stringify(await orden({ orden: 'acciones', acciones })).slice(0, 600))
      if (preparar) await preparar(p, orden)
      await p.waitForTimeout(6000)
    },
  })
}

const buscar = async (t, texto) => {
  await t.clic(t.p.getByPlaceholder('Buscar un ajuste…'), { espera: 250 })
  await t.escribir(texto, 55)
  await t.pausa(700)
}
const boton = (t, nombre) => t.p.getByRole('button', { name: nombre, exact: true }).locator('visible=true').first()
/** Espera a que un botón deje de decir «Siguiendo…» o «Arreglando…». */
const terminarDe = (t, texto) => t.acortar(() => t.p.getByText(texto).first().waitFor({ state: 'hidden', timeout: 240000 }))
const reproducir = async (t, ms) => {
  await t.p.evaluate(() => window.primecut.orden({ orden: 'ir', en: 0 }))
  await t.clic(boton(t, 'Reproducir o pausar'), { espera: ms })
}
/** Dónde está el video en la ventana: el lienzo sobre el que se dibujan las esquinas. */
const visor = (t) =>
  t.p.evaluate(() => {
    const { x, y, width, height } = document.querySelector('.corner-handles').parentElement.querySelector('canvas').getBoundingClientRect()
    return { x, y, width, height }
  })

/** Arrastra un deslizador hasta una parte de su recorrido (0 a 1), despacio. */
async function deslizar(t, control, hasta, ms = 900) {
  await control.evaluate((e) => e.scrollIntoView({ block: 'center' }))
  const caja = await control.boundingBox()
  const ahora = await control.evaluate((e) => (e.value - e.min) / (e.max - e.min))
  const en = (parte) => [caja.x + 8 + (caja.width - 16) * parte, caja.y + caja.height / 2]
  await t.arrastrar(en(ahora), en(hasta), ms)
}

const guiones = {
  async contorno() {
    const t = await abrir('', [], {
      proyecto: 'contorno',
      preparar: async (p, orden) => {
        await p.waitForTimeout(4000)
        await orden({ orden: 'ir', en: 1 })
        await orden({ orden: 'seleccionar', capas: [1] })
      },
    })
    await t.pausa(500)
    await buscar(t, 'contorno')
    const parte = (nombre) => t.p.locator('label.switch', { hasText: nombre }).locator('visible=true').first()
    await t.clic(parte('Contorno'), { espera: 700 })
    await deslizar(t, t.p.locator('#style-stroke-size'), 0.3)
    await t.pausa(500)
    await t.clic(parte('Sombra'), { espera: 600 })
    await deslizar(t, t.p.locator('#style-shadow-y'), 0.56)
    await t.pausa(500)
    await reproducir(t, 5200)
    await t.terminar({ portada: 10 })
  },
  async 'modelo-3d'() {
    const t = await abrir('', [], { proyecto: 'dron', distribucion: 'reels', preparar: (p) => p.waitForTimeout(3000) })
    await t.pausa(500)
    const [selector] = await Promise.all([t.p.waitForEvent('filechooser'), t.clic(boton(t, 'Importar modelo 3D'), { espera: 0 })])
    await selector.setFiles(`${MUESTRAS}/Cohete.glb`)
    await t.pausa(2600)
    const ajuste = (nombre) => t.p.getByRole('slider', { name: nombre }).locator('visible=true').first()
    await t.acortar(() => deslizar(t, ajuste('Tamaño'), 0.2), 1.8)
    await t.acortar(() => deslizar(t, ajuste('Ladeo'), 0.56, 700), 1.8)
    await t.acortar(() => deslizar(t, ajuste('Grados por segundo'), 0.66, 700), 1.8)
    await t.pausa(400)
    await reproducir(t, 3900)
    await t.terminar()
  },
  async balance() {
    const t = await abrir('', [], {
      proyecto: 'moto',
      distribucion: 'reels',
      preparar: async (p, orden) => {
        await p.waitForTimeout(3000)
        await orden({ orden: 'seleccionar', principal: 1 })
      },
    })
    await t.pausa(400)
    await buscar(t, 'balance')
    const balance = t.p.getByRole('slider', { name: 'Balance' }).locator('visible=true').first()
    await t.clic(boton(t, 'Punto de balance'), { espera: 500 })
    await deslizar(t, balance, 0)
    await t.p.evaluate(() => window.primecut.orden({ orden: 'ir', en: 5 }))
    await t.pausa(600)
    await deslizar(t, balance, 1)
    await t.pausa(700)
    await reproducir(t, 6000)
    await t.terminar({ portada: 9 })
  },
  async 'tapar-zona'() {
    const t = await abrir('Demo: tapar', ['Vlog'], { distribucion: 'reels' })
    await t.pausa(400)
    await buscar(t, 'tapar')
    await t.clic(boton(t, 'Pixelar'), { espera: 900 })
    // El recuadro: se encoge desde su esquina y se lleva a la cara.
    await t.arrastrar([279, 439], [304, 418], 800)
    await t.arrastrar([250, 345], [254, 340], 500)
    await t.clic(boton(t, 'Seguir'), { espera: 600 })
    await terminarDe(t, 'Siguiendo…')
    await t.pausa(900)
    await reproducir(t, 7000)
    await t.terminar({ portada: 14 })
  },
  async superficie() {
    const t = await abrir('Demo: cartel', ['Cartel'], {
      distribucion: 'reels',
      preparar: async (p, orden) => {
        const { datos } = await orden({ orden: 'estado' })
        datos.media.push(`${MUESTRAS}/Hamburguesa.mp4`)
        datos.items.push({ media: 1, name: 'Hamburguesa', from: 0, to: 6.5, at: 0, lane: 1, volume: 1, muted: true, look: { x: 0.01, y: -0.01, zoom: 0.6 } })
        await orden({ orden: 'poner', proyecto: datos })
        await p.waitForTimeout(2500)
        await orden({ orden: 'seleccionar', capas: [1] })
      },
    })
    await t.pausa(700)
    await buscar(t, 'esquinas')
    await t.clic(boton(t, 'Marcar en el video'), { espera: 500 })
    const v = await visor(t)
    const en = (x, y) => [v.x + (x / 720) * v.width, v.y + (y / 1280) * v.height]
    // Las cuatro esquinas de la pantalla en el primer cuadro (en píxeles de 720×1280).
    for (const [nombre, x, y] of [['arriba izquierda', 146, 134], ['arriba derecha', 593, 134], ['abajo derecha', 588, 1136], ['abajo izquierda', 144, 1144]]) {
      await t.arrastrar(t.p.getByRole('button', { name: `Esquina de ${nombre}` }), en(x, y), 650)
    }
    await t.clic(boton(t, 'Seguir la superficie'), { espera: 500 })
    await terminarDe(t, 'Siguiendo…')
    await t.pausa(700)
    await reproducir(t, 6200)
    await t.terminar({ portada: 16 })
  },
  async 'limpiar-video'() {
    const t = await abrir('Demo: limpiar', ['Noche en la jungla'])
    await t.pausa(600)
    await reproducir(t, 3600)
    await t.tecla('Space', 300)
    await buscar(t, 'ruido')
    const ruido = t.p.locator('label', { hasText: 'Quitar ruido' }).locator('select')
    await t.mover(ruido)
    await ruido.selectOption({ label: 'Fuerte' })
    await t.pausa(700)
    await t.clic(boton(t, 'Aplicar'), { espera: 500 })
    await terminarDe(t, 'Arreglando…')
    await t.pausa(1500)
    await reproducir(t, 6500)
    await t.terminar({ portada: 17 })
  },
  async 'video-360'() {
    const t = await abrir('Demo: 360', ['Lago 360'])
    await t.pausa(500)
    await buscar(t, '360')
    const vista = t.p.locator('label', { hasText: 'Vista' }).locator('visible=true').locator('select').first()
    await t.mover(vista)
    await vista.selectOption({ label: 'Planeta pequeño' })
    await t.pausa(700)
    await t.clic(t.p.getByText('Girar mientras dura').locator('visible=true').first(), { espera: 600 })
    await t.clic(boton(t, 'Aplicar'), { espera: 500 })
    await terminarDe(t, 'Arreglando…')
    await t.pausa(1500)
    await reproducir(t, 6500)
    await t.terminar({ portada: 14 })
  },
  async 'lineas-de-tiempo'() {
    const t = await abrir('Demo: tráiler', ['Samurai', 'Superheroe', 'Poder'])
    await t.pausa(500)
    await t.clic(boton(t, 'Nueva línea de tiempo en este proyecto'), { espera: 1200 })
    await t.clic(boton(t, 'Añadir Superheroe.mp4'), { espera: 1200 })
    await t.clic(boton(t, 'Añadir Poder.mp4'), { espera: 1200 })
    await t.clic(boton(t, 'Secuencia 1'), { espera: 1400 })
    await t.clic(boton(t, 'Secuencia 2'), { espera: 1400 })
    await t.clic(boton(t, 'Secuencia 1'), { espera: 1200 })
    await t.clic(boton(t, 'Poner «Secuencia 2» en esta línea de tiempo'), { espera: 1600 })
    await reproducir(t, 3500)
    await t.terminar({ portada: 13 })
  },
  async prerenderizar() {
    const t = await abrir('Demo: prerenderizar', ['Aventura 1', 'Aventura 2', 'Aventura 3'], {
      preparar: async (p) => {
        await p.keyboard.press('Control+a')
      },
    })
    await t.pausa(500)
    await t.clic(boton(t, 'Prerenderizar el tramo marcado o los clips elegidos, para verlos fluidos'), { espera: 1500 })
    await t.acortar(() => t.p.waitForTimeout(9000), 2.5)
    await reproducir(t, 5000)
    await t.terminar({ portada: 13 })
  },
  async 'sonido-51'() {
    const t = await abrir('Demo: sonido', ['DJ'], {
      preparar: async (p, orden) => {
        await orden({ orden: 'importar', rutas: [`${MUESTRAS}/Ambiente.mp3`] })
        await p.waitForTimeout(2500)
        await p.getByRole('button', { name: 'Añadir Ambiente.mp3', exact: true }).first().click({ force: true })
        await p.waitForTimeout(1500)
      },
    })
    await t.pausa(400)
    await t.clic(boton(t, 'Mezclador de audio'), { espera: 1000 })
    const altavoz = (n) => t.p.getByLabel(/^Altavoz de/).nth(n)
    await t.mover(altavoz(0))
    await altavoz(0).selectOption({ label: 'Centro' })
    await t.pausa(800)
    if ((await t.p.getByLabel(/^Altavoz de/).count()) > 1) {
      await t.mover(altavoz(1))
      await altavoz(1).selectOption({ index: 2 })
      await t.pausa(800)
    }
    await t.tecla('Space', 3500)
    await t.tecla('Space', 400)
    await t.clic(boton(t, 'Mezclador de audio'), { espera: 600 })
    await t.clic(boton(t, 'Exportar'), { espera: 1800 })
    const canales = t.p.locator('#achannels')
    await t.mover(canales)
    await canales.selectOption('5.1')
    await t.pausa(2500)
    await t.terminar({ portada: 6 })
  },
}
await guiones[clip]()
rmSync(path.join(SALIDA, `${clip}.json`), { force: true })