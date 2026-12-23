/**
 * Dibuja las capas HTML (ver model/htmllayer.ts). Las que traen guion van por media/htmlguion.ts, que da el XHTML de
 * cada cuadro; lo demás es igual. Una vez por cada HTML sin guion: se abre en un marco escondido y sin guiones,
 * se marcan los elementos animados con su retraso, se incrustan sus imágenes y las letras del catálogo, y se guarda
 * como XHTML. Cada cuadro es ese XHTML dentro de un SVG con las animaciones congeladas en su instante, convertido en
 * imagen. Como la imagen llega un poco después, el dibujo usa la última que haya y avisa: al exportar se espera a la
 * buena (ver `faltanHtml` en player.ts y `completo` en titles.ts).
 */
import type { Size } from '../model/compose'
import type { Title } from '../model/title'
import { tieneGuion } from '../model/htmlguion'
import { CAPA_HTML, EJEMPLO_HTML, estiloEnInstante, familiasDeHtml, htmlSeMueve, idDeFamilia, limpiarHtml, marcoHtml, pesosDeHtml, retrasos, type Animado } from '../model/htmllayer'
import { alVolverGrafica, cambiosDeGrafica } from './grafica.ts'
import { cuadroConGuion, documentoGuion } from './htmlguion'
import { stored } from './stored'

type G = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D

interface Preparado {
  /** El documento en XHTML, con MARCA donde va el CSS del instante. */
  plantilla: string
  animados: Animado[]
  ancho: number
  alto: number
  mueve: boolean
  /** Con guion: el documento del marco con reloj (media/htmlguion.ts) y su clave; cada cuadro lo da el marco. */
  guion?: { documento: string; clave: string }
}

/** El primer fallo del guion de cada HTML: el cuadro se pinta y el aviso va encima. */
const fallosGuion = new Map<string, string>()

const MARCA = '/*primecut-instante*/'
const LETRAS = 'https://cdn.jsdelivr.net/fontsource/fonts'
/** Cuántos cuadros se guardan entre todas las capas HTML. */
const GUARDADOS = 48

const preparados = new Map<string, Promise<Preparado | undefined>>()
const hechos = new Map<string, Preparado>()
const cuadros = new Map<string, ImageBitmap>()
const ultimos = new Map<string, ImageBitmap>()
const enCurso = new Map<string, Promise<void>>()
const errores = new Map<string, string>()
/** Cuántas veces seguidas falló el cuadro de una capa: una espera larga en un equipo ocupado se repite, no se da por rota. */
const tropiezos = new Map<string, number>()
const TROPIEZOS = 2
const oyentes = new Set<() => void>()
let faltan = 0

alVolverGrafica(() => {
  cuadros.clear()
  ultimos.clear()
  tropiezos.clear()
  fallosGuion.clear()
  // Lo que falló al pintar pudo ser por la gráfica: se intenta otra vez. Lo que no se pudo preparar sigue igual.
  for (const clave of [...errores.keys()]) if (!preparados.has(clave)) errores.delete(clave)
  avisarPrimero()
})

/** Cuántas veces se pidió un cuadro que aún no estaba: si sube durante un dibujo, ese dibujo está incompleto. */
export const faltanHtml = (): number => faltan

/** Avisa cuando llega un cuadro nuevo: lo pintado con el anterior hay que repetirlo. */
export function alCuadroHtml(oyente: () => void): () => void {
  oyentes.add(oyente)
  return () => oyentes.delete(oyente)
}

const primeros = new Set<() => void>()

/**
 * Avisa con la primera imagen de una capa (o con su error): las miniaturas pintadas antes salieron sin ella.
 * No se usa `arrived` de stored.ts: ese rehace la escena del visor y para la reproducción, y con un código
 * nuevo la primera imagen llega reproduciendo.
 */
export function alPrimerCuadroHtml(oyente: () => void): () => void {
  primeros.add(oyente)
  return () => primeros.delete(oyente)
}

function avisarPrimero(): void {
  for (const oyente of oyentes) oyente()
  for (const oyente of primeros) oyente()
}

/** Espera a que terminen los cuadros que se están haciendo. */
export async function esperarHtml(): Promise<void> {
  for (;;) {
    const pendientes = [...enCurso.values(), ...[...preparados].filter(([clave]) => !hechos.has(clave) && !errores.has(clave)).map(([, promesa]) => promesa)]
    if (!pendientes.length) return
    await Promise.allSettled(pendientes)
  }
}

/** Repite el dibujo hasta que no le falte ningún cuadro HTML (para exportar por el motor). */
export async function completo<T>(dibujar: () => T): Promise<T> {
  for (let vuelta = 0; vuelta < 40; vuelta++) {
    const antes = faltan
    const hecho = dibujar()
    if (faltan === antes) return hecho
    await esperarHtml()
  }
  return dibujar()
}

