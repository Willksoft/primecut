// Usa Prime Cut Pro abierta, de principio a fin: Espacios, macros, importar, montar, subtítulos, «Código», guardar y
// exportar en varios formatos, y mira cada archivo que sale. La maneja por window.primecut (ui/src/ia.ts), como una IA.
//
//   node mac/comprobar-funciones.mjs <puerto> <carpeta con toma.mp4, Foto Ñandú.png y Canción.m4a> <capturas> <carpeta de ffprobe>
//
// El video «toma.mp4» tiene que llevar una voz (mac/comprobar.sh la hace con «say»). Deja resultados.txt y las capturas.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const [puerto, medios, capturas, programas = ''] = process.argv.slice(2)
if (!puerto || !medios || !capturas) {
  console.error('Uso: node mac/comprobar-funciones.mjs <puerto> <medios> <capturas> [carpeta de ffprobe]')
  process.exit(2)
}
const salida = resolve(capturas, 'exportados')
mkdirSync(salida, { recursive: true })
/** Servida a una pestaña (tests/comprobar-windows.ps1): ahí no van ni Espacios ni «Código». */
const enPestana = process.env.PRIMECUT_PESTANA === '1'
const espera = (ms) => new Promise((listo) => setTimeout(listo, ms))

// ---------- La página, por el protocolo de depuración de Chromium ----------

const paginas = await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json()
const pagina = paginas.find((p) => p.type === 'page' && p.url.startsWith('http://127.0.0.1'))
if (!pagina) throw new Error('La ventana no está abierta.')
const ws = new WebSocket(pagina.webSocketDebuggerUrl)
await new Promise((listo, mal) => {
  ws.onopen = listo
  ws.onerror = () => mal(new Error('No se pudo hablar con la ventana.'))
})
let numero = 0
const pendientes = new Map()
const errores = []
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data)
  if (m.method === 'Runtime.exceptionThrown') errores.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
  const quien = pendientes.get(m.id)
  if (!quien) return
  pendientes.delete(m.id)
  if (m.error) quien.mal(new Error(m.error.message))
  else quien.listo(m.result)
}
const pedir = (method, params = {}) =>
  new Promise((listo, mal) => {
    pendientes.set(++numero, { listo, mal })
    ws.send(JSON.stringify({ id: numero, method, params }))
  })
