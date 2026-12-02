/**
 * De una imagen de referencia a lo que se necesita para recrearla: su paleta, qué color es el fondo y cuál el acento,
 * dónde se concentra la luz (y con ello cuál de los dibujos de degradado se le parece) y los colores del texto.
 * Todo con números, sin adivinar: se lee la imagen reducida con ffmpeg y se agrupan sus colores.
 */
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { GRADIENTS } from '../ui/src/model/gradients.ts'
import { UsageError } from './core.ts'
import { tool } from './video.ts'

const fail = (message: string): never => {
  throw new UsageError(message)
}

const SIDE = 64
type Rgb = [number, number, number]

const hex = ([r, g, b]: Rgb) => `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`
const luma = ([r, g, b]: Rgb) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
const chroma = ([r, g, b]: Rgb) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255

/** La imagen (o el primer cuadro de un video) reducida a SIDE × SIDE, en píxeles RGB. */
export function pixelsOf(file: string): Rgb[] {
  if (!existsSync(file)) fail(`No existe el archivo ${file}.`)
  const run = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-v', 'error', '-i', file, '-frames:v', '1', '-vf', `scale=${SIDE}:${SIDE}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {
    maxBuffer: 16 * 1024 * 1024,
  })
  const data = run.stdout as Buffer | null
  if (run.status !== 0 || !data || data.length < SIDE * SIDE * 3) fail(`No pude leer la imagen ${file}: ¿es una foto, una captura o un video?`)
  const out: Rgb[] = []
  for (let i = 0; i < SIDE * SIDE; i++) out.push([data![i * 3], data![i * 3 + 1], data![i * 3 + 2]])
  return out
}

interface Group {
  color: Rgb
  share: number
}

/** Los colores que más pesan, agrupando los parecidos (k medias con arranque fijo: sale siempre lo mismo). */
export function palette(pixels: Rgb[], count: number): Group[] {
  const ordered = pixels.map((p, i) => ({ p, i })).sort((a, b) => luma(a.p) - luma(b.p) || a.i - b.i)
  let centres: Rgb[] = Array.from({ length: count }, (_, k) => ordered[Math.floor(((k + 0.5) / count) * ordered.length)].p)
  let owner = new Array<number>(pixels.length).fill(0)
  for (let round = 0; round < 14; round++) {
    owner = pixels.map((p) => {
      let best = 0
      let far = Infinity
      centres.forEach((c, k) => {
        const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2
        if (d < far) [far, best] = [d, k]
      })
      return best
    })
    centres = centres.map((old, k) => {
      const mine = pixels.filter((_, i) => owner[i] === k)
      if (!mine.length) return old
      return [0, 1, 2].map((c) => mine.reduce((sum, p) => sum + p[c], 0) / mine.length) as Rgb
    })
  }
  return centres
    .map((color, k) => ({ color, share: owner.filter((o) => o === k).length / pixels.length }))
    .filter((g) => g.share > 0)
    .sort((a, b) => b.share - a.share)
}

/** Dónde está la luz: el centro de lo claro o colorido, y cuánto se reparte por arriba y por abajo. */
export function lightOf(pixels: Rgb[]): { x: number; y: number; top: number; bottom: number; left: number; right: number; spread: number } {
  const weights = pixels.map((p) => Math.max(0, luma(p) * 0.6 + chroma(p) * 0.6 - 0.22))
  const total = weights.reduce((a, b) => a + b, 0) || 1
  let [x, y, top, bottom, left, right] = [0, 0, 0, 0, 0, 0]
  weights.forEach((w, i) => {
    const px = (i % SIDE) / (SIDE - 1)
    const py = Math.floor(i / SIDE) / (SIDE - 1)
    x += px * w
    y += py * w
    if (py < 0.34) top += w
    if (py > 0.66) bottom += w
    if (px < 0.34) left += w
    if (px > 0.66) right += w
  })
  const cx = x / total
  const cy = y / total
  let spread = 0
  weights.forEach((w, i) => (spread += w * Math.hypot((i % SIDE) / (SIDE - 1) - cx, Math.floor(i / SIDE) / (SIDE - 1) - cy)))
  return { x: cx, y: cy, top: top / total, bottom: bottom / total, left: left / total, right: right / total, spread: spread / total }
}