const enBase64 = (bytes: ArrayBuffer): string => {
  const vista = new Uint8Array(bytes)
  let texto = ''
  for (let i = 0; i < vista.length; i += 0x8000) texto += String.fromCharCode(...vista.subarray(i, i + 0x8000))
  return btoa(texto)
}

async function comoDatos(url: string): Promise<string> {
  const respuesta = await fetch(url)
  if (!respuesta.ok) throw new Error(`${respuesta.status}`)
  const tipo = respuesta.headers.get('content-type') ?? 'application/octet-stream'
  return `data:${tipo};base64,${enBase64(await respuesta.arrayBuffer())}`
}

const letras = new Map<string, Promise<string>>()

/** El @font-face de una familia del catálogo libre, con la letra dentro; vacío si no está (se queda la del sistema). */
function letra(familia: string, peso: number): Promise<string> {
  const clave = `${familia}:${peso}`
  let hecha = letras.get(clave)
  if (!hecha) {
    const id = idDeFamilia(familia)
    hecha = stored(`${LETRAS}/${id}@latest/latin-${peso}-normal.woff2`, 'la letra')
      .then((r) => r.arrayBuffer())
      .then((bytes) => `@font-face{font-family:"${familia.replace(/"/g, '')}";font-weight:${peso};font-style:normal;src:url(data:font/woff2;base64,${enBase64(bytes)}) format("woff2");}`)
      .catch(() => '')
    letras.set(clave, hecha)
  }
  return hecha
}

/** Las letras que pide el HTML: las del catálogo se incrustan; las instaladas en el equipo ya se ven. */
async function letrasDe(codigo: string): Promise<string> {
  const familias = familiasDeHtml(codigo).slice(0, 6)
  const pesos = pesosDeHtml(codigo)
  const caras = await Promise.all(familias.flatMap((familia) => pesos.map((peso) => letra(familia, peso))))
  return caras.join('')
}

