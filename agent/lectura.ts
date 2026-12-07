/**
 * ¿Se lee el texto sobre lo que tiene detrás? Se dibuja el proyecto con cada texto y sin él: los
 * píxeles que cambian son los de la letra, y se mide su contraste contra el fondo que tapan. Así
 * vale para fotos, degradados, piezas animadas o cualquier cosa que quede debajo.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { length } from '../ui/src/model/timeline.ts'
import * as core from './core.ts'
import { frames, renderer } from './render.ts'
import type { Finding } from './review.ts'
import { tool } from './video.ts'

/** Ancho al que se dibuja para medir: basta para la letra más pequeña que se acepta. */
const ANCHO = 360
/** Cuánto tiene que cambiar un píxel (0 a 255) para contarlo como parte del texto. */
const CAMBIO = 6
/** Por debajo no se lee (aviso) y por debajo de este otro cuesta (nota). Contraste como en WCAG, de 1 a 21. */
export const NO_SE_LEE = 2.2
export const CUESTA = 3
/** Como mucho, tantas tandas de dibujo sin textos. */
const MAX_TANDAS = 8
const MAX_CUADROS = 40

const lineal = (v: number) => (v <= 10.31475 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4)
const luz = (p: Uint8Array, i: number) => 0.2126 * lineal(p[i]) + 0.7152 * lineal(p[i + 1]) + 0.0722 * lineal(p[i + 2])

/**
 * El contraste del texto: de los píxeles que cambian al ponerlo, el que supera al 90 %. Se mira
 * arriba porque el borde suavizado y la sombra cambian poco y no son la letra.
 */
export function contraste(conTexto: Uint8Array, sinTexto: Uint8Array): number {
  const medidas: number[] = []
  for (let i = 0; i + 2 < Math.min(conTexto.length, sinTexto.length); i += 3) {
    if (Math.max(Math.abs(conTexto[i] - sinTexto[i]), Math.abs(conTexto[i + 1] - sinTexto[i + 1]), Math.abs(conTexto[i + 2] - sinTexto[i + 2])) < CAMBIO) continue
    const a = luz(conTexto, i)
    const b = luz(sinTexto, i)
    medidas.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05))
  }
  // Casi nada cambia: el texto no se ve en ese momento.
  if (medidas.length < 12) return 1
  medidas.sort((a, b) => a - b)
  return medidas[Math.floor(medidas.length * 0.9)]
}

const puntos = (archivo: string): Uint8Array => {
  const out = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-v', 'error', '-i', archivo, '-frames:v', '1', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], { maxBuffer: 16 * 1024 * 1024 })
  if (out.status !== 0 || !out.stdout.length) throw new core.UsageError(`No pude leer el cuadro ${archivo}.`)
  return out.stdout
}

/** Los píxeles del proyecto en cada segundo pedido. */
function dibujar(proyecto: string, segundos: number[]): Map<number, Uint8Array> {
  const out = new Map<number, Uint8Array>()
  for (let i = 0; i < segundos.length; i += MAX_CUADROS) {
    const pedido = segundos.slice(i, i + MAX_CUADROS)
    const hecho = frames(proyecto, { times: pedido }, ANCHO)
    try {
      hecho.files.forEach((archivo, n) => out.set(pedido[n], puntos(archivo)))
    } finally {
      rmSync(hecho.folder, { recursive: true, force: true })
    }
  }
  return out
}

interface Texto {
  capa: number
  desde: number
  hasta: number
  segundos: number[]
}

const visible = (t: Texto, segundo: number) => segundo >= t.desde && segundo < t.hasta

/** Textos que nunca coinciden en los segundos que se miran se pueden quitar a la vez. */
export function tandas(textos: Texto[]): Texto[][] {
  const out: Texto[][] = []
  for (const t of textos) {
    const libre = out.find((tanda) => tanda.every((u) => !t.segundos.some((s) => visible(u, s)) && !u.segundos.some((s) => visible(t, s))))
    if (libre) libre.push(t)
    else out.push([t])
  }
  return out
}

const redondo = (n: number) => Math.round(n * 100) / 100

export function lectura(s: core.Session): Finding[] {
  const total = core.seconds(s)
  const capas = core.ordered(s)
  const textos: Texto[] = []
  capas.forEach((item, i) => {
    const t = item.title
    // Con caja detrás, el contraste lo pone la caja.
    if (!t || t.graphic || t.shape || t.box || !t.text?.trim() || item.lane <= 0) return
    const dura = length(item)
    const hasta = Math.min(item.at + dura, total)
    if (hasta - item.at < 0.3) return
    // Dos momentos con la entrada ya hecha: se juzga el mejor, por si en uno está entrando o saliendo.
    const segundos = [...new Set([0.55, 0.8].map((parte) => redondo(Math.min(item.at + dura * parte, hasta - 0.05))))]
    textos.push({ capa: i + 1, desde: item.at, hasta, segundos })
  })
  if (!textos.length) return []
  try {
    renderer()
  } catch {
    // Sin la aplicación compilada no se puede dibujar: se dice y no cuenta en contra.
    return [{ nivel: 'nota', que: 'No se comprobó cómo se lee el texto sobre el fondo: falta la aplicación compilada.', arreglo: 'Compílala con run.cmd y repite la revisión.' }]
  }
  const carpeta = mkdtempSync(join(tmpdir(), 'primecut-lectura-'))
  try {
    const grupos = tandas(textos)
    const mirados = grupos.slice(0, MAX_TANDAS)
    const conTodo = dibujar(s.file, [...new Set(mirados.flat().flatMap((t) => t.segundos))])
    const found: Finding[] = []
    mirados.forEach((grupo, n) => {
      const fuera = new Set(grupo.map((t) => capas[t.capa - 1]))
      const sin = join(carpeta, `sin-texto-${n + 1}.primecut`)
      core.save({ ...s, file: sin, items: s.items.filter((x) => !fuera.has(x)) })
      const fondo = dibujar(sin, [...new Set(grupo.flatMap((t) => t.segundos))])
      for (const t of grupo) {
        const valor = Math.max(...t.segundos.map((seg) => contraste(conTodo.get(seg)!, fondo.get(seg)!)))
        if (valor >= CUESTA) continue
        const que = valor <= 1.15 ? `No se ve el texto en los segundos ${t.segundos.join(' y ')}: se confunde con el fondo o algo lo tapa.` : `El texto ${valor < NO_SE_LEE ? 'no se lee' : 'cuesta leerlo'} sobre lo que tiene detrás (contraste ${redondo(valor)} a 1 en los segundos ${t.segundos.join(' y ')}).`
        found.push({ nivel: valor < NO_SE_LEE ? 'aviso' : 'nota', capa: t.capa, que, arreglo: 'Cambia el color de la letra o aclara u oscurece el fondo detrás; también vale ponerle caja o contorno. Compruébalo con primecut_ver_cuadros.' })
      }
    })
    if (grupos.length > mirados.length) found.push({ nivel: 'nota', que: `Hay demasiados textos a la vez: no se comprobó cómo se leen ${grupos.slice(MAX_TANDAS).flat().length}.`, arreglo: 'Míralos con primecut_ver_cuadros.' })
    return found
  } finally {
    rmSync(carpeta, { recursive: true, force: true })
  }
}
