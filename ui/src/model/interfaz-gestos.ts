/**
 * Gestos de interfaz hechos con fotogramas clave normales: el cursor va y hace clic, se toca,
 * se escribe, se desplaza, la cámara se acerca y vuelve, una ventana o un menú se abren y se
 * cierran, un mensaje llega con «escribiendo…», un interruptor cambia y un aviso entra y se va.
 * Todo queda editable en las capas que ya había.
 */
import type { Item } from './connected.ts'
import { colorDe, type InterfazTema } from './interfaz.ts'
import { setKey, type KeyEase } from './keyframes.ts'
import { key, layer } from './layered.ts'
import type { Title } from './title.ts'

export type GestoId = 'clic' | 'toque' | 'escribir' | 'desplazar' | 'acercar' | 'abrir' | 'cerrar' | 'mensaje' | 'interruptor' | 'notificacion'

export const GESTOS: { id: GestoId; nombre: string; nota: string }[] = [
  { id: 'clic', nombre: 'Clic del cursor', nota: 'El cursor va al elemento y hace clic; el elemento cede un poco.' },
  { id: 'toque', nombre: 'Toque en móvil', nota: 'Un círculo de toque late sobre el elemento.' },
  { id: 'escribir', nombre: 'Escribir', nota: 'El texto aparece letra a letra con el cursor de escritura.' },
  { id: 'desplazar', nombre: 'Desplazar', nota: 'La lista o la pantalla se mueve hacia arriba.' },
  { id: 'acercar', nombre: 'Acercar y volver', nota: 'La cámara se acerca al elemento y vuelve a su sitio.' },
  { id: 'abrir', nombre: 'Abrir', nota: 'Una ventana o un menú entra creciendo y apareciendo.' },
  { id: 'cerrar', nombre: 'Cerrar', nota: 'Una ventana o un menú se va encogiendo y apagándose.' },
  { id: 'mensaje', nombre: 'Mensaje con «escribiendo…»', nota: 'Primero se ve escribiendo y después llega la burbuja.' },
  { id: 'interruptor', nombre: 'Cambiar el interruptor', nota: 'La perilla se desliza al otro lado.' },
  { id: 'notificacion', nombre: 'Entrar y salir', nota: 'Un aviso entra desde arriba y se va solo.' },
]

export interface GestoOpciones {
  /** Segundos que dura el gesto (0,2 a 0,5; al acercar y al aviso, algo más). */
  duracion?: number
  /** De dónde sale el cursor: desplazamiento respecto al elemento. */
  desdeX?: number
  desdeY?: number
  /** Cuánto se acerca la cámara (1,12 por defecto). */
  zoom?: number
  /** Cuánto se desplaza la lista, en fracción del alto. */
  distancia?: number
  tema?: InterfazTema
}

const round = (v: number) => Math.round(v * 10000) / 10000
const clamp = (v: number, from: number, to: number) => Math.max(from, Math.min(to, v))

const iconTitle = (name: string, size: number, color: string): Title => ({
  text: '', size, color, box: false, bold: false, align: 'center', x: 0.5, y: 0.5, flat: true,
  graphic: { kind: 'icon', icon: name, colors: [color, '#ffffff', '#111312'], style: 'plano', move: 'quieto', size: size / 0.26 },
})

const textTitle = (text: string, size: number, color: string): Title => ({
  text, size, color, box: false, bold: false, align: 'center', x: 0.5, y: 0.5, flat: true,
})

const shapeTitle = (kind: string, width: number, height: number, color: string, more: Partial<NonNullable<Title['shape']>> = {}): Title => ({
  text: '', size: 0.04, color, box: false, bold: false, align: 'center', x: 0.5, y: 0.5, flat: true,
  shape: { kind, width, height, ...more },
})

/** La capa con una clave más, en segundos desde su principio. */
function withKey(item: Item, at: number, change: Partial<{ x: number; y: number; zoom: number; rotate: number; opacity: number }>, ease: KeyEase = 'smooth'): Item {
  const local = Math.max(0, round(at))
  return { ...item, keys: setKey(item.keys ?? [], local, change, undefined, ease), keyEase: item.keyEase ?? ease }
}