function documento(html: string, ancho: number, alto: number): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;width:${ancho}px;height:${alto}px;overflow:hidden;background:transparent}body{position:relative}</style></head><body>${html}</body></html>`
}

/** Abre el HTML sin guiones, lo mide y lo deja listo para pintar cualquier instante. */
async function preparar(codigo: string, ancho: number, alto: number): Promise<Preparado> {
  if (tieneGuion(codigo)) {
    const documento = await documentoGuion(codigo, ancho, alto, await letrasDe(codigo), comoDatos)
    return { plantilla: '', animados: [], ancho, alto, mueve: true, guion: { documento, clave: `${ancho}x${alto}|${codigo}` } }
  }
  const { html } = limpiarHtml(codigo)
  const marco = document.createElement('iframe')
  // Sin «allow-scripts»: aunque quedara algún guion, no se ejecuta.
  marco.setAttribute('sandbox', 'allow-same-origin')
  marco.setAttribute('aria-hidden', 'true')
  marco.tabIndex = -1
  marco.style.cssText = `position:fixed;left:-${ancho + 200}px;top:0;width:${ancho}px;height:${alto}px;border:0;opacity:0;pointer-events:none`
  const cargado = new Promise<void>((resolve) => marco.addEventListener('load', () => resolve(), { once: true }))
  marco.srcdoc = documento(html, ancho, alto)
  document.body.append(marco)
  try {
    await cargado
    const doc = marco.contentDocument
    const vista = marco.contentWindow
    if (!doc || !vista) throw new Error('No se pudo abrir el HTML.')
    // Las imágenes por dirección no se cargan dentro del SVG: van dentro.
    await Promise.all(
      [...doc.querySelectorAll('img[src]')].map(async (img) => {
        const src = img.getAttribute('src') ?? ''
        if (!src || src.startsWith('data:')) return
        try {
          img.setAttribute('src', await comoDatos(new URL(src, location.href).href))
        } catch {
          // Sin acceso a esa imagen: se quita para que no deje un icono roto.
          img.removeAttribute('src')
        }
      }),
    )
    const animados: Animado[] = []
    let indice = 0
    for (const el of [doc.body, ...doc.body.querySelectorAll('*')]) {
      const propio = vista.getComputedStyle(el)
      const antes = vista.getComputedStyle(el, '::before')
      const despues = vista.getComputedStyle(el, '::after')
      const lista: Animado[] = []
      if (propio.animationName && propio.animationName !== 'none') lista.push({ indice, retrasos: retrasos(propio.animationDelay) })
      if (antes.animationName && antes.animationName !== 'none') lista.push({ indice, pseudo: '::before', retrasos: retrasos(antes.animationDelay) })
      if (despues.animationName && despues.animationName !== 'none') lista.push({ indice, pseudo: '::after', retrasos: retrasos(despues.animationDelay) })
      if (!lista.length) continue
      el.setAttribute('data-pc', String(indice))
      animados.push(...lista)
      indice++
    }
    const fuentes = doc.createElement('style')
    fuentes.textContent = await letrasDe(codigo)
    doc.head.prepend(fuentes)
    const instante = doc.createElement('style')
    instante.textContent = MARCA
    doc.head.append(instante)
    const plantilla = new XMLSerializer().serializeToString(doc.documentElement)
    return { plantilla, animados, ancho, alto, mueve: htmlSeMueve(codigo) }
  } finally {
    marco.remove()
  }
}

function preparado(codigo: string, ancho: number, alto: number): Preparado | undefined {
  const clave = `${ancho}x${alto}|${codigo}`
  const listo = hechos.get(clave)
  if (listo) return listo
  if (!preparados.has(clave)) {
    preparados.set(
      clave,
      preparar(codigo, ancho, alto).then(
        (hecho) => {
          hechos.set(clave, hecho)
          // Quien la pidió vuelve a dibujar: ahora ya se puede encargar el cuadro.
          for (const oyente of oyentes) oyente()
          return hecho
        },
        (error: unknown) => {
          // Queda apuntado: la capa enseña el aviso en vez de quedarse en blanco.
          errores.set(clave, error instanceof Error ? error.message : String(error))
          avisarPrimero()
          return undefined
        },
      ),
    )
  }
  return undefined
}

function guardar(clave: string, imagen: ImageBitmap): void {
  cuadros.set(clave, imagen)
  while (cuadros.size > GUARDADOS) {
    const [vieja, bitmap] = cuadros.entries().next().value!
    cuadros.delete(vieja)
    // Puede ser la última de su capa: esa se queda hasta que llegue otra.
    if (![...ultimos.values()].includes(bitmap)) setTimeout(() => bitmap.close())
  }
}

/** Abre la imagen. Si la gráfica se cae mientras tanto puede no contestar nunca: se vuelve a pedir en vez de esperar sin fin. */
async function abierta(src: string, ancho: number, alto: number): Promise<HTMLImageElement> {
  for (let intento = 0; intento < 3; intento++) {
    const imagen = new Image(ancho, alto)
    imagen.src = src
    let reloj = 0
    const tarde = new Promise<false>((resolve) => (reloj = window.setTimeout(() => resolve(false), 8000)))
    const lista = await Promise.race([imagen.decode().then(() => true), tarde]).finally(() => clearTimeout(reloj))
    if (lista) return imagen
  }
  throw new Error('la imagen del cuadro no se pudo abrir.')
}

async function pintar(hecho: Preparado, t: number, ancho: number, alto: number): Promise<ImageBitmap> {
  const guion = hecho.guion
  const xhtml = guion
    ? await cuadroConGuion(guion.clave, guion.documento, hecho.ancho, hecho.alto, t, (texto) => {
        if (fallosGuion.has(guion.clave)) return
        fallosGuion.set(guion.clave, texto)
        for (const oyente of oyentes) oyente()
      })
    : hecho.plantilla.replace(MARCA, estiloEnInstante(hecho.animados, t))
  if (!xhtml) throw new Error('el guion no devolvió el cuadro.')
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${hecho.ancho} ${hecho.alto}">` +
    `<foreignObject x="0" y="0" width="${hecho.ancho}" height="${hecho.alto}">${xhtml}</foreignObject></svg>`
  const imagen = await abierta(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, ancho, alto)
  // Por un lienzo propio y no con createImageBitmap: Chrome marca esa como ajena (no se podría exportar ni medir).
  const lienzo = new OffscreenCanvas(ancho, alto)
  lienzo.getContext('2d')!.drawImage(imagen, 0, 0, ancho, alto)
  return lienzo.transferToImageBitmap()
}

/** Hasta este ancho es una miniatura. */
const MINIATURA = 320
let fila: Promise<unknown> = Promise.resolve()
/** Las miniaturas con guion, de una en una: todas a la vez (cada una avanza su guion entero) llegaban a apagar la gráfica. */
function enFila<T>(hacer: () => Promise<T>): Promise<T> {
  const hecho = fila.then(hacer)
  fila = hecho.catch(() => undefined)
  return hecho
}

/** Las capas que tienen un cuadro haciéndose, y el último instante que se pidió mientras tanto. */
const ocupadas = new Set<string>()
const siguientes = new Map<string, () => void>()

/**
 * El cuadro de ese instante si ya está; si no, lo encarga. Un cuadro a la vez por capa: al reproducir se pide uno nuevo
 * en cada refresco y, si se encargaran todos, se amontonarían y cada uno llegaría más tarde que el anterior (el visor se
 * quedaba en los primeros). Lo pedido mientras tanto espera, y solo el último.
 */