/** El dibujo de degradado que más se le parece (su número en gradients.ts) según dónde está la luz. */
export function patternFor(light: ReturnType<typeof lightOf>, dark: boolean): { patron: number; porque: string } {
  if (!dark) return { patron: 23, porque: 'imagen clara o de color de arriba a abajo: degradado vertical' }
  if (light.top > 0.3 && light.bottom > 0.3) return { patron: 22, porque: 'luz arriba y abajo con el medio oscuro' }
  const opposite = (light.left > 0.34 && light.right < 0.3 && light.top > 0.4) || (light.right > 0.34 && light.left < 0.3 && light.top > 0.4)
  if (light.spread > 0.34 && opposite) return { patron: 18, porque: 'dos focos de luz en esquinas opuestas' }
  if (light.bottom > 0.55 && light.x > 0.3 && light.x < 0.7) return { patron: 17, porque: 'la luz sale de abajo, centrada' }
  if ((light.x > 0.68 || light.x < 0.32) && (light.y > 0.62 || light.y < 0.38)) return { patron: 20, porque: 'la luz sale de una esquina' }
  if (light.spread > 0.28 && light.y > 0.35 && light.y < 0.65) return { patron: 19, porque: 'una franja de luz que cruza la imagen' }
  return { patron: 21, porque: 'una mancha difusa en el centro' }
}

export interface Reference {
  paleta: { color: string; porcentaje: number }[]
  fondo: string
  acento: string
  segundoAcento: string
  oscura: boolean
  luz: { x: number; y: number; arriba: number; abajo: number }
  degradado: { diseno: string; colores: [string, string, string]; porque: string; material: Record<string, string> }
  texto: { color: string; fondoDelTexto: string; contraste: number }
}

/** Todo lo que se puede leer de una imagen de referencia, listo para pasarlo a un material o a un estilo de texto. */
export function analyze(file: string, colors = 6): Reference {
  const pixels = pixelsOf(file)
  const groups = palette(pixels, Math.max(3, Math.min(12, Math.round(colors))))
  const background = groups[0]
  // Oscura de verdad: el color que más pesa es casi negro (si no, es un degradado de color a color).
  const dark = luma(background.color) < 0.14
  // Los acentos: los más vivos entre los que pesan algo, lejos del fondo.
  const lively = groups
    .filter((g) => g !== background && g.share >= 0.015)
    .sort((a, b) => chroma(b.color) * (0.4 + Math.sqrt(b.share)) - chroma(a.color) * (0.4 + Math.sqrt(a.share)))
  const accent = lively[0] ?? groups[Math.min(1, groups.length - 1)]
  const second = lively.find((g) => g !== accent && Math.hypot(g.color[0] - accent.color[0], g.color[1] - accent.color[1], g.color[2] - accent.color[2]) > 70) ?? lively[1] ?? accent
  const light = lightOf(pixels)
  const { patron, porque } = patternFor(light, dark)
  const design = GRADIENTS.find((g) => g.pattern === patron) ?? GRADIENTS[0]
  // El texto: lo que más contrasta con el fondo entre lo que ocupa algo.
  const text = [...groups].filter((g) => g !== background && g.share >= 0.01).sort((a, b) => Math.abs(luma(b.color) - luma(background.color)) - Math.abs(luma(a.color) - luma(background.color)))[0] ?? accent
  const triple: [string, string, string] = dark ? [hex(accent.color), hex(second.color), hex(background.color)] : [hex(accent.color), hex(second.color), hex(background.color.map((v, i) => (v + background.color[i]) / 2) as Rgb)]
  return {
    paleta: groups.map((g) => ({ color: hex(g.color), porcentaje: Math.round(g.share * 1000) / 10 })),
    fondo: hex(background.color),
    acento: hex(accent.color),
    segundoAcento: hex(second.color),
    oscura: dark,
    luz: { x: Math.round(light.x * 100) / 100, y: Math.round(light.y * 100) / 100, arriba: Math.round(light.top * 100) / 100, abajo: Math.round(light.bottom * 100) / 100 },
    degradado: {
      diseno: design.id,
      colores: triple,
      porque,
      material: { tipo: 'degradado', diseno: design.id, color: triple[0], color2: triple[1], color3: triple[2] },
    },
    texto: {
      color: hex(text.color),
      fondoDelTexto: hex(background.color),
      contraste: Math.round(Math.abs(luma(text.color) - luma(background.color)) * 100) / 100,
    },
  }
}
