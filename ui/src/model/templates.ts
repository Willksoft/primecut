/**
 * Plantillas para empezar sin partir de cero, con los degradados y los botones: cada texto, forma,
 * foto y botón es una capa con su nombre, para cambiarlo por lo propio.
 */
import type { Item } from './connected.ts'
import { ADJUSTMENT } from './fx.ts'
import { graphicTitle } from './graphics.ts'
import type { Bezier, Keyframe } from './keyframes.ts'
import { key, layer, shape, text } from './layered.ts'
import { dressed, MATERIAL_PRESETS } from './material-presets.ts'
import type { MotionPlan } from './motionplans.ts'
import type { Mask } from './mask.ts'
import { newClip } from './timeline.ts'
import type { Title } from './title.ts'

const GLIDE: Bezier = [0.16, 1, 0.3, 1]
const BACK: Bezier = [0.34, 1.45, 0.64, 1]
const INTER = 'web:inter:latin:500-600:Inter'
const WHITE = '#ffffff'
const SOFT = '#d9dbe4'

/** Cómo entra una capa: desde abajo, creciendo, desde un lado o solo apareciendo. */
type Entry = 'sube' | 'crece' | 'lado' | 'aparece' | 'quieta'

function entrance(how: Entry, wait: number): Keyframe[] {
  if (how === 'quieta') return []
  const from: Partial<Keyframe> = how === 'sube' ? { y: 0.07 } : how === 'crece' ? { zoom: 0.4 } : how === 'lado' ? { x: -0.12 } : {}
  const first = { ...key(wait, { ...from, opacity: 0 }), curve: how === 'crece' ? BACK : GLIDE }
  return [first, key(wait + 0.6, {})]
}

/** Va apilando las capas: cada una encima de las que coinciden con ella en el tiempo. */
function stage() {
  const items: Item[] = []
  const put = (name: string, title: Title, from: number, to: number, how: Entry = 'sube', wait = 0, more: Partial<Item> = {}) => {
    const lane = 1 + Math.max(0, ...items.filter((i) => i.at < to - 0.001 && i.at + i.to > from + 0.001).map((i) => i.lane))
    const keys = entrance(how, wait)
    items.push({ ...layer(name, title, from, to, lane, keys.length ? { keys, keyEase: 'smooth' } : {}), ...more })
  }
  /** Un fondo de degradado que se mueve despacio. */
  const backdrop = (name: string, kind: string, from: number, to: number, style?: string) => {
    const base = graphicTitle(kind, 'own')
    put(name, { ...base, graphic: { ...base.graphic!, speed: 0.6, ...(style ? { style } : {}) } }, from, to, 'quieta')
  }
  /** Un botón del catálogo, con su texto y lo que se le cambie. */
  const button = (name: string, kind: string, words: string, x: number, y: number, size: number, from: number, to: number, change: Partial<NonNullable<Title['graphic']>> = {}) => {
    const base = graphicTitle(kind)
    put(name, { ...base, text: words, x, y, graphic: { ...base.graphic!, size, ...change } }, from, to, 'quieta')
  }
  /** El paso a la escena siguiente: todo se lanza hacia delante, desenfocado, y vuelve en medio segundo. */
  const cut = (at: number, effect = 'a-dolly', tune: Record<string, number> = { zblur: 2, zoom: 2 }) => {
    const lane = 1 + Math.max(0, ...items.filter((i) => i.at < at + 0.249 && i.at + i.to > at - 0.249).map((i) => i.lane))
    items.push({
      ...newClip(ADJUSTMENT, 3600),
      name: `Cambio de escena ${items.filter((i) => i.mediaId === ADJUSTMENT).length + 1}`,
      from: 0,
      to: 0.5,
      at: at - 0.25,
      lane,
      muted: true,
      effects: [{ id: effect, amount: 1, tune, amountKeys: { keys: [[0, 0], [0.25, 1], [0.5, 0]], ease: 'smooth' } }],
    })
  }
  return { items, put, backdrop, button, cut }
}

const words = (value: string, x: number, y: number, size: number, color = WHITE, more: Partial<Title> = {}) => text(value, x, y, size, color, { font: INTER, bold: true, ...more })
const tile = (width: number, height: number, x: number, y: number, material: string, corner = 0.55): Title =>
  dressed(shape({ kind: 'rect', width, height, corner }, x, y, WHITE), MATERIAL_PRESETS.find((p) => p.id === material)!)