function cuadro(capa: string, hecho: Preparado, t: number, ancho: number, alto: number): ImageBitmap | undefined {
  const instante = hecho.mueve ? Math.round(t * 1000) / 1000 : 0
  const clave = `${capa}@${instante}`
  const listo = cuadros.get(clave)
  if (listo) return listo
  if (enCurso.has(clave)) return undefined
  if (ocupadas.has(capa)) {
    siguientes.set(capa, () => void cuadro(capa, hecho, t, ancho, alto))
    return undefined
  }
  const primero = !ultimos.has(capa)
  ocupadas.add(capa)
  const hacer = () => pintar(hecho, instante, ancho, alto)
  const grafica = cambiosDeGrafica()
  enCurso.set(
    clave,
    (hecho.guion && ancho <= MINIATURA ? enFila(hacer) : hacer())
      .then((imagen) => {
        // La gráfica se apagó mientras se hacía: puede haber salido vacía, se pide otra vez.
        if (cambiosDeGrafica() !== grafica) return avisarPrimero()
        guardar(clave, imagen)
        tropiezos.delete(capa)
        const anterior = ultimos.get(capa)
        ultimos.set(capa, imagen)
        if (anterior && anterior !== imagen && ![...cuadros.values()].includes(anterior)) setTimeout(() => anterior.close())
        // La primera imagen de una capa también cambia las miniaturas del catálogo.
        if (primero) avisarPrimero()
        else for (const oyente of oyentes) oyente()
      })
      .catch((error: unknown) => {
        const veces = (tropiezos.get(capa) ?? 0) + 1
        tropiezos.set(capa, veces)
        if (veces >= TROPIEZOS) errores.set(capa, error instanceof Error ? error.message : String(error))
        // Con error o sin él, se vuelve a dibujar: si aún le queda un intento, se pide otra vez.
        avisarPrimero()
      })
      .finally(() => {
        enCurso.delete(clave)
        ocupadas.delete(capa)
        // El siguiente se encarga antes de que acabe esta promesa: quien espera (esperarHtml) ya lo ve en curso.
        const siguiente = siguientes.get(capa)
        siguientes.delete(capa)
        siguiente?.()
      }),
  )
  return undefined
}

/** Un aviso pequeño sobre la capa cuando el HTML no se puede pintar. */
function aviso(g: G, size: Size, mensaje: string): void {
  g.save()
  g.setTransform(1, 0, 0, 1, 0, 0)
  const alto = Math.max(22, Math.round(size.height / 38))
  g.font = `600 ${alto * 0.52}px "Inter Variable", Inter, "Segoe UI", sans-serif`
  g.textBaseline = 'middle'
  const texto = `Capa HTML: ${mensaje}`
  const ancho = Math.min(size.width - 24, g.measureText(texto).width + alto * 0.7)
  g.fillStyle = 'rgba(120, 12, 22, 0.82)'
  g.beginPath()
  g.roundRect(12, 12, ancho, alto, alto / 2)
  g.fill()
  g.fillStyle = '#ffffff'
  g.fillText(texto, 12 + alto * 0.35, 12 + alto / 2)
  g.restore()
}

/**
 * Pinta la capa HTML en el cuadro. El HTML ocupa el cuadro entero (escrito para 1080 de alto); x e y lo mueven y
 * «tamaño» lo escala desde el centro, como las demás piezas.
 */
export function dibujarHtml(g: G, title: Title, size: Size, t: number): void {
  const graphic = title.graphic
  if (!graphic || graphic.kind !== CAPA_HTML) return
  const codigo = typeof graphic.code === 'string' && graphic.code.trim() ? graphic.code : EJEMPLO_HTML
  const marco = marcoHtml(size.width, size.height)
  const factor = typeof graphic.size === 'number' && Number.isFinite(graphic.size) && graphic.size > 0 ? graphic.size : 1
  const ancho = Math.max(1, Math.round(size.width * factor))
  const alto = Math.max(1, Math.round(size.height * factor))
  const base = `${marco.ancho}x${marco.alto}|${codigo}`
  const capa = `${ancho}x${alto}|${base}`
  const error = errores.get(base) ?? errores.get(capa)
  if (error) return aviso(g, size, error)
  const hecho = preparado(codigo, marco.ancho, marco.alto)
  const imagen = hecho ? cuadro(capa, hecho, t, ancho, alto) : undefined
  const pintada = imagen ?? ultimos.get(capa)
  if (!imagen) faltan++
  if (!pintada) return
  const cx = size.width / 2 + (title.x - 0.5) * size.width
  const cy = size.height / 2 + (title.y - 0.5) * size.height
  g.drawImage(pintada, cx - ancho / 2, cy - alto / 2, ancho, alto)
  const fallo = fallosGuion.get(base)
  if (fallo) aviso(g, size, `el guion falló: ${fallo}`)
}
