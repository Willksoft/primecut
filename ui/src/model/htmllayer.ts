/**
 * Capas HTML: un trozo de HTML y CSS, con animaciones @keyframes, que el visor dibuja cuadro a cuadro. Es la parte
 * de «video con código» de Prime Cut Pro, hecha aquí (sin Remotion ni HyperFrames). Se ve igual en el visor y al
 * exportar porque cada cuadro congela las animaciones en su instante exacto. Sin guion, el HTML se pinta como imagen
 * SVG, que no corre código ni pide nada a internet; con `<script>` (GSAP, anime.js…), corre en un marco aislado con el
 * reloj del video (model/htmlguion.ts). Este archivo no conoce el navegador (lo usan también la consola y las pruebas);
 * el dibujo está en media/htmllayer.ts.
 */
import { guionPermitido, ORIGENES_GUION, tieneGuion } from './htmlguion.ts'

/** El tipo de pieza que dibuja HTML. */
export const CAPA_HTML = 'html'

/** El alto del cuadro en píxeles CSS: el HTML se escribe para 1080 de alto (1920 × 1080, 1080 × 1920…). */
export const ALTO_HTML = 1080

/** Lo más largo que puede ser el HTML de una capa. */
export const LIMITE_HTML = 200_000

/** El ejemplo del catálogo: una tarjeta blanca que entra, con su título y una línea que se dibuja. */
export const EJEMPLO_HTML = `<style>
  .tarjeta {
    position: absolute; left: 50%; top: 50%;
    width: 760px; padding: 64px 72px;
    border-radius: 40px; background: #ffffff;
    box-shadow: 0 30px 80px rgba(17, 19, 18, 0.18);
    font-family: Inter, sans-serif; color: #111312;
    transform: translate(-50%, -50%);
    animation: entrar 0.9s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
  h1 { margin: 0; font-size: 72px; font-weight: 800; letter-spacing: -2px; }
  p { margin: 18px 0 0; font-size: 34px; color: #5b605d; animation: aparecer 0.6s 0.5s ease-out both; }
  .linea {
    height: 8px; margin-top: 36px; border-radius: 8px; background: #c6f432;
    transform-origin: left; animation: dibujar 0.8s 0.8s cubic-bezier(0.6, 0, 0.2, 1) both;
  }
  @keyframes entrar { from { opacity: 0; transform: translate(-50%, -40%) scale(0.94); } }
  @keyframes aparecer { from { opacity: 0; transform: translateY(16px); } }
  @keyframes dibujar { from { transform: scaleX(0); } }
</style>
<div class="tarjeta">
  <h1>Hecho con código</h1>
  <p>HTML y CSS animados, cuadro a cuadro</p>
  <div class="linea"></div>
</div>`