async function evaluar(expression) {
  const { result, exceptionDetails } = await pedir('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true })
  if (exceptionDetails) throw new Error((exceptionDetails.exception?.description ?? exceptionDetails.text).split('\n')[0])
  return result.value
}
const orden = (o) => evaluar(`window.primecut.orden(${JSON.stringify(o)})`)
const accion = async (a) => (await orden({ orden: 'acciones', acciones: [a] })).acciones[0].datos

/** Pulsa el primer botón visible que se llame así (o espera a que salga). */
async function pulsar(nombre, segundos = 15) {
  const fin = Date.now() + segundos * 1000
  while (Date.now() < fin) {
    const hecho = await evaluar(`(() => {
      const quiere = ${JSON.stringify(nombre.toLowerCase())}
      const botones = [...document.querySelectorAll('button, [role="tab"], [role="menuitem"]')].filter((b) => b.getClientRects().length && !b.disabled)
      const nombres = (b) => [b.getAttribute('aria-label'), b.textContent, b.title, b.dataset.tip].map((t) => (t ?? '').trim().toLowerCase())
      const uno = botones.find((b) => nombres(b).includes(quiere)) ?? botones.find((b) => nombres(b).some((t) => t.startsWith(quiere)))
      uno?.click()
      return Boolean(uno)
    })()`)
    if (hecho) return
    await espera(400)
  }
  throw new Error(`No hay ningún botón «${nombre}».`)
}
async function hasta(expresion, segundos, que) {
  const fin = Date.now() + segundos * 1000
  let motivo = ''
  while (Date.now() < fin) {
    try {
      const valor = await evaluar(expresion)
      if (valor) return valor
    } catch (e) {
      // La página puede estar volviendo a cargar: se sigue mirando y, si no llega, se dice por qué.
      motivo = `: ${e.message}`
    }
    await espera(500)
  }
  throw new Error(`${que} (${segundos} s)${motivo}`)
}
async function captura(nombre) {
  await espera(700)
  const { data } = await pedir('Page.captureScreenshot', { format: 'jpeg', quality: 80 })
  writeFileSync(join(capturas, `${nombre}.jpg`), Buffer.from(data, 'base64'))
}

// ---------- Las pruebas ----------

const filas = []
/** Una prueba que falla no para las demás: al final salen todas. */
async function prueba(que, hacer) {
  const empieza = Date.now()
  let fila
  try {
    const dice = await hacer()
    fila = { bien: true, que, dice: dice ? String(dice) : '' }
  } catch (e) {
    fila = { bien: false, que, dice: e instanceof Error ? e.message : String(e) }
    await captura(`FALLA-${filas.length + 1}`).catch(() => undefined)
  }
  filas.push(fila)
  console.log(`${fila.bien ? 'bien ' : 'FALLA'}  ${que} · ${((Date.now() - empieza) / 1000).toFixed(1)} s${fila.dice ? ` · ${fila.dice}` : ''}`)
}
const seguro = (condicion, mensaje) => {
  if (!condicion) throw new Error(mensaje)
}

const herramienta = (nombre) => (programas ? join(programas, process.platform === 'win32' ? `${nombre}.exe` : nombre) : nombre)

/** Cuánto cambia de media un cuadro respecto al anterior: en una toma quieta que tiembla, es el temblor. */
function temblor(archivo) {
  const r = spawnSync(herramienta('ffmpeg'), ['-v', 'error', '-i', archivo, '-vf', 'scale=640:-2,tblend=all_mode=difference,signalstats,metadata=mode=print:key=lavfi.signalstats.YAVG:file=-', '-f', 'null', '-'], { encoding: 'utf8' })
  const valores = [...r.stdout.matchAll(/YAVG=([\d.]+)/g)].map((m) => Number(m[1])).slice(8, -8)
  if (!valores.length) throw new Error(`No se pudo medir ${archivo}: ${r.stderr}`)
  return valores.reduce((a, b) => a + b, 0) / valores.length
}

function sondear(archivo) {
  const programa = herramienta('ffprobe')
  const r = spawnSync(programa, ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,pix_fmt:format=duration', '-of', 'json', archivo], { encoding: 'utf8' })
  if (r.status !== 0) throw new Error(`No se puede leer ${archivo}: ${r.stderr}`)
  const leido = JSON.parse(r.stdout)
  const de = (tipo) => leido.streams.find((s) => s.codec_type === tipo)
  return { video: de('video'), audio: de('audio'), segundos: Number(leido.format.duration) }
}

await pedir('Runtime.enable')
await pedir('Page.enable')
/** Vuelve a cargar la interfaz y espera a que esté lista otra vez. */
async function recargar() {
  await evaluar('window.antes = true, setTimeout(() => location.reload(), 50), true')
  await hasta('!window.antes && Boolean(window.primecut)', 60, 'La interfaz no volvió')
}

await hasta('Boolean(window.primecut)', 60, 'La interfaz no terminó de cargar')
// Los botones se buscan por su nombre en español, y los equipos de GitHub están en inglés.
await evaluar("localStorage.setItem('idioma', 'es')")
await recargar()
await espera(2000)

await captura('1-portada')
if (!enPestana) await prueba('Espacios está en la portada y se abre', async () => {
  await pulsar('Espacios')
  const texto = await hasta(`(() => { const t = document.body.innerText; return /google/i.test(t) && t.replace(/\\s+/g, ' ').slice(0, 160) })()`, 20, 'Espacios no ofrece entrar con Google')
  await captura('2-espacios')
  await recargar()
  return texto
})

const nombre = `Prueba de funciones ${Date.now()}`
await prueba('Crear un video', () => orden({ orden: 'nuevo', nombre }).then(() => undefined))
await prueba('Importar video, foto y canción con acentos en el nombre', async () => {
  await orden({ orden: 'importar', rutas: ['toma.mp4', 'Foto Ñandú.png', 'Canción.m4a'].map((f) => resolve(medios, f)) })
  const n = await hasta(`window.primecut.orden({ orden: 'estado' }).then((e) => (e.datos.media?.length ?? Object.keys(e.datos.media ?? {}).length) >= 3 && e.segundos)`, 60, 'No están los tres archivos')
  return `${n} s en el timeline`
})
await prueba(enPestana ? 'Macros en el editor' : 'Botones de Espacios, compartir y macros en el editor', async () => {
  const faltan = await evaluar(`${JSON.stringify(enPestana ? ['Macros'] : ['Espacios', 'Compartir', 'Macros', 'Código'])}.filter((n) => ![...document.querySelectorAll('button')].some((b) => [b.getAttribute('aria-label'), b.textContent, b.title, b.dataset.tip].some((t) => (t ?? '').trim().startsWith(n))))`)
  seguro(faltan.length === 0, `No veo: ${faltan.join(', ')}`)
  await captura('3-editor')
  await pulsar('Macros')
  await captura('4-macros')
  const { length } = await accion({ accion: 'macros' })
  seguro(length >= 8, `Hay ${length} macros listos`)
  await pulsar('Macros').catch(() => undefined)
  return `${length} macros`
})
await prueba('Montar: cortar, duplicar, congelar, mezclar y deshacer', async () => {
  await accion({ accion: 'cortar', en: 2 })
  await accion({ accion: 'duplicar', principal: 1 })
  await accion({ accion: 'congelar', en: 1 })
  await accion({ accion: 'mezclar', numero: 0, volumen: 0.9 })
  await accion({ accion: 'marcarEscenas' }).catch((e) => seguro(/cambio|escena/i.test(e.message), e.message))
  await orden({ orden: 'deshacer' })
})
await prueba('Usar un macro en un clip', async () => {
  const lista = await accion({ accion: 'macros' })
  await accion({ accion: 'macro', nombre: lista[0].nombre, principales: [1] })
  return lista[0].nombre
})
await prueba('Estabilizar, invertir y quitar ruido', async () => {
  await accion({ accion: 'estabilizar', principal: 1 })
  await accion({ accion: 'invertir', principal: 2 })
  await accion({ accion: 'quitarRuido', principal: 1 })
  await orden({ orden: 'deshacer' })
})
await prueba('Estabilizar quita de verdad el temblor', async () => {
  const toma = resolve(medios, 'temblor.mp4')
  const r = spawnSync(herramienta('ffmpeg'), ['-v', 'error', '-y', '-loop', '1', '-framerate', '30', '-t', '4', '-i', resolve(medios, 'Foto Ñandú.png'), '-vf', "scale=1500:1000,crop=1280:720:x='110+9*sin(n*1.7)+6*sin(n*0.9)':y='140+8*sin(n*2.1)+5*sin(n*1.1)',format=yuv420p", '-c:v', 'libx264', '-crf', '14', toma], { encoding: 'utf8' })
  seguro(r.status === 0, r.stderr)
  await orden({ orden: 'nuevo', nombre: `${nombre} · temblor` })
  await orden({ orden: 'importar', rutas: [toma] })
  await accion({ accion: 'estabilizar', principal: 1 })
  const { archivo } = await accion({ accion: 'exportar', nombre: 'Estabilizado', carpeta: salida, formato: 'mp4' })
  const [antes, despues] = [temblor(toma), temblor(archivo)]
  seguro(despues < antes * 0.4, `Tiembla ${antes.toFixed(2)} y queda ${despues.toFixed(2)}`)
  return `de ${antes.toFixed(2)} a ${despues.toFixed(2)}`
})
await prueba('Quitar el fondo de una foto', async () => {
  await orden({ orden: 'nuevo', nombre: `${nombre} · fondo` })
  await orden({ orden: 'importar', rutas: [resolve(medios, 'Foto Ñandú.png')] })
  await accion({ accion: 'quitarFondo', principal: 1 })
})
await prueba('Narrar con una voz del sistema', async () => {
  const { voces } = await accion({ accion: 'voces' })
  seguro(voces.length > 0, 'No hay voces')
  await accion({ accion: 'narrar', texto: 'Hola, esto es una prueba.', en: 0 })
  return `${voces.length} voces`
})

const montaje = `${nombre} · montaje`
await prueba('Un video con textos y piezas animadas encima', async () => {
  await orden({ orden: 'nuevo', nombre: montaje })
  await orden({ orden: 'importar', rutas: [resolve(medios, 'toma.mp4')] })
  await pulsar('Gráficos')
  const pieza = await hasta(`(() => { const f = [...document.querySelectorAll('aside button, section button, .library button')].filter((b) => b.querySelector('canvas, img, video') && b.getClientRects().length)[3]; f?.click(); return f?.getAttribute('aria-label') || f?.textContent?.trim() || Boolean(f) })()`, 30, 'No salen las piezas')
  await captura('5-pieza')
  return pieza
})
await prueba('Subtítulos automáticos (baja el modelo de voz)', async () => {
  await pulsar('Subtítulos')
  // Lo que se dicen la ventana y la aplicación mientras lo baja: sirve para entender un fallo.
  await evaluar(`(() => {
    const avisos = (window.avisos = [])
    const inicio = Date.now()
    const anotar = (quien, texto) => avisos.push((Date.now() - inicio) + ' ms ' + quien + ' ' + texto.slice(0, 200))
    const enviar = WebSocket.prototype.send
    let oido = false
    WebSocket.prototype.send = function (texto) {
      if (/peechModel/.test(texto)) anotar('pide', texto)
      if (!oido) this.addEventListener('message', (e) => /"(reply|notice)"/.test(e.data) && anotar('responde', e.data))
      oido = true
      return enviar.call(this, texto)
    }
    return true
  })()`)
  // El botón de bajarlo sale un momento después de abrir el módulo; si el modelo ya está, no sale.
  // Se busca por su explicación: en otros sitios hay más botones «Descargar (… MB)».
  await evaluar(`window.botonDelModelo = () => [...document.querySelectorAll('button')].find((b) => /^\\s*Descarga(r \\(|ndo)/.test(b.textContent) && /modelo de voz/.test(b.parentElement.textContent)); true`)
  await hasta(
    `(() => {
      const b = window.botonDelModelo()
      if (!b) return false
      const otros = [...document.querySelectorAll('button')].filter((o) => o !== b && /^\\s*Descargar \\(/.test(o.textContent)).map((o) => o.textContent.trim() + (o.getClientRects().length ? '' : ' (oculto)'))
      window.avisos.push('se pulsa ' + b.textContent.trim() + (b.disabled ? ' (apagado)' : '') + (otros.length ? '; también hay ' + otros.join(', ') : ''))
      b.click()
      return true
    })()`,
    12,
    '',
  ).catch(() => console.log('       El modelo de voz ya estaba'))
  await espera(1000)
  // Si el botón vuelve a poder pulsarse, la descarga falló: se dice con qué aviso, sin esperar más.
  const fin = await hasta(
    `(() => {
      const b = window.botonDelModelo()
      return !b ? 'listo' : b.disabled ? '' : 'falló: ' + (window.avisos.join(' | ') || 'sin aviso')
    })()`,
    240,
    'El modelo no terminó de bajar',
  )
  seguro(fin === 'listo', `La descarga del modelo ${fin}`)
  const { palabras } = await accion({ accion: 'transcribir', idioma: 'es' })
  seguro(palabras.length > 2, `Solo oyó ${palabras.length} palabras`)
  const { subtitulos } = await accion({ accion: 'subtitulos', idioma: 'es', estilo: 'viral' })
  await orden({ orden: 'ir', en: 1.5 })
  await captura('6-subtitulos')
  return `${subtitulos} puestos: ${palabras.map((p) => p.texto ?? p.text).join(' ').slice(0, 90)}`
})

const formatos = [
  ['MP4 (H.264)', { formato: 'mp4' }, { video: 'h264', audio: 'aac' }],
  ['Reels vertical', { preajuste: 'reels' }, { video: 'h264', audio: 'aac', ancho: 1080, alto: 1920 }],
  ['MP4 (H.265) a -14 LUFS', { formato: 'mp4', codec: 'hevc', sonoridad: -14 }, { video: 'hevc', audio: 'aac' }],
  ['WebM (VP9)', { formato: 'webm', ancho: 640, alto: 360 }, { video: 'vp9', audio: 'opus' }],
  ['ProRes transparente', { preajuste: 'proresAlfa', ancho: 640, alto: 360 }, { video: 'prores' }],
  ['GIF', { formato: 'gif', ancho: 480, alto: 270 }, { video: 'gif' }],
  ['Solo audio MP3', { preajuste: 'audio' }, { audio: 'mp3' }],
]
for (const [que, datos, debe] of formatos)
  await prueba(`Exportar: ${que}`, async () => {
    const antes = Date.now()
    const hecho = await accion({ accion: 'exportar', nombre: que.replace(/[^\p{L}\d ]/gu, ''), carpeta: salida, tramo: [0, 3], ...datos })
    seguro(existsSync(hecho.archivo), `No está ${hecho.archivo}`)
    const { video, audio, segundos } = sondear(hecho.archivo)
    seguro(!debe.video || video?.codec_name === debe.video, `El video es ${video?.codec_name}`)
    seguro(!debe.audio || audio?.codec_name === debe.audio, `El audio es ${audio?.codec_name}`)
    seguro(!debe.ancho || (video.width === debe.ancho && video.height === debe.alto), `Mide ${video?.width}×${video?.height}`)
    seguro(Math.abs(segundos - 3) < 0.25, `Dura ${segundos} s`)
    return `${video ? `${video.width}×${video.height} ${video.pix_fmt} · ` : ''}${Math.round(statSync(hecho.archivo).size / 1024)} KB en ${((Date.now() - antes) / 1000).toFixed(1)} s`
  })

if (!enPestana) await prueba('Módulo «Código»: monta un video escrito en código', async () => {
  await pulsar('Código')
  // Por su explicación: «Ver» a secas se llaman también otros botones.
  await pulsar('Montarlo y verlo')
  const dice = await hasta(`(() => { const t = document.body.innerText; return /\\d+ capas? · [\\d.,]+ s/.exec(t)?.[0] })()`, 200, 'El código no se montó')
  await orden({ orden: 'ir', en: 1 })
  await captura('7-codigo')
  return dice
})
await prueba('Guardar, cerrar y volver a abrir el video', async () => {
  await orden({ orden: 'guardar' })
  const lista = await orden({ orden: 'proyectos' })
  const suyo = lista.find((p) => p.nombre === montaje)
  seguro(suyo, 'No está en «Tus videos»')
  await orden({ orden: 'abrir', id: suyo.id })
  const { proyecto, segundos } = await orden({ orden: 'estado' })
  seguro(proyecto === montaje && segundos > 3, `Se abrió «${proyecto}», de ${segundos} s`)
  return `${segundos} s`
})
await prueba('Una plantilla se abre y se exporta con sus piezas', async () => {
  await recargar()
  const cual = await hasta(`(() => { const b = [...document.querySelectorAll('button.ready-card')][2]; b?.click(); return b?.getAttribute('aria-label') })()`, 40, 'No salen las plantillas')
  await hasta(`window.primecut.orden({ orden: 'estado' }).then((e) => e.pantalla === 'editor' && e.segundos > 1)`, 60, 'La plantilla no se abrió')
  await orden({ orden: 'ir', en: 1.5 })
  await captura('8-plantilla')
  const hecho = await accion({ accion: 'exportar', nombre: 'Plantilla', carpeta: salida, tramo: [0, 3], formato: 'mp4' })
  const { video } = sondear(hecho.archivo)
  return `${cual} · ${video.width}×${video.height}`
})
await prueba('Sin errores en la interfaz', () => seguro(errores.length === 0, errores.slice(0, 3).join(' | ')))

const mal = filas.filter((f) => !f.bien)
writeFileSync(join(capturas, 'resultados.txt'), filas.map((f) => `${f.bien ? 'bien ' : 'FALLA'}  ${f.que}${f.dice ? ` · ${f.dice}` : ''}`).join('\n') + '\n')
console.log(`${filas.length - mal.length} de ${filas.length} bien · ${readdirSync(salida).length} archivos exportados`)
ws.close()
process.exit(mal.length ? 1 : 0)
