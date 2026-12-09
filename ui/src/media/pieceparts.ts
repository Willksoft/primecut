/**
 * Qué partes tiene una pieza y cuál se atiende en cada pincelada. La lista sale de dibujarla
 * una vez entera a lo largo de su duración; el número de cada parte es el orden en que aparece.
 */
import { kitKind } from '../model/kit'
import type { Size } from '../model/compose'
import type { Graphic } from '../model/graphics'
import type { Title } from '../model/title'
import type { Handler, Method } from './parts'

type Draw = (g: OffscreenCanvasRenderingContext2D, title: Title, size: Size, t: number) => void

export interface Part {
  id: number
  kind: 'texto' | 'relleno' | 'linea' | 'imagen'
  /** Lo que se lee en la lista. */
  name: string
  /** Su color, si es uno liso. */
  color: string | null
  /** Segundos en los que se pinta, el mejor primero: para enseñarla. */
  times: number[]
}

export interface Scan {
  sites: Map<string, number>
  parts: Part[]
  /** Textos que la pieza trae por dentro y no salen de los suyos de arriba. */
  texts: string[]
}

const KINDS: Record<Method, Part['kind']> = { fill: 'relleno', fillRect: 'relleno', stroke: 'linea', strokeRect: 'linea', fillText: 'texto', strokeText: 'texto', drawImage: 'imagen' }
const NAMES: Record<Part['kind'], string> = { texto: 'Texto', relleno: 'Relleno', linea: 'Línea', imagen: 'Imagen' }

export const parted = (graphic: Graphic): boolean =>
  Boolean(graphic.only?.length || graphic.hide?.length || (graphic.tones && Object.keys(graphic.tones).length) || (graphic.words && Object.keys(graphic.words).length))

const hex = (style: string | null): string | null => {
  if (!style) return null
  if (style.startsWith('#')) return style
  const [r, g, b] = style.slice(style.indexOf('(') + 1).split(',').map(Number)
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
}

const scans = new Map<string, Scan>()
/** Mientras se está haciendo la lista, quién recibe las pinceladas. */
export let collector: Handler | null = null

/** Dibuja con otro atendiendo las pinceladas (para pasar las partes a capas nativas). */
export function observe(handler: Handler, draw: () => void): void {
  collector = handler
  try {
    draw()
  } finally {
    collector = null
  }
}

const keyOf = (title: Title) => {
  const g = title.graphic!
  return JSON.stringify([g.kind, title.text, g.second, g.value, g.style, g.icon, g.app, g.interval, g.font, g.images?.length])
}

/** La pieza entera, sin nada ocultado ni cambiado. */
export const whole = (title: Title): Title => ({
  ...title,
  graphic: { ...title.graphic!, only: undefined, hide: undefined, tones: undefined, words: undefined, back: undefined },
})

export function scanParts(title: Title, draw: Draw): Scan {
  const key = keyOf(title)
  const known = scans.get(key)
  if (known) return known
  const sites = new Map<string, number>()
  const parts: Part[] = []
  const seen: number[][] = []
  const texts = new Set<string>()
  /** Las que escriben letra a letra: lo juntado en el instante que se mira. */
  const spelled = new Map<number, { at: number; so: string }>()
  const own = `${title.text}\n${title.graphic!.second ?? ''}`.toLowerCase()
  const long = kitKind(title.graphic!.kind)?.seconds ?? 5
  let now = 0
  collector = {
    paint: (site, method, style, text) => {
      let id = sites.get(site)
      if (id === undefined) {
        sites.set(site, (id = parts.length))
        const kind = KINDS[method]
        parts.push({ id, kind, name: kind === 'texto' ? `«${text!.slice(0, 22)}»` : `${NAMES[kind]} ${id + 1}`, color: hex(style), times: [] })
        seen.push([])
      }
      seen[id].push(now)
      // El nombre de un texto es la versión más larga que llega a escribir.
      if (text !== null && parts[id].kind === 'texto') {
        let shown = text
        if (text.length === 1) {
          const run = spelled.get(id)
          const so = run?.at === now ? run.so + text : text
          spelled.set(id, { at: now, so })
          shown = so
        }
        if (shown.length + 2 > parts[id].name.length) parts[id].name = `«${shown.slice(0, 22)}»`
      }
      if (text !== null && text.trim().length > 1 && /\p{L}/u.test(text) && !own.includes(text.trim().toLowerCase()) && texts.size < 40) texts.add(text)
      return {}
    },
    word: (text) => text,
  }
  try {
    const plain = whole(title)
    // En vertical y en apaisado: algunas piezas pintan cosas distintas según la forma del cuadro.
    for (const size of [{ width: 360, height: 640 }, { width: 640, height: 360 }]) {
      const g = new OffscreenCanvas(size.width, size.height).getContext('2d')!
      // Las que pintan miles de cosas se miran en menos instantes: si no, la lista tardaría segundos.
      let step = 1
      for (let n = 0; n <= 48; n += step) {
        now = n < 4 ? n * 0.06 : ((n - 3) / 45) * long * 1.1
        g.clearRect(0, 0, size.width, size.height)
        const started = performance.now()
        draw(g, plain, size, now)
        if (n >= 8 && performance.now() - started > 25) step = 5
      }
    }
  } finally {
    collector = null
  }
  for (const part of parts) {
    const times = [...new Set(seen[part.id])].sort((a, b) => a - b)
    part.times = [0.7, 0.45, 0.92, 0.2, 0.05].map((q) => times[Math.floor((times.length - 1) * q)] ?? 0)
  }
  // Lo que se va escribiendo letra a letra deja trozos: sobran los que están dentro de otro.
  const all = [...texts]
  const scan: Scan = { sites, parts, texts: all.filter((t) => !all.some((o) => o !== t && o.startsWith(t))).slice(0, 12) }
  if (scans.size > 80) scans.clear()
  scans.set(key, scan)
  return scan
}

/** Qué hacer con cada pincelada de esta pieza, según lo que se haya ocultado o cambiado. */
export function chooser(title: Title, draw: Draw): Handler {
  const graphic = title.graphic!
  const { sites } = scanParts(title, draw)
  const only = graphic.only?.length ? new Set(graphic.only) : null
  const hide = new Set(graphic.hide)
  return {
    paint: (site) => {
      const id = sites.get(site)
      if (id === undefined) return { skip: Boolean(only) }
      if (hide.has(id) || (only && !only.has(id))) return { skip: true }
      return { color: graphic.tones?.[id] }
    },
    word: (text) => graphic.words?.[text] ?? text,
  }
}
