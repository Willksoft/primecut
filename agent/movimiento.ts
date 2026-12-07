/**
 * ¿Se mueve tu proyecto donde se mueve el video? Por escena, cuánto cambia la imagen de un cuadro al
 * siguiente (de 0 a 255) en el video y en lo tuyo. Una escena que en el video gira, entra o crece y en
 * la tuya se queda quieta es lo primero que se nota, y ni el parecido (SSIM) ni los textos lo ven. En
 * una pantalla grabada se mira solo dentro de la pantalla: fuera, la cámara tiembla.
 */
import { spawnSync } from 'node:child_process'
import { rmSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import * as core from './core.ts'
import { filmedScreen, type ZonaQueCambia } from './pantalla.ts'
import { frames } from './render.ts'
import type { Finding } from './review.ts'
import type { Tramo } from './textos.ts'
import { tool, videoInfo } from './video.ts'

/** A cuántos cuadros por segundo se mira y el lado corto de la rejilla en gris. */
const FPS = 6
const SHORT = 72
/** Desde este cambio por cuadro (de 0 a 255) una escena del video «se mueve»; menos es la cámara o el grano. */
export const SE_MUEVE = 6
/** Lo que tiene que moverse lo tuyo, como parte de lo del video (y al menos 1,5). */
const BASTA = 0.2
/** Lo que se deja sin mirar junto a cada corte. */
const MARGEN = 0.2

const r2 = (v: number) => Math.round(v * 100) / 100
const r3 = (v: number) => Math.round(v * 1000) / 1000
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / Math.max(1, values.length)

export interface Rejilla {
  ancho: number
  alto: number
  /** 1 donde se mira (la pantalla, si la hay); sin máscara, todo el cuadro. */
  mascara?: Uint8Array
}

/** La rejilla para un cuadro de esa forma (ancho entre alto) y, con pantalla grabada, su máscara. */
export function gridFor(aspect: number, zona?: Pick<ZonaQueCambia, 'x' | 'y' | 'ancho' | 'alto'>): Rejilla {
  const [ancho, alto] = aspect >= 1 ? [Math.round(SHORT * aspect), SHORT] : [SHORT, Math.round(SHORT / aspect)]
  if (!zona) return { ancho, alto }
  const mascara = new Uint8Array(ancho * alto)
  for (let y = 0; y < alto; y++)
    for (let x = 0; x < ancho; x++) {
      const [cx, cy] = [(x + 0.5) / ancho, (y + 0.5) / alto]
      if (cx >= zona.x && cx <= zona.x + zona.ancho && cy >= zona.y && cy <= zona.y + zona.alto) mascara[y * ancho + x] = 1
    }
  return { ancho, alto, mascara }
}

/** El cambio medio entre dos cuadros en gris (de 0 a 255), solo donde mira la rejilla. */
export function change(a: Uint8Array, b: Uint8Array, g: Rejilla): number {
  let [sum, n] = [0, 0]
  for (let i = 0; i < g.ancho * g.alto; i++) {
    if (g.mascara && !g.mascara[i]) continue
    sum += Math.abs(a[i] - b[i])
    n++
  }
  return n ? sum / n : 0
}

export interface Quietud {
  desde: number
  hasta: number
  /** Lo que cambia por cuadro el video y lo tuyo. */
  video: number
  tuyo: number
}

/** Las escenas que en el video se mueven y en lo tuyo se quedan quietas. */
export const stillOnes = (list: Quietud[]): Quietud[] => list.filter((s) => s.video >= SE_MUEVE && s.tuyo < Math.max(1.5, s.video * BASTA))

/** Las parejas de cuadros seguidos que se miran en una escena: tres, repartidas, lejos de los cortes. */
export function pairsIn(scene: Tramo): [number, number][] {
  const [from, to] = [scene.desde + MARGEN, scene.hasta - MARGEN - 1 / FPS]
  if (to <= from) return []
  return [1, 3, 5].map((k) => {
    const at = r3(from + ((to - from) * k) / 6)
    return [at, r3(at + 1 / FPS)]
  })
}

const known = new Map<string, Buffer>()

/** Todos los cuadros del video en gris, a FPS por segundo y del tamaño de la rejilla (una pasada). */
function referenceFrames(reference: string, g: Rejilla): Buffer {
  const full = resolve(reference)
  const key = `${full}|${statSync(full).mtimeMs}|${g.ancho}x${g.alto}`
  const saved = known.get(key)
  if (saved) return saved
  const out = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-i', full, '-an', '-vf', `fps=${FPS},scale=${g.ancho}:${g.alto},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 512 * 1024 * 1024 })
  if (out.status !== 0 || !out.stdout?.length) throw new core.UsageError('No pude leer los cuadros del video para ver cómo se mueve.')
  known.set(key, out.stdout)
  return out.stdout
}

/** Lo que se mueve una escena del video: la media de todas sus parejas de cuadros seguidos. */
export function sceneMotion(all: Uint8Array, g: Rejilla, scene: Tramo): number | undefined {
  const size = g.ancho * g.alto
  const values: number[] = []
  for (let i = 1; i < Math.floor(all.length / size); i++) {
    if ((i - 1) / FPS < scene.desde + MARGEN || i / FPS > scene.hasta - MARGEN) continue
    values.push(change(all.subarray((i - 1) * size, i * size), all.subarray(i * size, (i + 1) * size), g))
  }
  return values.length ? mean(values) : undefined
}

/** Tus cuadros en esos segundos, en gris y del tamaño de la rejilla (dibujados de 40 en 40). */
function projectFrames(file: string, times: number[], g: Rejilla): Map<number, Buffer> {
  const out = new Map<number, Buffer>()
  for (let start = 0; start < times.length; start += 40) {
    const part = times.slice(start, start + 40)
    const made = frames(file, { times: part }, 240)
    try {
      made.files.forEach((image, i) => {
        const gray = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-i', image, '-vf', `scale=${g.ancho}:${g.alto},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 16 * 1024 * 1024 })
        if (gray.status === 0 && gray.stdout.length >= g.ancho * g.alto) out.set(part[i], gray.stdout)
      })
    } finally {
      rmSync(made.folder, { recursive: true, force: true })
    }
  }
  return out
}

/** Las escenas que en el video se mueven y en tu proyecto no: un solo aviso con todos sus tramos. */
export function motionFindings(file: string, reference: string, scenes: Tramo[]): Finding[] {
  const info = videoInfo(reference)
  const pantalla = filmedScreen(reference)
  const g = gridFor(info.ancho / Math.max(1, info.alto), pantalla?.zona)
  const all = referenceFrames(reference, g)
  const total = core.seconds(core.load(file))
  const moving = scenes.flatMap((scene) => {
    const video = sceneMotion(all, g, scene)
    const pairs = pairsIn(scene).filter(([, b]) => b <= total - 0.05)
    return video !== undefined && video >= SE_MUEVE && pairs.length ? [{ scene, video, pairs }] : []
  })
  if (!moving.length) return []
  const mine = projectFrames(file, [...new Set(moving.flatMap((m) => m.pairs.flat()))].sort((a, b) => a - b), g)
  const measured: Quietud[] = moving.flatMap(({ scene, video, pairs }) => {
    const values = pairs.flatMap(([a, b]) => {
      const [first, second] = [mine.get(a), mine.get(b)]
      return first && second ? [change(first, second, g)] : []
    })
    return values.length ? [{ desde: r2(scene.desde), hasta: r2(scene.hasta), video: r2(video), tuyo: r2(mean(values)) }] : []
  })
  const still = stillOnes(measured)
  if (!still.length) return []
  const shown = still.slice(0, 6).map((s) => `de ${s.desde} a ${s.hasta} s (cambia ${s.video} por cuadro; lo tuyo, ${s.tuyo})`)
  const where = still.length > 6 ? `${shown.join('; ')} y ${still.length - 6} más` : shown.join('; ')
  return [
    {
      nivel: 'aviso',
      que: `MOVIMIENTO: ${still.length === 1 ? 'en una escena' : `en ${still.length} escenas`} el video se mueve${pantalla ? ' dentro de la pantalla' : ''} y tu proyecto se queda quieto: ${where}.`,
      arreglo: `Anima lo de esas escenas como en el video: «claves» (x, y, escala, giro, opacidad) o «animar», una «entrada» que dure, o una pieza que se mueva. Antes, mira el gesto con primecut_cuadros_video {cada: 0.1} en esos segundos${pantalla ? ` y el recorte «${pantalla.recorte}»` : ''}.`,
    },
  ]
}