const photo = (name: string, width: number, height: number, x: number, y: number, corner: number): Title =>
  shape({ kind: 'rect', width, height, corner, photo: `muestra:${name}` }, x, y, WHITE)

/** Vertical: un lanzamiento en tres escenas, cada una con su degradado. */
export function planLaunch(): MotionPlan {
  const { items, put, backdrop, button, cut } = stage()

  backdrop('Fondo 1', 'bg-g-horizonte', 0, 3.4)
  put('Titular', words('Algo nuevo', 0.5, 0.22, 0.056), 0, 3.4, 'sube', 0.1)
  put('Bajada', words('está por llegar', 0.5, 0.29, 0.034, SOFT, { bold: false }), 0, 3.4, 'sube', 0.35)
  put('Muestra 1', tile(0.14, 0.14, 0.2, 0.52, 'degradado-lima-iris'), 0, 3.4, 'crece', 0.5)
  put('Muestra 2', tile(0.17, 0.17, 0.5, 0.52, 'degradado-orquidea'), 0, 3.4, 'crece', 0.65)
  put('Muestra 3', tile(0.14, 0.14, 0.8, 0.52, 'degradado-saturno'), 0, 3.4, 'crece', 0.8)

  backdrop('Fondo 2', 'bg-g-cupula-azul', 3.4, 6.8)
  put('Promesa', words('Todo en un solo lugar', 0.5, 0.2, 0.032), 3.4, 6.8, 'sube', 0.05)
  const features: [string, string][] = [
    ['Rápido', 'degradado-brasa'],
    ['Sencillo', 'degradado-esmeralda'],
    ['Tuyo', 'degradado-amanecer-rosa'],
  ]
  features.forEach(([label, material], i) => {
    const y = 0.36 + i * 0.13
    const wait = 0.25 + i * 0.18
    put(`Tarjeta ${i + 1}`, shape({ kind: 'rect', width: 0.47, height: 0.105, corner: 0.45 }, 0.5, y, '#ffffff26'), 3.4, 6.8, 'lado', wait)
    put(`Marca ${i + 1}`, tile(0.07, 0.07, 0.19, y, material), 3.4, 6.8, 'lado', wait + 0.05)
    put(`Ventaja ${i + 1}`, words(label, 0.54, y, 0.03), 3.4, 6.8, 'lado', wait + 0.1)
  })

  backdrop('Fondo 3', 'bg-g-brasa', 6.8, 10)
  put('Llamada', words('Pruébalo\nhoy', 0.5, 0.34, 0.075), 6.8, 10, 'crece', 0.05)
  button('Botón', 'btn-generate', 'Empezar ahora', 0.5, 0.58, 1, 7.4, 10)
  put('Dirección', words('tumarca.com', 0.5, 0.72, 0.022, SOFT, { bold: false }), 6.8, 10, 'aparece', 1)
  cut(3.4)
  cut(6.8)

  return {
    ratio: '9:16',
    seconds: 10,
    items,
    sounds: [{ id: 'textin', at: 0.1 }, { id: 'cards', at: 0.5 }, { id: 'whoosh', at: 3.3 }, { id: 'swish', at: 3.65 }, { id: 'whoosh', at: 6.7 }, { id: 'pop', at: 7.4 }],
  }
}

