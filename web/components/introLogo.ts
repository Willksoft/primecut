import type { CSSProperties } from 'react'
import { TRAZO_LOGO } from '@/lib/logo'

/** Logo de la intro: geometría, colores del degradado de PRO, tiempos y los píxeles que forman las letras. */

/* Composición del logo en unidades del SVG (letra de 100 de alto, mayúsculas de 70). */
export const ANCHO = 800
export const ALTO = 120
export const CELDA = 8
export const TEXTO = { x: 125, base: 95, ancho: 490 }
export const ETIQUETA = { x: 640, y: 25, ancho: 154, alto: 70, radio: 14 }
export const ICONO = { y: 8, alto: 104 }

/** Tiempos de la intro (s): el barrido forma las letras, luego el pulso y al final queda el logo. */
export const INICIO_BARRIDO = 0.35
export const TRAMO_BARRIDO = 1.9
export const PULSO = 3.4
/** Cuánto dura la onda gravitacional (s). */
export const DURACION_ONDA = 3.0

/** Degradado de la etiqueta PRO: los píxeles toman su color según dónde caen. */
export const DEGRADADO: [number, string][] = [
  [0, '#c9b8ff'],
  [0.22, '#9fd8ff'],
  [0.4, '#b8ffe4'],
  [0.55, '#ffe9b0'],
  [0.72, '#ffc2ea'],
  [0.88, '#b9a6ff'],
  [1, '#c9b8ff'],
]

export function colorEn(t: number) {
  const i = Math.max(1, DEGRADADO.findIndex(([parada]) => parada >= t))
  const [p0, c0] = DEGRADADO[i - 1]
  const [p1, c1] = DEGRADADO[i]
  const f = (t - p0) / (p1 - p0 || 1)
  const canal = (c: string, k: number) => parseInt(c.slice(1 + k * 2, 3 + k * 2), 16)
  const mezcla = [0, 1, 2].map((k) => Math.round(canal(c0, k) + (canal(c1, k) - canal(c0, k)) * f))
  return `rgb(${mezcla.join(' ')})`
}

export type Pixel = { x: number; y: number; retraso: number; color: string }

export const variables = (retraso: number, color: string) => ({ '--retraso': `${retraso.toFixed(3)}s`, '--color': color }) as CSSProperties

/** Pseudoaleatorio estable a partir de la posición del píxel. */
function azar(a: number, b: number) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return s - Math.floor(s)
}

/** Dibuja el logo en un lienzo con la letra real de la web y devuelve las celdas de la rejilla que caen dentro. */
export async function pixelesDelLogo(): Promise<Pixel[]> {
  await document.fonts.ready
  const escala = 4
  const lienzo = document.createElement('canvas')
  lienzo.width = ANCHO * escala
  lienzo.height = ALTO * escala
  const ctx = lienzo.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []
  ctx.scale(escala, escala)
  ctx.fillStyle = '#fff'

  ctx.save()
  ctx.translate(0, ICONO.y)
  ctx.scale(ICONO.alto / 260, ICONO.alto / 260)
  ctx.fill(new Path2D(TRAZO_LOGO))
  ctx.restore()

  ctx.font = `700 100px ${getComputedStyle(document.body).fontFamily}`
  const natural = ctx.measureText('Prime Cut').width
  ctx.save()
  ctx.translate(TEXTO.x, TEXTO.base)
  ctx.scale(TEXTO.ancho / natural, 1)
  ctx.fillText('Prime Cut', 0, 0)
  ctx.restore()

  ctx.beginPath()
  ctx.roundRect(ETIQUETA.x, ETIQUETA.y, ETIQUETA.ancho, ETIQUETA.alto, ETIQUETA.radio)
  ctx.fill()

  const datos = ctx.getImageData(0, 0, lienzo.width, lienzo.height).data
  const lado = CELDA * escala
  const muestras = (lado / 4) * (lado / 4)
  const pixeles: Pixel[] = []
  for (let y = 0; y < ALTO; y += CELDA) {
    for (let x = 0; x < ANCHO; x += CELDA) {
      let llenos = 0
      for (let dy = 2; dy < lado; dy += 4) {
        for (let dx = 2; dx < lado; dx += 4) {
          if (datos[((y * escala + dy) * lienzo.width + x * escala + dx) * 4 + 3] > 128) llenos++
        }
      }
      if (llenos / muestras < 0.4) continue
      // Barrido en diagonal de izquierda a derecha, con un poco de desorden para que se note cada cuadrito.
      pixeles.push({
        x,
        y,
        retraso: ((x + (ALTO - y) * 0.6) / (ANCHO + ALTO * 0.6)) * TRAMO_BARRIDO + azar(x, y) * 0.28,
        color: colorEn(Math.min(1, (x + y * 0.5) / (ANCHO + ALTO * 0.5))),
      })
    }
  }
  return pixeles
}
