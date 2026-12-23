/**
 * La vista previa de un plugin con sus ajustes (ver model/plugins.ts): lo que pasaría al aplicarlo, en marcha y una
 * y otra vez. Una animación de clip se enseña sobre una tarjeta de interfaz; una de texto, en un texto de muestra;
 * una transición, entre dos tarjetas; y una pieza nueva, dibujada con sus ajustes y las fotos de la biblioteca.
 */
import { graphicClock, graphicKind } from '../model/graphics'
import { motionParams, type Motion } from '../model/motion'
import { MOVE_SLOT_NAMES, moveOf, pieceOf, textAnimationOf } from '../model/plugin-parts'
import { resolveActions, type PluginDef, type PluginValues } from '../model/plugins'
import { styled, type Title } from '../model/title'
import { move, transition } from './gl'
import { alVolverGrafica } from './grafica.ts'
import { picture } from './samples'
import { drawGraphic } from './graphics'
import { drawTitle } from './titles'

type G = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const cards = new Map<string, OffscreenCanvas>()

/** Una tarjeta de perfil sobre un fondo de color, nítida a cualquier tamaño (dos versiones para las transiciones). */
export function card(width: number, height: number, which: 0 | 1): OffscreenCanvas {
  const key = `${width}x${height}:${which}`
  const known = cards.get(key)
  if (known) return known
  const canvas = new OffscreenCanvas(Math.max(1, width), Math.max(1, height))
  const g = canvas.getContext('2d')!
  const back = g.createLinearGradient(0, 0, width, height)
  const tones = which ? ['#3a1f4d', '#c2557a', '#f3a15b'] : ['#0e2a47', '#1f7a8c', '#7fd1a9']
  tones.forEach((tone, i) => back.addColorStop(i / 2, tone))
  g.fillStyle = back
  g.fillRect(0, 0, width, height)
  const u = Math.min(width, height) / 100
  const w = 62 * u
  const h = 34 * u
  const x = (width - w) / 2
  const y = (height - h) / 2
  g.shadowColor = 'rgba(0,0,0,0.45)'
  g.shadowBlur = 8 * u
  g.shadowOffsetY = 2 * u
  g.fillStyle = 'rgba(20,20,24,0.92)'
  g.beginPath()
  g.roundRect(x, y, w, h, 7 * u)
  g.fill()
  g.shadowColor = 'transparent'
  g.fillStyle = which ? '#ffc2ea' : '#9fd8ff'
  g.beginPath()
  g.arc(x + 10 * u, y + 11 * u, 5 * u, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = 'rgba(255,255,255,0.88)'
  g.beginPath()
  g.roundRect(x + 19 * u, y + 7.5 * u, 26 * u, 3.4 * u, 1.7 * u)
  g.fill()
  g.fillStyle = 'rgba(255,255,255,0.4)'
  g.beginPath()
  g.roundRect(x + 19 * u, y + 13 * u, 17 * u, 2.6 * u, 1.3 * u)
  g.fill()
  g.fillStyle = which ? '#e66bb2' : '#3a8bff'
  g.beginPath()
  g.roundRect(x + 6 * u, y + 22 * u, w - 12 * u, 7.5 * u, 3.75 * u)
  g.fill()
  cards.set(key, canvas)
  return canvas
}

/** Las dos fotos de ejemplo con las que se enseñan las transiciones cuando el proyecto no tiene fotos propias. */
const SCENES = ['muestra:lago-montana', 'muestra:calle-cafeterias']
const scenes = new Map<string, OffscreenCanvas>()
alVolverGrafica(() => {
  cards.clear()
  scenes.clear()
})

/**
 * Una foto llenando el cuadro (la del proyecto, o una de ejemplo) para enseñar lo que hace un barrido o una transición
 * con una imagen de verdad; si aún no ha llegado, la tarjeta de siempre.
 */
export function scene(width: number, height: number, which: 0 | 1, photos: string[] = []): OffscreenCanvas {
  const id = photos[which] ?? SCENES[which]
  const image = picture(id)
  if (!image) return card(width, height, which)
  const key = `${width}x${height}:${id}`
  const known = scenes.get(key)
  if (known) return known
  const canvas = new OffscreenCanvas(Math.max(1, width), Math.max(1, height))
  const g = canvas.getContext('2d')!
  const k = Math.max(width / image.width, height / image.height)
  g.drawImage(image, (width - image.width * k) / 2, (height - image.height * k) / 2, image.width * k, image.height * k)
  if (scenes.size > 40) scenes.clear()
  scenes.set(key, canvas)
  return canvas
}

/** El texto de muestra con las animaciones de la acción. */
function sampleText(layer: Record<string, unknown>, text = 'Tu texto'): Title {
  const base: Title = { ...styled('title', text), size: 0.2, bold: true, x: 0.5, y: 0.5 }
  const animIn = textAnimationOf(layer.entrada)
  const animOut = textAnimationOf(layer.salida)
  const seconds = typeof layer.tiempoAnim === 'number' ? layer.tiempoAnim : undefined
  return {
    ...base,
    ...(animIn ? { animIn } : {}),
    ...(animOut ? { animOut } : {}),
    ...(typeof layer.bucle === 'string' ? { animLoop: layer.bucle } : {}),
    ...(seconds !== undefined ? { animTime: seconds } : {}),
  }
}

/**
 * Dibuja el plugin con esos ajustes, `t` segundos después de empezar a mirarlo. `photos` son las fotos de la
 * biblioteca para las piezas que las usan.
 */
export function paintPlugin(g: G, width: number, height: number, t: number, plugin: PluginDef, values: PluginValues, photos: string[] = []): void {
  g.fillStyle = '#101014'
  g.fillRect(0, 0, width, height)
  const actions = resolveActions(plugin, values)
  const first = actions[0]
  if (!first) return
  if (first.corte) {
    // Un segundo largo de paso y un respiro en la otra tarjeta.
    const duration = Math.max(0.3, Math.min(2.5, Number(first.corte.segundos) || 0.8))
    const progress = Math.min(1, (t % (duration + 0.9)) / duration)
    g.drawImage(transition(scene(width, height, 0, photos), scene(width, height, 1, photos), width, height, first.corte.transicion, progress), 0, 0)
    return
  }
  const layer = first.capa ?? first.nuevaCapa
  if (first.capa && isObject(first.capa.animacion)) {
    // Todas las animaciones de clip que pide (entrada y salida juntas, si están las dos).
    const motion: Motion = {}
    for (const action of actions) {
      const anim = action.capa && isObject(action.capa.animacion) ? action.capa.animacion : null
      if (!anim) continue
      for (const [name, slot] of MOVE_SLOT_NAMES) {
        const made = anim[name] !== undefined ? moveOf(slot, anim[name]) : null
        if (made) motion[slot] = made
      }
    }
    const span = Math.max(motion.in?.duration ?? 0, motion.out?.duration ?? 0, 0.5)
    const length = (motion.in ? span : 0) + (motion.out ? span : 0) + 0.9
    const time = t % (length + 0.4)
    g.drawImage(move(scene(width, height, 0, photos), width, height, motionParams(motion, Math.min(time, length), length)), 0, 0)
    return
  }
  if (first.nuevaCapa && first.nuevaCapa.pieza !== undefined) {
    const title = pieceOf(first.nuevaCapa)
    if (!title) return
    const kind = title.graphic!.kind
    const small: Title = {
      ...title,
      x: 0.5,
      y: 0.5,
      graphic: { ...title.graphic!, size: (graphicKind(kind).zoom ?? 1) * 1.1, ...(photos.length ? { images: photos } : {}) },
    }
    drawGraphic(g, small, { width, height }, graphicClock(small, (t % 6) + 0.15))
    return
  }
  if (!layer) return
  // Un texto: el elegido no se conoce aquí, así que uno de muestra con todas las animaciones de texto que pide.
  const merged = Object.assign({}, ...actions.map((a) => a.capa ?? a.nuevaCapa ?? {})) as Record<string, unknown>
  const text = typeof merged.texto === 'string' && merged.texto.trim() ? merged.texto : 'Tu texto'
  const title = sampleText(merged, text)
  const length = 2.8
  g.drawImage(drawTitle(title, { width, height }, { time: Math.min(t % (length + 0.5), length), length }), 0, 0)
}