/** Capas del grupo: si una es de un grupo, van todas. */
function groupOf(items: Item[], ids: number[]): Item[] {
  const found = items.filter((i) => ids.includes(i.id))
  const groups = new Set(found.flatMap((i) => (i.group ? [i.group] : [])))
  if (!groups.size) return found
  return items.filter((i) => (i.group && groups.has(i.group)) || ids.includes(i.id))
}

const centreOf = (targets: Item[]): { x: number; y: number } => {
  if (!targets.length) return { x: 0.5, y: 0.5 }
  return {
    x: targets.reduce((sum, i) => sum + (i.title?.x ?? 0.5), 0) / targets.length,
    y: targets.reduce((sum, i) => sum + (i.title?.y ?? 0.5), 0) / targets.length,
  }
}

/** Una capa nueva encima de todo lo que hay. */
const onTop = (items: Item[]): number => Math.max(1, ...items.map((i) => i.lane)) + 1

export interface GestoResultado {
  items: Item[]
  /** Las capas que se añadieron (cursor, toque, escritura, aviso). */
  added: Item[]
}

/**
 * Aplica un gesto a las capas elegidas (o a su grupo). Los segundos son los del video.
 * `at` es cuando empieza el gesto. No toca nada más: devuelve una lista nueva.
 */
