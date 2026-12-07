/**
 * Un muestrario de piezas: una sola hoja con cada pieza dibujada por la aplicación (sin ventana)
 * sobre un fondo elegible y con su id debajo. Sirve para elegir por la vista y no solo por el nombre.
 */
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import * as core from './core.ts'
import { applyLayers } from './layers.ts'
import * as mine from './biblioteca.ts'
import { projectLibrary } from '../ui/src/model/library.ts'
import { frames } from './render.ts'
import { tile, tool } from './video.ts'

const fail = (message: string): never => {
  throw new core.UsageError(message)
}

export interface SamplePiece {
  tipo: string
  nombre: string
  colores?: string[]
  texto?: string
  diseno?: string
  /** Un elemento guardado en la biblioteca propia: se dibuja tal cual. */
  elemento?: string
}

export interface SampleResult {
  imagenes: string[]
  piezas: SamplePiece[]
  fondo: string
  nota: string
}

/** Cuánto dura cada pieza en el muestrario y en qué momento se fotografía: ya terminada de entrar. */
const SPAN = 4
const SHOT = 2.8

const BACKGROUNDS: Record<string, string> = { negro: '#000000', blanco: '#ffffff', gris: '#202024', azul: '#0a1830', claro: '#f4f4f8' }

const label = (id: string) =>
  `drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='${id.replaceAll("'", '')}':x=(w-text_w)/2:y=h-24:fontsize=15:fontcolor=white:box=1:boxcolor=black@0.7:boxborderw=3`

/**
 * Hasta 12 piezas (o una búsqueda del catálogo). `fondo` admite un color #rrggbb o negro, blanco,
 * gris, azul o claro. Devuelve la hoja y qué pieza es cada celda.
 */