/** Lo que se quita antes de pintar: nada de esto funcionaría en el cuadro, y así nadie cree que sí. */
const FUERA: [RegExp, string][] = [
  [/<(iframe|object|embed|frame|frameset)\b[\s\S]*?(<\/\1\s*>|\/>|$)/gi, 'marcos y objetos incrustados'],
  [/<link\b[^>]*>/gi, 'hojas de estilo externas (<link>): pon el CSS en un <style>'],
  [/(href|src|xlink:href)\s*=\s*("\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi, 'enlaces javascript:'],
]

/**
 * El HTML sin lo que no se puede pintar, y qué se quitó. Los guiones se quedan (corren con el reloj del video, ver
 * model/htmlguion.ts); solo se quitan los `<script src>` que no vienen de un sitio de bibliotecas permitido.
 */
export function limpiarHtml(codigo: string): { html: string; avisos: string[] } {
  let html = codigo
  const avisos = new Set<string>()
  for (const [patron, que] of FUERA) {
    const sin = html.replace(patron, '')
    if (sin !== html) avisos.add(`Se quitaron ${que}: dentro de la capa no cargarían.`)
    html = sin
  }
  html = html.replace(/<script\b([^>]*)>[\s\S]*?(<\/script\s*>|$)/gi, (todo: string, atributos: string) => {
    const src = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(atributos)
    if (!src) return todo
    const url = (src[1] ?? src[2] ?? src[3] ?? '').trim()
    if (guionPermitido(url)) return todo
    avisos.add(`Se quitó el guion ${url}: las bibliotecas se cargan solo por https desde ${ORIGENES_GUION.join(', ')} (se bajan una vez y van dentro).`)
    return ''
  })
  if (/<script\b[^>]*type\s*=\s*["']?module/i.test(html) && /\bimport\b[^;]*["']https?:/i.test(html))
    avisos.add('Un guion «module» no puede importar de internet: carga la biblioteca con un <script src> normal (la versión UMD o .min.js).')
  if (/@import\b/i.test(html)) avisos.add('@import no carga nada dentro de la capa: las letras del catálogo se ponen solas por su nombre en font-family.')
  return { html, avisos: [...avisos] }
}

/** Por qué no vale el HTML, o nada si vale. */
export function revisarHtml(codigo: unknown): string | undefined {
  if (typeof codigo !== 'string' || !codigo.trim()) return 'La capa HTML está vacía: escribe el HTML (y su <style>).'
  if (codigo.length > LIMITE_HTML) return `El HTML es demasiado largo (${codigo.length} caracteres; como mucho ${LIMITE_HTML}). Las imágenes grandes van en capas de foto, no incrustadas.`
  if (!/<[a-z]/i.test(codigo)) return 'Eso no parece HTML: falta alguna etiqueta (<div>, <h1>…).'
  return undefined
}

/** El tamaño en píxeles CSS para el que se escribe el HTML de un cuadro de esas proporciones. */
export function marcoHtml(ancho: number, alto: number): { ancho: number; alto: number } {
  const proporcion = ancho > 0 && alto > 0 ? ancho / alto : 16 / 9
  return { ancho: Math.round(ALTO_HTML * proporcion), alto: ALTO_HTML }
}

/** «0.2s, 300ms» → [0.2, 0.3]. */
export function retrasos(texto: string): number[] {
  return texto
    .split(',')
    .map((parte) => parte.trim())
    .filter(Boolean)
    .map((parte) => {
      const n = Number.parseFloat(parte)
      if (!Number.isFinite(n)) return 0
      return /ms$/i.test(parte) ? n / 1000 : n
    })
}

/** Un elemento animado: su número (atributo data-pc), si es un ::before o ::after, y el retraso de cada animación. */
export interface Animado {
  indice: number
  pseudo?: '::before' | '::after'
  retrasos: number[]
}

const segundos = (n: number) => `${Number(n.toFixed(4))}s`

/**
 * El CSS que congela todas las animaciones en el segundo `t` de la capa: cada una arranca su retraso antes (retraso − t)
 * y queda en pausa. Así el cuadro es el mismo en el visor, al exportar y en cualquier equipo.
 */
export function estiloEnInstante(animados: Animado[], t: number): string {
  const ahora = Math.max(0, t)
  const reglas = animados.map((a) => `[data-pc="${a.indice}"]${a.pseudo ?? ''}{animation-delay:${(a.retrasos.length ? a.retrasos : [0]).map((r) => segundos(r - ahora)).join(',')}!important;animation-play-state:paused!important}`)
  // Las transiciones dependen de cambios que aquí no hay; quietas no estorban.
  return `*,*::before,*::after{transition:none!important;animation-play-state:paused!important}${reglas.join('')}`
}

const GENERICAS = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-monospace', 'ui-rounded', 'emoji', 'math', 'fangsong', 'inherit', 'initial', 'unset', 'revert'])

/** Las familias de letra que pide el CSS (sin las genéricas), en el orden en que aparecen. */
export function familiasDeHtml(codigo: string): string[] {
  const vistas = new Set<string>()
  for (const [, lista] of codigo.matchAll(/font-family\s*:\s*([^;}{]+)/gi)) {
    for (const crudo of lista.split(',')) {
      const nombre = crudo.replace(/!important/i, '').trim().replace(/^["']|["']$/g, '').trim()
      if (nombre && !GENERICAS.has(nombre.toLowerCase())) vistas.add(nombre)
    }
  }
  for (const [, lista] of codigo.matchAll(/\bfont\s*:[^;}{]*?\d+(?:px|pt|em|rem|%)\s*(?:\/\s*[\d.]+\w*\s*)?([^;}{]+)/gi)) {
    for (const crudo of lista.split(',')) {
      const nombre = crudo.trim().replace(/^["']|["']$/g, '').trim()
      if (nombre && !GENERICAS.has(nombre.toLowerCase())) vistas.add(nombre)
    }
  }
  return [...vistas]
}

/** Los grosores que usa el CSS (400 y 700 siempre, para el texto normal y la negrita). */
export function pesosDeHtml(codigo: string): number[] {
  const pesos = new Set([400, 700])
  for (const [, valor] of codigo.matchAll(/font-weight\s*:\s*([a-z0-9]+)/gi)) {
    const n = valor === 'bold' ? 700 : valor === 'normal' ? 400 : Number(valor)
    if (Number.isFinite(n) && n >= 100 && n <= 900) pesos.add(Math.round(n / 100) * 100)
  }
  if (/<(b|strong|h[1-6])\b/i.test(codigo)) pesos.add(700)
  return [...pesos].sort((a, b) => a - b)
}

/** El identificador de una familia en el catálogo libre de letras (Fontsource): «DM Sans» → «dm-sans». */
export function idDeFamilia(familia: string): string {
  return familia
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** ¿Tiene algo que se mueva? Sin animaciones ni guion, todos los cuadros son el mismo. */
export const htmlSeMueve = (codigo: string): boolean => tieneGuion(codigo) || /@keyframes|animation\s*:|animation-name\s*:/i.test(codigo)

/** ¿Es el tipo de una capa HTML? */
export const esCapaHtml = (kind: string | undefined): boolean => kind === CAPA_HTML