export function aplicarGesto(items: Item[], ids: number[], gesto: GestoId, at: number, how: GestoOpciones = {}): GestoResultado {
  const targets = groupOf(items, ids)
  const focus = centreOf(targets)
  const theme = how.tema
  const ink = theme ? colorDe(theme, 'texto') : '#16181d'
  const accent = theme ? colorDe(theme, 'principal') : '#2f6bff'
  const start = Math.max(0, round(at))
  const added: Item[] = []
  let next = items

  if (gesto === 'clic' || gesto === 'toque') {
    const duration = clamp(how.duracion ?? 0.45, 0.2, 1)
    const press = start + duration * 0.62
    if (targets.length) next = next.map((item) => (targets.includes(item) ? withKey(withKey(item, press, { zoom: 0.985 }), press + 0.08, { zoom: 1 }) : item))
    if (gesto === 'clic') {
      const cursor: Item = {
        ...layer('Gesto: cursor', iconTitle('mouse-pointer', 0.032, ink), start, start + duration + 0.15, onTop(next)),
        keys: [key(0, { x: round(how.desdeX ?? -0.07), y: round(how.desdeY ?? 0.05), opacity: 0 }), key(duration * 0.5, { x: 0, y: 0, opacity: 1 }), key(press - start, { zoom: 0.82 }), key(press - start + 0.08, { zoom: 1 }), key(duration + 0.15, { x: 0, y: 0, opacity: 1 })],
        keyEase: 'smooth',
      }
      cursor.title!.x = round(focus.x)
      cursor.title!.y = round(focus.y)
      added.push(cursor)
    } else {
      const ripple: Item = { ...layer('Gesto: toque', shapeTitle('circle', 0.06, 0.06, accent, { fill: false, stroke: 0.004 }), start, start + duration, onTop(next)), keys: [key(0, { zoom: 0.4, opacity: 0.9 }), key(duration, { zoom: 1.5, opacity: 0 })], keyEase: 'smooth' }
      ripple.title!.x = round(focus.x)
      ripple.title!.y = round(focus.y)
      added.push(ripple)
    }
  } else if (gesto === 'escribir') {
    const duration = clamp(how.duracion ?? 0.5, 0.25, 1.4)
    next = next.map((item) => (targets.includes(item) && item.title && !item.title.shape && !item.title.graphic ? { ...item, title: { ...item.title, animIn: 'fade-char', animTime: round(duration) } } : item))
    const text = targets.find((i) => i.title && !i.title.shape && !i.title.graphic)?.title
    if (text) {
      const width = Math.min(0.024, Math.max(0.003, text.size * 0.12))
      const aspect = 16 / 9
      const caretX = text.x + ((text.text.length * text.size * 0.28) / aspect)
      const caret: Item = {
        ...layer('Gesto: cursor de texto', { ...shapeTitle('rect', round(width), round(text.size * 0.95), text.color === '#ffffff' ? ink : text.color, { corner: 0.4 }) }, start, start + duration, onTop(next)),
        keys: [key(0, { opacity: 1 }), key(0.18, { opacity: 0 }), key(0.36, { opacity: 1 }), key(0.54, { opacity: 0 }), key(0.72, { opacity: 1 }), key(duration, { opacity: 0 })],
        keyEase: 'linear',
      }
      caret.title!.x = round(caretX)
      caret.title!.y = round(text.y)
      added.push(caret)
    }
  } else if (gesto === 'desplazar') {
    const duration = clamp(how.duracion ?? 0.42, 0.2, 1)
    const distance = how.distancia ?? -0.12
    next = next.map((item) => (targets.includes(item) ? withKey(withKey(item, 0, { y: 0 }), (start - item.at) + duration, { y: round(distance) }, 'brake') : item))
  } else if (gesto === 'acercar') {
    const duration = clamp(how.duracion ?? 0.8, 0.4, 1.4)
    const zoom = Math.max(1.02, how.zoom ?? 1.12)
    next = next.map((item) => {
      if (!targets.includes(item)) return item
      const title = item.title
      if (!title) return item
      const dx = round((title.x - focus.x) * (zoom - 1))
      const dy = round((title.y - focus.y) * (zoom - 1))
      const local = start - item.at
      return withKey(withKey(withKey(item, 0, { zoom: 1, x: 0, y: 0 }), local + duration * 0.4, { zoom: round(zoom), x: dx, y: dy }, 'brake'), local + duration, { zoom: 1, x: 0, y: 0 }, 'brake')
    })
  } else if (gesto === 'abrir' || gesto === 'cerrar') {
    const duration = clamp(how.duracion ?? 0.4, 0.2, 0.7)
    next = next.map((item) => {
      if (!targets.includes(item)) return item
      const local = start - item.at
      if (gesto === 'abrir') return withKey(withKey(item, local, { zoom: 0.94, y: 0.014, opacity: 0 }), local + duration, { zoom: 1, y: 0, opacity: 1 }, 'back')
      const closed = withKey(withKey(item, local, { zoom: 1, y: 0, opacity: 1 }), local + duration, { zoom: 0.94, y: 0.014, opacity: 0 }, 'smooth')
      return { ...closed, to: round(Math.max(0.2, start + duration - item.at)) }
    })
  } else if (gesto === 'mensaje') {
    const typing: Item = {
      ...layer('Gesto: escribiendo', textTitle('· · ·', 0.04, theme ? colorDe(theme, 'suave') : '#6b7280'), start, start + 0.55, onTop(next)),
      keys: [key(0, { opacity: 0 }), key(0.12, { opacity: 1 }), key(0.42, { opacity: 1 }), key(0.5, { opacity: 0 })],
      keyEase: 'linear',
    }
    typing.title!.x = round(focus.x)
    typing.title!.y = round(focus.y)
    added.push(typing)
    const opens = start + 0.45
    next = next.map((item) => {
      if (!targets.includes(item)) return item
      const local = opens - item.at
      return withKey(withKey(item, local, { zoom: 0.94, y: 0.012, opacity: 0 }), local + 0.4, { zoom: 1, y: 0, opacity: 1 }, 'back')
    })
  } else if (gesto === 'interruptor') {
    const duration = clamp(how.duracion ?? 0.3, 0.2, 0.6)
    const distance = how.distancia ?? 0.045
    const knobs = targets.filter((i) => /perilla|knob/i.test(i.title?.interfaz?.parte ?? '') || (i.title?.shape?.kind === 'circle' && (i.title.shape.width ?? 0) < 0.06))
    const chosen = knobs.length ? knobs : targets
    next = next.map((item) => {
      if (!chosen.includes(item)) return item
      const local = start - item.at
      return withKey(withKey(item, local, { x: 0 }), local + duration, { x: round(distance) }, 'back')
    })
  } else {
    const duration = clamp(how.duracion ?? 0.35, 0.2, 0.6)
    next = next.map((item) => {
      if (!targets.includes(item)) return item
      const local = start - item.at
      const out = local + 2.6
      const made = withKey(withKey(withKey(withKey(item, local, { y: -0.04, opacity: 0 }), local + duration, { y: 0, opacity: 1 }, 'brake'), local + 2.2, { y: 0, opacity: 1 }), out, { y: -0.04, opacity: 0 }, 'smooth')
      return { ...made, to: round(Math.max(0.2, start + 2.6 - item.at)) }
    })
  }

  return { items: [...next, ...added], added }
}