export function muestra(
  how: { piezas?: unknown[]; buscar?: string; fondo?: string; formato?: string; columnas?: number } = {},
): SampleResult {
  const entries = Array.isArray(how.piezas) ? how.piezas : []
  const search = how.buscar?.trim() ?? ''
  if (!entries.length && !search) fail('Dame «piezas» (hasta 12) o una palabra en «buscar».')
  if (entries.length > 12) fail('Máximo 12 piezas en un muestrario.')
  const pieces: SamplePiece[] = entries.length
    ? entries.map((entry) => {
        if (typeof entry === 'string') return { tipo: entry, nombre: entry }
        if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return fail('Cada pieza es su tipo o {tipo, colores, texto, diseno}.')
        const given = entry as Record<string, unknown>
        const rawTipo = given.tipo
        const tipo = typeof rawTipo === 'string' && rawTipo.trim() ? rawTipo : fail('Cada pieza lleva su «tipo».')
        if (given.elemento !== undefined) {
          const elemento = given.elemento
          if (typeof elemento !== 'string' || !elemento.trim()) return fail('«elemento» tiene que ser el id de la biblioteca.')
          return { tipo: elemento, nombre: typeof given.nombre === 'string' ? given.nombre : elemento, elemento }
        }
        return {
          tipo,
          nombre: typeof given.nombre === 'string' ? given.nombre : tipo,
          ...(Array.isArray(given.colores) && given.colores.every((c) => typeof c === 'string') ? { colores: given.colores } : {}),
          ...(typeof given.texto === 'string' ? { texto: given.texto } : {}),
          ...(typeof given.diseno === 'string' ? { diseno: given.diseno } : {}),
        }
      })
    : [
        ...core.catalog(search, '', 12).piezas.map((p) => ({ tipo: p.tipo, nombre: p.nombre })),
        // También lo guardado en la biblioteca propia: se elige por la vista lo que ya es tuyo.
        ...(search
          ? (() => {
              mine.loadMine()
              const wanted = search.toLowerCase()
              return projectLibrary().elements.filter((e) => `${e.name} ${e.id}`.toLowerCase().includes(wanted)).slice(0, 12).map((e) => ({ tipo: e.id, nombre: e.name, elemento: e.id }))
            })()
          : []),
      ].slice(0, 12)
  if (!pieces.length) fail(`No hay piezas para «${search}». Prueba otra palabra o mira el catálogo.`)
  for (const piece of pieces) if (!piece.elemento) core.pieceInfo(piece.tipo)
  const fondo = BACKGROUNDS[how.fondo?.toLowerCase() ?? ''] ?? how.fondo ?? '#101014'
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(fondo)) fail('«fondo» es un color #rrggbb o negro, blanco, gris, azul o claro.')
  const format = ['16:9', '9:16', '1:1', '4:5'].includes(how.formato ?? '') ? (how.formato as string) : '16:9'
  const job = mkdtempSync(join(tmpdir(), 'primecut-muestrario-'))
  const project = join(job, 'muestrario.primecut')
  let made: ReturnType<typeof frames> | undefined
  try {
    core.newProject(project, { format, seconds: pieces.length * SPAN, overwrite: true })
    const session = core.load(project)
    const specs = pieces.flatMap((piece, i) => [
      { tipo: 'forma', nombre: `Fondo ${i + 1}`, forma: 'rect', ancho: 2.2, alto: 1.2, x: 0.5, y: 0.5, color: fondo, en: i * SPAN, hasta: (i + 1) * SPAN },
      piece.elemento
        ? { elemento: piece.elemento, en: i * SPAN }
        : {
            tipo: 'pieza',
            pieza: piece.tipo,
            nombre: piece.nombre,
            ...(piece.colores ? { colores: piece.colores } : {}),
            ...(piece.texto !== undefined ? { texto: piece.texto } : {}),
            ...(piece.diseno ? { diseno: piece.diseno } : {}),
            x: 0.5,
            y: 0.5,
            en: i * SPAN,
            hasta: (i + 1) * SPAN,
          },
    ])
    applyLayers(session, specs)
    core.save(session)
    made = frames(project, { times: pieces.map((_, i) => i * SPAN + SHOT) }, 320)
    const labelled = join(job, 'rotulados')
    mkdirSync(labelled, { recursive: true })
    made.files.forEach((file, i) => {
      const target = join(labelled, `c${String(i + 1).padStart(3, '0')}.png`)
      const chain = (words: boolean) => (words ? `pad=iw:ih+30:0:0:color=0x111111,${label(pieces[i].tipo)}` : 'pad=iw:ih+30:0:0:color=0x111111')
      const attempt = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-y', '-i', file, '-vf', chain(true), target], { stdio: 'ignore' })
      if (attempt.status !== 0 || !existsSync(target)) {
        const fallback = spawnSync(tool('ffmpeg'), ['-hide_banner', '-nostdin', '-y', '-i', file, '-vf', chain(false), target], { stdio: 'ignore' })
        if (fallback.status !== 0) copyFileSync(file, target)
      }
    })
    const folder = join(tmpdir(), 'primecut-agente', 'muestrario')
    mkdirSync(folder, { recursive: true })
    const target = join(folder, `muestrario-${Date.now()}.jpg`)
    tile(labelled, pieces.length, Math.max(1, Math.min(how.columnas ?? 3, pieces.length)), target)
    if (!existsSync(target)) fail('No se pudo juntar la hoja del muestrario.')
    return {
      imagenes: [resolve(target)],
      piezas: pieces,
      fondo,
      nota: pieces.some((p) => p.elemento)
        ? 'Cada celda lleva debajo su id. Las piezas se pasan como «pieza» en primecut_capas; los elementos guardados, como {elemento: id, en: segundo}. Elige por la vista; no inventes el nombre.'
        : 'Cada celda lleva debajo el id que se pasa como «pieza» en primecut_capas. Elige por la vista; no inventes el nombre.',
    }
  } finally {
    rmSync(job, { recursive: true, force: true })
    if (made) rmSync(made.folder, { recursive: true, force: true })
  }
}