/** 4:5: lo que se puede hacer en una aplicación, enseñado con sus botones. */
export function planButtons(): MotionPlan {
  const { items, put, backdrop, button, cut } = stage()
  const dark = (name: string, from: number, to: number) => put(name, shape({ kind: 'rect', width: 0.82, height: 1.02, corner: 0 }, 0.5, 0.5, '#101014'), from, to, 'quieta')

  dark('Fondo 1', 0, 3)
  put('Titular 1', words('Tu app,\na un toque', 0.5, 0.28, 0.07), 0, 3, 'sube', 0.1)
  button('Barra', 'btn-tabs', '', 0.5, 0.62, 1, 0.5, 3, { second: 'house|Inicio\ncalendar|Reuniones\nbell|Avisos', interval: 0.8 })

  backdrop('Fondo 2', 'bg-g-pico-violeta', 3, 6)
  put('Titular 2', words('Descárgala\nen segundos', 0.5, 0.24, 0.06), 3, 6, 'sube', 0.05)
  button('Descarga', 'btn-download', 'Descargar', 0.5, 0.52, 1, 3.2, 6, { second: 'Listo', interval: 2.8 })

  backdrop('Fondo 3', 'bg-g-aurora-rosa', 6, 9, 'puntos')
  put('Titular 3', words('Únete', 0.5, 0.2, 0.09), 6, 9, 'crece', 0.05)
  button('Crear cuenta', 'btn-click', 'Crear cuenta', 0.5, 0.45, 1, 6.3, 9, { interval: 2.4 })
  button('Redondos', 'btn-round', '', 0.5, 0.7, 0.85, 6.7, 9, { second: 'heart|Me gusta\nsend|Compartir\nbell|Avisos', interval: 0.6, colors: ['#5b2cff', '#ff4fa0', '#ffffff'] })
  cut(3, 'a-moved', { dblur: 3 })
  cut(6, 'a-moved', { dblur: 3 })

  return {
    ratio: '4:5',
    seconds: 9,
    items,
    sounds: [{ id: 'textin', at: 0.1 }, { id: 'select', at: 1.3 }, { id: 'select', at: 2.1 }, { id: 'whoosh', at: 2.9 }, { id: 'result', at: 5.1 }, { id: 'whoosh', at: 5.9 }, { id: 'glowclick', at: 7.35 }],
  }
}

/** Apaisado: un producto con foto dentro de las letras, tres fotos y la oferta. */
export function planProduct(): MotionPlan {
  const { items, put, backdrop, button, cut } = stage()
  const letters: Mask = { shape: 'text', text: 'VERANO', font: 'impact', x: 0.5, y: 0.45, width: 0.82, height: 0.56, turn: 0, feather: 0, round: 0 }

  put('Fondo 1', shape({ kind: 'rect', width: 1.8, height: 1.02, corner: 0 }, 0.5, 0.5, '#0d0e12'), 0, 3, 'quieta')
  put('Foto en las letras', photo('lago-montana', 1.78, 1, 0.5, 0.5, 0), 0, 3, 'crece', 0.1, { mask: letters })
  put('Bajo el título', words('Nueva colección', 0.5, 0.82, 0.045, SOFT, { bold: false }), 0, 3, 'sube', 0.6)

  backdrop('Fondo 2', 'bg-g-capsula', 3, 6)
  put('Titular 2', words('Hecho para salir', 0.5, 0.17, 0.065), 3, 6, 'sube', 0.05)
  const shots: [string, string][] = [
    ['playa-tropical', 'Playa'],
    ['sendero-bosque', 'Bosque'],
    ['calle-cafeterias', 'Ciudad'],
  ]
  shots.forEach(([name, label], i) => {
    const x = 0.22 + i * 0.28
    put(`Foto ${i + 1}`, photo(name, 0.44, 0.44, x, 0.52, 0.4), 3, 6, 'crece', 0.2 + i * 0.15)
    put(`Pie ${i + 1}`, words(label, x, 0.82, 0.038), 3, 6, 'sube', 0.4 + i * 0.15)
  })

  backdrop('Fondo 3', 'bg-g-amanecer-rosa', 6, 9)
  const offer = dressed(words('30 % MENOS', 0.5, 0.38, 0.17, WHITE, { font: 'impact' }), MATERIAL_PRESETS.find((p) => p.id === 'metal-oro')!)
  put('Oferta', offer, 6, 9, 'crece', 0.05)
  put('Condición', words('Solo esta semana', 0.5, 0.55, 0.045, WHITE, { bold: false }), 6, 9, 'sube', 0.45)
  button('Comprar', 'btn-aurora', 'Comprar ahora', 0.5, 0.74, 1, 6.7, 9)
  cut(3)
  cut(6)

  return {
    ratio: '16:9',
    seconds: 9,
    items,
    sounds: [{ id: 'through', at: 0.1 }, { id: 'whoosh', at: 2.9 }, { id: 'cards', at: 3.2 }, { id: 'whoosh', at: 5.9 }, { id: 'hit', at: 6.05 }, { id: 'pop', at: 6.7 }],
  }
}
