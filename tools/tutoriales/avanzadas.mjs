/**
 * Los clips de lo avanzado (tapar y seguir, pegar a una pantalla, limpiar, 360, varias líneas de tiempo,
 * prerenderizar, sonido 5.1, contorno, modelos 3D y balance animado) que enseña la web en «Novedades en acción» y en sus funciones. Usan la aplicación de
 * verdad, servida al navegador, porque la demo no tiene FFmpeg:
 *
 *   node agent/cli.ts servidor                      # da la dirección con su clave
 *   APP_URL="http://127.0.0.1:…/?clave=…" MUESTRAS=<carpeta> node tools/tutoriales/avanzadas.mjs tapar-zona
 *
 * MUESTRAS es la carpeta con los videos: Vlog, Cartel, Hamburguesa, Noche en la jungla, Lago 360, Samurai, Superheroe,
 * Poder, Aventura 1 a 3, Toma1 a Toma3, Charla, Salto, Muebles, Vestidor, DJ, Podcast (horizontal, con voz) y Wok (.mp4; Wok está en tools/tutoriales/medios), Ambiente.mp3 y Canción.wav (un golpe claro). «contorno», «modelo-3d» y «balance» abren los proyectos contorno,
 * dron, moto, alpaca y parrilla (.primecut) de esa misma carpeta, y el segundo pide además Cohete.glb (lo hace cohete.mjs). Con CANAL=chrome se usa el Chrome instalado. Deja web/public/media/avanzado/<clip>.mp4 y .jpg.
 */
import { rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { empezar } from './grabador.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const SALIDA = path.join(RAIZ, 'web/public/media/avanzado')
const MUESTRAS = path.resolve(process.env.MUESTRAS ?? '.').replace(/\\/g, '/')
const clip = process.argv[2]
let grabacion

/** Abre la aplicación con un proyecto nuevo y estos videos, y espera a que se vaya el aviso de la IA. */
async function abrir(nombre, videos, { distribucion = 'classic', acciones = [], preparar, proyecto } = {}) {
  grabacion = await empezar(clip, {
    url: process.env.APP_URL,
    salida: SALIDA,
    ancho: 1280,
    alto: 800,
    // Una compilación de prueba lleva el número de la versión anterior: sin esto sale el aviso de actualizar.
    antes: (p) => p.addInitScript(() => localStorage.setItem('primecut.updates.lastCheck', String(Date.now()))),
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
  return grabacion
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
  async tomas() {
    const t = await abrir('Demo: tomas', ['Toma1', 'Toma2', 'Toma3'], { distribucion: 'reels' })
    await t.pausa(500)
    await t.clic(boton(t, 'Audio'), { espera: 600 })
    await t.clic(boton(t, 'Acciones'), { espera: 500 })
    await t.clic(t.p.getByRole('menuitem', { name: 'Elegir la mejor toma…' }), { espera: 900 })
    await t.clic(boton(t, 'Escuchar el video'), { espera: 800 })
    await t.acortar(() => t.p.locator('.takes').waitFor({ timeout: 300000 }), 1)
    await t.pausa(1700)
    await t.mover(t.p.locator('.take').nth(1), 700)
    await t.pausa(700)
    await t.clic(t.p.locator('.take input').nth(0), { espera: 700 })
    await t.clic(t.p.locator('.take input').nth(2), { espera: 700 })
    await t.clic(boton(t, 'Montar con las elegidas'), { espera: 1600 })
    await reproducir(t, 5200)
    await t.terminar({ portada: 6 })
  },
  async 'cortar-texto'() {
    const t = await abrir('Demo: texto', ['Charla'], { distribucion: 'reels' })
    await t.pausa(400)
    await t.clic(boton(t, 'Audio'), { espera: 500 })
    await t.clic(boton(t, 'Acciones'), { espera: 400 })
    await t.clic(t.p.getByRole('menuitem', { name: 'Cortar por el texto…' }), { espera: 800 })
    await t.clic(boton(t, 'Escuchar el video'), { espera: 600 })
    await t.acortar(() => t.p.locator('.transcript').waitFor({ timeout: 300000 }), 1)
    await t.pausa(1200)
    const palabras = t.p.locator('.transcript button')
    const n = await palabras.count()
    for (let i = n - 5; i < n; i++) await t.clic(palabras.nth(i), { espera: 120 })
    await t.pausa(600)
    await t.clic(t.p.getByRole('button', { name: /pausas/i }).first(), { espera: 1000 })
    await t.clic(boton(t, 'Quitar lo marcado'), { espera: 1500 })
    await reproducir(t, 4500)
    await t.terminar({ portada: 8 })
  },
  async 'camara-lenta'() {
    const t = await abrir('Demo: cámara lenta', ['Salto'], { distribucion: 'reels', preparar: (p, orden) => orden({ orden: 'seleccionar', principal: 1 }) })
    await t.pausa(400)
    await buscar(t, 'velocidad')
    await t.clic(boton(t, '0.5×'), { espera: 800 })
    await t.clic(boton(t, 'Suavizar'), { espera: 800 })
    await t.acortar(() => boton(t, 'Quitar fluidez').waitFor({ timeout: 300000 }), 1.2)
    await t.pausa(800)
    await reproducir(t, 7000)
    await t.terminar()
  },
  async medidores() {
    const t = await abrir('Demo: color', ['Muebles'], { preparar: (p, orden) => orden({ orden: 'seleccionar', principal: 1 }) })
    await t.pausa(400)
    await buscar(t, 'medidores')
    await t.clic(boton(t, 'Ver los medidores'), { espera: 1200 })
    const ajuste = (nombre) => t.p.getByRole('slider', { name: nombre }).locator('visible=true').first()
    await t.acortar(() => deslizar(t, ajuste('Contraste'), 0.68), 1.8)
    await t.acortar(() => deslizar(t, ajuste('Saturación'), 0.75), 1.8)
    await t.acortar(() => deslizar(t, ajuste('Temperatura'), 0.68), 1.8)
    await t.pausa(500)
    await reproducir(t, 4500)
    await t.terminar({ portada: 9 })
  },
  async marioneta() {
    const t = await abrir('', [], {
      proyecto: 'alpaca',
      preparar: async (p, orden) => {
        await p.waitForTimeout(3000)
        await orden({ orden: 'seleccionar', capas: [1] })
      },
    })
    await t.pausa(400)
    await buscar(t, 'marioneta')
    await t.clic(boton(t, 'Poner puntos'), { espera: 600 })
    const v = await visor(t)
    const en = (x, y) => [v.x + x * v.width, v.y + y * v.height]
    // Dos puntos que sujetan el plato; el gorro y la punta de la bandera se mueven.
    for (const [x, y] of [[0.24, 0.86], [0.76, 0.86], [0.53, 0.12], [0.93, 0.5]]) await t.clic(en(x, y), { espera: 250 })
    const punto = async (n, x, y) => t.arrastrar(t.p.getByRole('button', { name: `Punto ${n} de la marioneta` }), en(x, y), 500)
    for (const [segundo, gorro, bandera] of [[0.9, [0.4, 0.15], [0.93, 0.6]], [1.8, [0.66, 0.15], [0.93, 0.4]], [2.8, [0.46, 0.13], [0.93, 0.56]]]) {
      await t.p.evaluate((s) => window.primecut.orden({ orden: 'ir', en: s }), segundo)
      await t.pausa(250)
      await punto(3, ...gorro)
      await punto(4, ...bandera)
    }
    await t.clic(boton(t, 'Terminar'), { espera: 400 })
    await reproducir(t, 4000)
    await t.terminar({ portada: 6 })
  },
  async particulas() {
    const t = await abrir('', [], { proyecto: 'parrilla', distribucion: 'reels', preparar: (p) => p.waitForTimeout(2500) })
    await t.pausa(400)
    await t.clic(boton(t, 'Gráficos'), { espera: 1200 })
    await t.clic(t.p.locator('.module-head input').locator('visible=true').first(), { espera: 200 })
    await t.escribir('enjambre', 60)
    await t.pausa(1200)
    await t.clic(t.p.getByText('Enjambre que forma el texto').locator('visible=true').first(), { espera: 1500 })
    const texto = t.p.locator('textarea').locator('visible=true').first()
    await t.clic(texto, { espera: 200 })
    await texto.evaluate((e) => e.select())
    await t.escribir('BRASA', 90)
    await t.p.evaluate(() => document.activeElement.blur())
    await t.pausa(700)
    await reproducir(t, 4300)
    await t.terminar()
  },
  async distribuciones() {
    const t = await abrir('Demo: ventana', ['Vestidor'], {})
    await t.pausa(600)
    for (const nombre of ['Reels', 'Visor grande', 'Espejo', 'Módulos a la derecha']) {
      await t.clic(t.p.getByRole('button', { name: /^Distribución/ }).first(), { espera: 700 })
      await t.clic(t.p.getByRole('option', { name: nombre }).or(t.p.getByRole('menuitemradio', { name: nombre })).first(), { espera: 1500 })
    }
    await t.terminar({ portada: 4 })
  },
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
  async 'capa-html'() {
    // Clásica: el video de la receta es horizontal y en «Reels» el visor se quedaba pequeño.
    const t = await abrir('Demo: HTML', ['Wok'])
    await t.pausa(500)
    await t.clic(boton(t, 'Gráficos'), { espera: 1000 })
    await t.clic(t.p.locator('.module-head input').locator('visible=true').first(), { espera: 200 })
    await t.escribir('HTML', 80)
    await t.pausa(1000)
    await t.clic(t.p.getByText('HTML animado').locator('visible=true').first(), { espera: 1500 })
    await reproducir(t, 2600)
    await t.tecla('Space', 300)
    // Otra tarjeta: se escribe el HTML con su CSS y se aplica.
    const codigo = t.p.getByLabel('Código HTML de la capa').locator('visible=true').first()
    await t.clic(codigo, { espera: 200 })
    await codigo.evaluate((e) => e.select())
    await t.acortar(
      () =>
        t.escribir(
          '<style>.t{position:absolute;left:7%;right:7%;bottom:8%;padding:44px;border-radius:40px;background:#fffffff0;font-family:Inter;color:#141414;animation:s .7s cubic-bezier(.2,.8,.2,1) both}h1{margin:0;font-size:64px;letter-spacing:-2px;animation:s .7s .2s both}p{margin:12px 0 0;font-size:34px;color:#555;animation:s .7s .35s both}@keyframes s{from{opacity:0;transform:translateY(50px)}}</style><div class="t"><h1>Fideos al wok</h1><p>15 minutos · 4 ingredientes</p></div>',
          12,
        ),
      2.5,
    )
    await t.pausa(400)
    await t.clic(boton(t, 'Aplicar HTML'), { espera: 1200 })
    await reproducir(t, 4500)
    // La portada, con la tarjeta nueva ya en el visor.
    await t.terminar({ portada: 33 })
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
  async 'clips-cortos'() {
    const t = await abrir('Episodio 12', ['Podcast'])
    await t.pausa(700)
    await t.clic(t.p.locator('.crear-solo button', { hasText: 'Clips' }), { espera: 900 })
    const hoja = t.p.locator('dialog[open]')
    await t.clic(hoja.getByRole('button', { name: '3', exact: true }), { espera: 400 })
    await t.clic(hoja.getByRole('button', { name: '15 s', exact: true }), { espera: 500 })
    await t.clic(hoja.getByRole('button', { name: 'Escuchar el video' }), { espera: 500 })
    await t.acortar(() => t.p.locator('.clips-momentos').waitFor({ timeout: 300000 }), 1.2)
    await t.pausa(1600)
    await t.clic(hoja.getByRole('button', { name: /^Crear \d clips?$/ }), { espera: 500 })
    await t.acortar(() => t.p.getByText(/clips listos/).first().waitFor({ timeout: 300000 }), 1.8)
    await t.pausa(900)
    await reproducir(t, 5200)
    await t.terminar()
  },
  async 'al-ritmo'() {
    const t = await abrir('Demo: al ritmo', [], {
      distribucion: 'reels',
      preparar: async (p, orden) => {
        const medios = path.join(RAIZ, 'tools/tutoriales/medios').replace(/\\/g, '/')
        await orden({ orden: 'importar', rutas: [`${MUESTRAS}/Canción.wav`, ...['Moto', 'Caballo', 'Dron', 'Avestruz', 'Perrito', 'Mono'].map((v) => `${medios}/${v}.mp4`)] })
        await p.waitForTimeout(6000)
      },
    })
    await t.pausa(700)
    await t.clic(t.p.locator('.crear-solo button', { hasText: 'Ritmo' }), { espera: 1200 })
    const hoja = t.p.locator('dialog[open]')
    await t.clic(hoja.getByRole('button', { name: 'Rápido', exact: true }), { espera: 500 })
    await t.clic(hoja.getByRole('button', { name: '15 s', exact: true }), { espera: 700 })
    await t.clic(hoja.getByRole('button', { name: 'Montar', exact: true }), { espera: 1800 })
    await reproducir(t, 7500)
    await t.terminar()
  },
}
await guiones[clip]().catch(async (e) => {
  // Si un paso falla, una captura de dónde se quedó.
  await grabacion?.p.screenshot({ path: path.join(tmpdir(), `${clip}-fallo.png`) })
  console.error(e.message)
  process.exit(1)
})
rmSync(path.join(SALIDA, `${clip}.json`), { force: true })