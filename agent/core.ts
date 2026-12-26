/**
 * Lo que un agente (o una persona desde la consola) puede hacer con Prime Cut Pro: mirar el catálogo
 * y crear o cambiar archivos .primecut. Usa el mismo modelo que la aplicación (ui/src/model), así
 * que lo que se escribe aquí es un proyecto normal. No dibuja ni exporta: eso lo hace la aplicación.
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'
import { controlledById } from '../ui/src/model/aefx.ts'
import { ANIMATED_ENTRIES, centreOf, tunableOf, zoneOf } from '../ui/src/model/animfx.ts'
import { BUTTON_MOVES, buttonSign } from '../ui/src/model/kit-buttons.ts'
import { APPS } from '../ui/src/model/apps.ts'
import { base as defaultBase, isLegacyBase } from '../ui/src/model/background.ts'
import { RATIOS, type Ratio } from '../ui/src/model/compose.ts'
import { kindName } from '../ui/src/model/cameras.ts'
import { AUDIO_LANES, connect, VIDEO_LANES, type Item, type Tracks } from '../ui/src/model/connected.ts'
import { soundFor } from '../ui/src/model/elementsounds.ts'
import { defaultAmount, EFFECTS, FILTERS, type Applied, type Zone, type ZoneKind } from '../ui/src/model/fx.ts'
import { MOST_SHUTTER } from '../ui/src/model/shutter.ts'
import { layerBlur } from '../ui/src/model/blur.ts'
import { GRAPHICS, graphicTitle, withSize, isBackground, lively, TAKES_LOGO, TAKES_PHOTOS, USES_IMAGES, type Graphic } from '../ui/src/model/graphics.ts'
import { pieceColorsFromLogo, type LogoPalette } from '../ui/src/model/logocolors.ts'
import { PIEZA_PROPIA, validarPieza } from '../ui/src/model/ownpiece.ts'
import { CAPA_HTML, revisarHtml } from '../ui/src/model/htmllayer.ts'
import { aliasesOf, closest, search as searchCatalog } from '../ui/src/model/search.ts'
import { isBase } from '../ui/src/model/gaps.ts'
import { freshLink } from '../ui/src/model/links.ts'
import { kitKind } from '../ui/src/model/kit.ts'
import { LIBRARY, MUSIC, REAL, type MotionPlan } from '../ui/src/model/motionplans.ts'
import { parse, restore, serialize, type Marker, type SequenceContent } from '../ui/src/model/project.ts'
import { loadReady, READY } from '../ui/src/model/ready.ts'
import { length, newClip, nextId, type Clip } from '../ui/src/model/timeline.ts'
import { STYLES, styled, TITLE } from '../ui/src/model/title.ts'
import { snapshot } from './snapshots.ts'

// En la aplicación las recreaciones de Instagram llegan aparte; aquí hacen falta desde el principio
// (plantillas, desde_plantilla y la biblioteca sacada de los proyectos). Sin esto desaparecen.
await loadReady()

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
/** La carpeta de la aplicación. La de la Microsoft Store cambia con cada versión y la apunta en `donde.txt` (AgentParts.cs). */
const PLACE = join(ROOT, 'agent', 'donde.txt')
export const APP_FOLDER = existsSync(PLACE) ? readFileSync(PLACE, 'utf8').trim() : ROOT

/** Un fallo con un mensaje que se le puede enseñar tal cual a quien lo pidió. */
export class UsageError extends Error {}

const fail = (message: string): never => {
  throw new UsageError(message)
}

const round = (v: number) => Math.round(v * 1000) / 1000
const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

// ---------- Catálogo ----------

export interface PieceInfo {
  tipo: string
  nombre: string
  grupo: string
  segundos: number
  logo: boolean
  fotos: boolean
}

const infoOf = (g: (typeof GRAPHICS)[number]): PieceInfo => ({
  tipo: g.kind,
  nombre: g.name,
  grupo: g.useGroup ?? g.group,
  segundos: round(kitKind(g.kind)?.seconds ?? 5),
  logo: TAKES_LOGO.has(g.kind),
  fotos: USES_IMAGES.includes(g.kind),
})

export const groups = (): { grupo: string; piezas: number }[] => {
  const count = new Map<string, number>()
  for (const g of GRAPHICS) {
    const group = g.useGroup ?? g.group
    count.set(group, (count.get(group) ?? 0) + 1)
  }
  return [...count].map(([grupo, piezas]) => ({ grupo, piezas }))
}

/**
 * Piezas cuyo tipo, nombre, grupo o alias visual contestan a lo buscado. Si ninguna contesta a
 * todas las palabras, devuelve las que más se acercan y lo dice: una lista vacía hace creer que
 * no existe nada parecido.
 */
export function catalog(search = '', group = '', limit = 60): { total: number; piezas: PieceInfo[]; nota?: string } {
  const pool = group ? GRAPHICS.filter((g) => plain(g.useGroup ?? g.group) === plain(group)) : GRAPHICS
  const textOf = (g: (typeof GRAPHICS)[number]) => `${g.kind} ${g.name} ${g.useGroup ?? g.group} ${aliasesOf(g.kind)}`
  const found = searchCatalog(pool, search, textOf)
  // Sin ninguna que lo tenga todo, van primero las de las palabras raras: no se esconde la única de «whatsapp».
  if (!found.all && found.any) found.items = closest(pool, search, textOf)
  let nota: string | undefined
  if (!found.all && search.trim()) {
    nota = found.any
      ? 'Ninguna pieza tiene todas las palabras: estas coinciden en parte, primero las más parecidas. Si ninguna sirve, créala con primecut_crear_pieza (guía «crear»).'
      : 'No hay nada parecido en el catálogo. Prueba con una sola palabra de lo que se ve o créala con primecut_crear_pieza (guía «crear»).'
  }
  return { total: found.items.length, piezas: found.items.slice(0, Math.max(1, limit)).map(infoOf), ...(nota ? { nota } : {}) }
}

const kindOf = (kind: string) =>
  GRAPHICS.find((g) => g.kind === kind) ?? fail(`No existe la pieza «${kind}». Búscala con el catálogo.`)

export function pieceInfo(kind: string) {
  const found = kindOf(kind)
  const title = graphicTitle(kind, 'own')
  const kit = kitKind(kind)
  return {
    ...infoOf(found),
    texto: title.text,
    segundoTexto: title.graphic?.second ?? '',
    queEsElSegundoTexto: kit?.hint ?? '',
    colores: title.graphic?.colors ?? [],
    app: title.graphic?.app ?? null,
    // La letra con que viene la pieza (la de todos sus textos); se cambia con «fuente» en primecut_capas.
    fuente: kit?.font ?? title.graphic?.font ?? null,
    valor: kit?.valueName ? { nombre: kit.valueName, usual: kit.value ?? null } : null,
    disenos: kit?.styles?.map(([id, nombre]) => ({ diseno: id, nombre })) ?? null,
    ...(kit?.icon ? { icono: { usual: kit.icon, como: 'En primecut_capas: «icono» (nombre de Lucide, «punto» o «none» para quitarlo)' } } : {}),
    ...(buttonSign(kind) ? { ladoDelIcono: buttonSign(kind)![1] } : {}),
    ...(kit?.group === 'Botones' ? { movimientoDelIcono: BUTTON_MOVES.map(([id, nombre]) => ({ movimientoDelIcono: id, nombre })) } : {}),
    ...(kit?.every !== undefined ? { cada: kit.every } : {}),
  }
}

interface PieceGuideEntry {
  kind: string
  name: string
  group: string
  seconds: number
  logo: boolean
  photos: boolean
  designs: number
  font?: string
}

const pieceGuideEntries = (): PieceGuideEntry[] =>
  GRAPHICS.map((g) => {
    const kit = kitKind(g.kind)
    return {
      kind: g.kind,
      name: g.name,
      group: g.useGroup ?? g.group,
      seconds: round(kit?.seconds ?? 5),
      logo: TAKES_LOGO.has(g.kind),
      photos: USES_IMAGES.includes(g.kind),
      designs: kit?.styles?.length ?? 0,
      ...(kit?.font ? { font: kit.font } : {}),
    }
  })

const guideLine = (e: PieceGuideEntry, short: boolean): string => {
  const marks = [`${e.seconds} s`, e.logo ? 'logo' : '', e.photos ? 'fotos' : '', e.designs ? `${e.designs} diseños` : '', !short && e.font ? `letra ${e.font}` : ''].filter(Boolean)
  return `- \`${e.kind}\` ${e.name} · ${marks.join(' · ')}`
}

/**
 * Las piezas del catálogo. Sin familia, un índice por grupos (corto, para no llenar el contexto);
 * con una familia o una búsqueda, solo esas piezas. Se genera sola: no se queda atrás.
 */
export function piecesGuide(family?: string): string {
  const entries = pieceGuideEntries()
  const groups = new Map<string, PieceGuideEntry[]>()
  for (const entry of entries) groups.set(entry.group, [...(groups.get(entry.group) ?? []), entry])
  const wanted = family?.trim()
  if (wanted) {
    const said = plain(wanted)
    const exact = [...groups.keys()].find((group) => plain(group) === said)
    const partial = exact ?? [...groups.keys()].find((group) => plain(group).includes(said))
    const found = partial ? groups.get(partial)! : entries.filter((entry) => plain(`${entry.kind} ${entry.name} ${entry.group}`).includes(said))
    if (!found.length) fail(`No hay piezas de «${wanted}». Familias: ${[...groups.keys()].join(', ')}.`)
    const title = partial ? `# ${partial} (${found.length} piezas)` : `# Piezas que coinciden con «${wanted}» (${found.length})`
    return [
      title,
      '',
      `${partial ? 'Esta familia' : 'Estas piezas'} son capas \`pieza\` en \`primecut_capas\`: \`pieza\` = su tipo, \`texto\`, \`segundoTexto\`, \`colores\`, \`fuente\`, \`diseno\` y lo demás de una capa. Mira una con \`primecut_pieza\` (textos de ejemplo, colores, diseños y letra) y búscalas todas con \`primecut_catalogo\` (\`grupo\` o \`buscar\`).`,
      '',
      ...found.map((entry) => guideLine(entry, false)),
      '',
      `Si no está lo que hace falta, dibújala con \`primecut_crear_pieza\` (guía «crear»).`,
    ].join('\n')
  }
  return [
    '# Piezas del catálogo (motion graphics)',
    '',
    'Cada pieza es una capa `pieza` en `primecut_capas`: `pieza` = su tipo (la palabra entre comillas), `texto`, `segundoTexto`, `colores`, `fuente` (la letra de todos sus textos; vacío = la de la pieza), `diseno` (si tiene variantes) y lo demás de una capa.',
    '',
    'Esto es el índice: para ver una familia, pide `primecut_guia` con `tema: "piezas"` y `grupo: "Cristal"` (o el nombre que salga aquí); para buscar por palabra, con `buscar: "orbe"`. Mira una con `primecut_pieza` y búscalas por palabras con `primecut_catalogo`. Ejemplos: `tx-swarm`, `nt-stack`, `se-orb`.',
    '',
    'Cuándo usar cada familia: **Efectos de texto** (`tx-*`): un texto que se forma, se descifra o se deshace; **Botones**: botones animados con icono; **Notificaciones** y **Mensajes**: avisos y chats de una aplicación; **Datos**: cifras, barras y gráficos; **Fondos**: lo que va debajo de todo; **Cristal**: paneles de cristal; **Iconos** y **Emojis**: símbolos sueltos. Si el original es una interfaz, mejor formas y textos sueltos con nombre (se reutilizan en la biblioteca); las piezas, para lo que no se dibuja con formas (motas, partículas, botones animados).',
    '',
    ...[...groups].map(([group, list]) => `- **${group}** (${list.length}): ${list.slice(0, 3).map((entry) => entry.kind).join(', ')}${list.length > 3 ? ', …' : ''}`),
  ].join('\n')
}

export const readyProjects = () =>
  READY.map((r) => {
    const plan = r.plan([])
    return { id: r.id, nombre: r.name, descripcion: r.note, formato: plan.ratio, segundos: plan.seconds, audioOriginal: plan.original ?? null }
  })

export const textStyles = () => STYLES.map((s) => ({ id: s.id, nombre: s.label, grupo: s.group }))
export const notificationApps = () => APPS.map((a) => ({ id: a.id, nombre: a.name }))

const ZONE_SHAPES: Record<string, ZoneKind> = { todo: 'all', lineal: 'linear', radial: 'radial', franja: 'band', baldosas: 'tiles' }
const ZONE_NUMBERS = { x: 'x', y: 'y', angulo: 'angle', desde: 'size', suavidad: 'soft', desvanecer: 'fade' } as const

/** La zona de un efecto descrita en español. */
function zoneFrom(given: Record<string, unknown>): Zone {
  const zone: Zone = {}
  for (const [name, value] of Object.entries(given)) {
    if (name === 'forma') zone.kind = ZONE_SHAPES[plain(String(value))] ?? fail(`«zona.forma» es ${Object.keys(ZONE_SHAPES).join(', ')}.`)
    else if (name === 'invertir') zone.invert = Boolean(value)
    else if (name in ZONE_NUMBERS)
      zone[ZONE_NUMBERS[name as keyof typeof ZONE_NUMBERS]] = typeof value === 'number' && Number.isFinite(value) ? value : fail(`«zona.${name}» tiene que ser un número.`)
    else fail(`La zona no tiene «${name}». Lleva: forma, invertir, ${Object.keys(ZONE_NUMBERS).join(', ')}.`)
  }
  return zone
}

/**
 * Los números de un efecto que se cambian, como en el panel: cada uno por su nombre del panel
 * («Núm. de estrías») o su id («flutes»), y cuánto se multiplica lo que trae (1 = como viene).
 */
function tuneFrom(id: string, name: string, given: unknown): Record<string, number> | undefined {
  if (typeof given !== 'object' || given === null || Array.isArray(given)) fail('«ajustes» es un objeto: { "Núm. de estrías": 1.5 }.')
  const offered = tunableOf(id)
  if (!offered.length) fail(`«${name}» no tiene números que ajustar.`)
  const tune: Record<string, number> = {}
  for (const [key, value] of Object.entries(given as Record<string, unknown>)) {
    const param = offered.find(([p, label]) => p === key || plain(label) === plain(key))?.[0]
    if (!param) return fail(`«${name}» no tiene «${key}». Tiene: ${offered.map(([p, label]) => `${label} (${p})`).join(', ')}.`)
    if (typeof value !== 'number' || !Number.isFinite(value)) return fail(`«ajustes.${key}» tiene que ser un número (1 = como viene).`)
    tune[param] = Math.max(-4, Math.min(8, value))
  }
  return Object.keys(tune).length ? tune : undefined
}

/**
 * Los controles con nombre de un efecto «Pro · …» (ver ui/src/model/aefx.ts): cada uno por su nombre del panel
 * («Longitud») o su id («length»), en las unidades que se ven (40 es «40 %»; 90, «90°»). Un tipo de lista
 * («Nieve», «Lluvia»…) se dice con su nombre o su lugar.
 */
function valuesFrom(id: string, name: string, given: unknown): Record<string, number> | undefined {
  if (typeof given !== 'object' || given === null || Array.isArray(given)) fail('«valores» es un objeto: { "Longitud": 60 }.')
  const effect = controlledById.get(id) ?? fail(`«${name}» no trae controles propios: sus números se ajustan con «ajustes» (los efectos «Pro · …» usan «valores»).`)
  const values: Record<string, number> = {}
  for (const [key, value] of Object.entries(given as Record<string, unknown>)) {
    const control = effect.controls.find((c) => c.id === key || plain(c.label) === plain(key))
    if (!control) return fail(`«${name}» no tiene «${key}». Tiene: ${effect.controls.map((c) => `${c.label} (${c.id})`).join(', ')}.`)
    const place = control.options && typeof value === 'string' ? control.options.findIndex((o) => plain(o) === plain(value)) : Number(value)
    if (typeof value === 'boolean') values[control.id] = value ? 1 : 0
    else if (!Number.isFinite(place) || place < 0) return fail(`«valores.${key}» tiene que ser un número entre ${control.min} y ${control.max}${control.options ? ` o uno de: ${control.options.join(', ')}` : ''}.`)
    else values[control.id] = Math.max(control.min, Math.min(control.max, place))
  }
  return Object.keys(values).length ? values : undefined
}

/** Los efectos de una capa: cada uno es un nombre o un objeto con sus ajustes. */
export function effectsFrom(list: unknown[]): Applied[] {
  return list.map((entry) => {
    const spec = (typeof entry === 'string' ? { efecto: entry } : entry) as Record<string, unknown>
    const name = String(spec?.efecto ?? '')
    const found = [...EFFECTS, ...ANIMATED_ENTRIES].find((e) => e.id === name || plain(e.name) === plain(name)) ?? fail(`No existe el efecto «${name}».`)
    const unknown = Object.keys(spec).find((k) => !['efecto', 'fuerza', 'velocidad', 'color', 'zona', 'ajustes', 'valores', 'apagado'].includes(k))
    if (unknown) fail(`Un efecto no tiene «${unknown}». Lleva: efecto, fuerza, velocidad, color, zona, ajustes, valores, apagado.`)
    const out: Applied = { id: found.id, amount: defaultAmount(found.id) }
    if (spec.fuerza !== undefined) out.amount = Math.max(0, Math.min(1, Number(spec.fuerza)))
    if (spec.velocidad !== undefined) out.speed = Math.max(0.1, Math.min(4, Number(spec.velocidad)))
    if (spec.color !== undefined) out.tint = color(String(spec.color))
    if (spec.ajustes !== undefined) out.tune = tuneFrom(found.id, found.name, spec.ajustes)
    if (spec.valores !== undefined) out.values = valuesFrom(found.id, found.name, spec.valores)
    // El ojo de la lista de «Efectos puestos»: sigue en el proyecto, pero no se ve ni se exporta.
    if (spec.apagado === true) out.off = true
    if (spec.zona !== undefined) {
      if (!zoneOf(found.id) && !centreOf(found.id)) fail(`«${found.name}» no admite zona: usa uno de los grupos «Cámara» o «Desenfoque por zonas».`)
      out.zone = zoneFrom(spec.zona as Record<string, unknown>)
    }
    return out
  })
}

/** Lo contrario: el nombre solo si va como viene. */
export function effectWords(effect: Applied): unknown {
  const zone = effect.zone
  const words = zone && {
    ...(zone.kind ? { forma: Object.keys(ZONE_SHAPES).find((k) => ZONE_SHAPES[k] === zone.kind) } : {}),
    ...(zone.invert !== undefined ? { invertir: zone.invert } : {}),
    ...Object.fromEntries(Object.entries(ZONE_NUMBERS).flatMap(([name, key]) => (zone[key] === undefined ? [] : [[name, zone[key]]]))),
  }
  const tune = effect.tune && Object.keys(effect.tune).length ? effect.tune : undefined
  const values = effect.values && Object.keys(effect.values).length ? effect.values : undefined
  if (!words && !tune && !values && !effect.off && !effect.speed && !effect.tint && effect.amount === defaultAmount(effect.id)) return effect.id
  return {
    efecto: effect.id,
    fuerza: effect.amount,
    ...(effect.off ? { apagado: true } : {}),
    ...(values ? { valores: { ...values } } : {}),
    ...(effect.speed ? { velocidad: effect.speed } : {}),
    ...(effect.tint ? { color: effect.tint } : {}),
    ...(words ? { zona: words } : {}),
    ...(tune ? { ajustes: { ...tune } } : {}),
  }
}

export function looks(search = '', limit = 60) {
  const filters = searchCatalog(FILTERS, search, (f) => `${f.name} ${f.group ?? ''}`).items
  const effects = searchCatalog([...EFFECTS, ...ANIMATED_ENTRIES], search, (e) => `${e.name} ${e.group ?? ''}`).items
  const shown = effects.slice(0, limit)
  // Los «Pro · …» traen controles con nombre: se dicen aquí, con su rango y lo que traen, para pasarlos en «valores».
  const controls = Object.fromEntries(
    shown.flatMap((e) => {
      const own = controlledById.get(e.id)
      return own ? [[e.name, own.controls.map((c) => (c.options ? `${c.label}: ${c.options.join(' | ')}` : `${c.label}: ${c.min} a ${c.max}${c.unit} (trae ${c.value})`))]] : []
    }),
  )
  return {
    filtros: { total: filters.length, lista: filters.slice(0, limit).map((f) => f.name) },
    efectos: { total: effects.length, lista: shown.map((e) => e.name), ...(Object.keys(controls).length ? { controles: controls } : {}) },
  }
}

// ---------- Sonidos de la biblioteca del usuario ----------

export const soundFolder = () => process.env.PRIMECUT_SOUNDS ?? join(homedir(), 'Documents', 'Prime Cut Pro', 'Sonidos')

const AUDIO = ['.mp3', '.wav', '.m4a', '.aac', '.flac', '.ogg', '.opus']

export function sounds(): { carpeta: string; nombre: string; ruta: string }[] {
  const root = soundFolder()
  if (!existsSync(root)) return []
  return readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) =>
      readdirSync(join(root, d.name))
        .filter((f) => AUDIO.includes(extname(f).toLowerCase()))
        .map((f) => ({ carpeta: d.name, nombre: basename(f, extname(f)), ruta: join(root, d.name, f) })),
    )
}

/** En tu biblioteca o, para el audio de las plantillas, en el que trae el repositorio. */
function sound(group: string, name: string): string | undefined {
  const mine = sounds().find((s) => s.carpeta === group && s.nombre === name)?.ruta
  if (mine || group !== 'Audio original') return mine
  const bundled = join(APP_FOLDER, 'audios-plantillas')
  const found = existsSync(bundled) ? readdirSync(bundled).find((f) => AUDIO.includes(extname(f).toLowerCase()) && basename(f, extname(f)) === name) : undefined
  return found ? join(bundled, found) : undefined
}

// ---------- «Tus videos» ----------

export const projectFolder = () => process.env.PRIMECUT_PROJECTS ?? join(homedir(), 'Documents', 'Prime Cut Pro')

/** Los proyectos de la pantalla de inicio, del más reciente al más antiguo. */
/** Los .primecut de una carpeta (sin entrar en las subcarpetas ni en las copias de «.versiones»). */
export function projectsIn(folder: string): string[] {
  const full = resolve(folder)
  if (!existsSync(full)) fail(`No existe la carpeta ${full}.`)
  return readdirSync(full).filter((f) => extname(f).toLowerCase() === '.primecut').sort().map((f) => join(full, f))
}

export function userProjects(search = '', limit = 40) {
  const folder = projectFolder()
  if (!existsSync(folder)) return { carpeta: folder, total: 0, proyectos: [] }
  const found = readdirSync(folder)
    .filter((f) => extname(f).toLowerCase() === '.primecut')
    .flatMap((f) => {
      const full = join(folder, f)
      try {
        const data = JSON.parse(readFileSync(full, 'utf8').replace(/^\uFEFF/, ''))
        return [{ nombre: String(data.name ?? basename(f, '.primecut')), archivo: full, segundos: round(Number(data.duration) || 0), modificado: statSync(full).mtime.toISOString() }]
      } catch {
        return [] // un archivo dañado no impide ver los demás
      }
    })
    .filter((p) => !search || plain(p.nombre).includes(plain(search)))
    .sort((a, b) => b.modificado.localeCompare(a.modificado))
  return { carpeta: folder, total: found.length, proyectos: found.slice(0, limit) }
}

// ---------- El archivo de proyecto ----------

export interface Session {
  file: string
  name: string
  format: Ratio
  media: string[]
  clips: Clip[]
  items: Item[]
  tracks: Tracks
  markers: Marker[]
  /** Entrada y salida marcadas en la biblioteca, por archivo. */
  marks?: Record<string, [number, number]>
  /** Las líneas de tiempo del proyecto, si hay varias, y cuál es la abierta. */
  sequences?: (SequenceContent & { id: number })[]
  sequence?: number
  /** Lo demás que traiga el archivo y aquí no se toca. */
  rest?: Record<string, unknown>
}

export const projectPath = (file: string) => {
  const full = resolve(file)
  // Solo se escriben proyectos: así una orden equivocada no pisa otra cosa.
  if (extname(full).toLowerCase() !== '.primecut') fail('El archivo de proyecto tiene que terminar en .primecut.')
  return full
}

export function load(file: string): Session {
  const full = projectPath(file)
  if (!existsSync(full)) fail(`No existe el proyecto ${full}.`)
  const data = JSON.parse(readFileSync(full, 'utf8').replace(/^﻿/, ''))
  const parsed = parse(data)
  // Un proyecto reunido nombra sus archivos desde su carpeta.
  const media = parsed.media.map((m) => resolve(dirname(full), m))
  // Un fondo «Base 16x9.png» de un proyecto antiguo pasa a ser el fondo por defecto, que no es ningún archivo.
  const built = restore(parsed, media)
  const marks = Object.fromEntries(Object.entries(parsed.marks ?? {}).map(([i, v]) => [media[Number(i)], v]))
  const { version, media: _, clips, items, tracks, format, markers, marks: __, name, duration, sequences: ___, sequence: ____, ...rest } = data
  return { file: full, name: String(name ?? basename(full, '.primecut')), media: media.filter((m) => !isLegacyBase(m)), ...built, marks, rest }
}

/** Cuánto dura la pista principal: es lo que dura el video. */
export const seconds = (s: Session) => round(s.clips.reduce((sum, c) => sum + length(c), 0))

/** Las demás líneas de tiempo del proyecto se guardan como estaban; aquí se trabaja con la que se dejó abierta. */
function otherSequences(s: Session): Parameters<typeof serialize>[9] {
  const at = s.sequences?.findIndex((q) => q.id === s.sequence) ?? -1
  return s.sequences && at >= 0 ? { sequences: s.sequences.filter((q) => q.id !== s.sequence), sequence: { name: s.sequences[at].name, at } } : {}
}

export function save(s: Session): void {
  // Solo los archivos tienen ruta: los textos y los huecos no van en la lista.
  const known = new Set(s.media)
  const data = serialize(s.media, s.clips, s.items, (id) => (known.has(id) ? id : undefined), s.tracks, s.format, s.markers, (id) => s.marks?.[id], {}, otherSequences(s))
  mkdirSync(dirname(s.file), { recursive: true })
  // Antes de pisarlo se guarda lo que había (ver snapshots.ts): cualquier cambio de un agente se puede deshacer.
  try {
    snapshot(s.file)
  } catch {
    // Sin copia no se deja de guardar.
  }
  // Se escribe aparte y se cambia de nombre: no queda un proyecto a medias.
  const part = `${s.file}.tmp`
  writeFileSync(part, JSON.stringify({ ...s.rest, ...data, name: s.name, duration: seconds(s) }))
  renameSync(part, s.file)
}

// ---------- El fondo por defecto ----------

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type), data])
  let crc = 0xffffffff
  for (const byte of body) crc = CRC[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, body.length + 4)
  return out
}

/** Un PNG negro del tamaño pedido, sin depender de nada (el fondo del proyecto ya no lo necesita: sirve para fotos de prueba). */
export function blackPng(width: number, height: number): Buffer {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.set([8, 2, 0, 0, 0], 8)
  const pixels = Buffer.alloc((width * 3 + 1) * height)
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header), chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))])
}

export const SIZES: Record<string, [number, number]> = { '16:9': [1920, 1080], '9:16': [1080, 1920], '1:1': [1080, 1080], '4:5': [1080, 1350] }

const ratioOf = (value: string): Ratio =>
  RATIOS.some((r) => r.id === value) && SIZES[value] ? (value as Ratio) : fail(`Formato no válido «${value}». Usa ${Object.keys(SIZES).join(', ')}.`)

const remember = (s: Session, path: string) => {
  if (!s.media.includes(path)) s.media.push(path)
}

/** Una foto que se nombra (de ejemplo o de la biblioteca propia) en vez de dar su ruta. */
export const FOTO_CON_NOMBRE = /^(muestra|cara|mi-img):/

/** Para quien monta capas desde fuera de este archivo. */
export const fitTo = (s: Session, end: number) => fit(s, end)

/** Nombre, formato, duración, resolución y fotogramas por segundo de un proyecto ya hecho. */
export function settings(s: Session, how: { name?: string; format?: string; seconds?: number; fps?: number; resolution?: number; blur?: number; markers?: { en?: unknown; nombre?: unknown }[] }): void {
  if (how.markers !== undefined)
    s.markers = how.markers.map((m) => {
      if (typeof m.en !== 'number' || !Number.isFinite(m.en)) fail('Cada marcador es { en: segundo, nombre }.')
      return { id: nextId(), at: Math.max(0, round(m.en as number)), name: String(m.nombre ?? '') }
    })
  if (how.name !== undefined) s.name = how.name || s.name
  // El fondo por defecto no es una imagen: toma la forma del formato sin más.
  if (how.format !== undefined && how.format !== s.format) s.format = ratioOf(how.format)
  if (how.seconds !== undefined) setDuration(s, how.seconds)
  for (const [key, value, allowed] of [['fps', how.fps, [0, 24, 25, 30, 50, 60]], ['resolution', how.resolution, [0, 720, 1080, 1440, 2160]]] as const) {
    if (value === undefined) continue
    if (!(allowed as readonly number[]).includes(value)) fail(`Valores válidos: ${allowed.join(', ')} (0 = como los videos).`)
    const rest = { ...s.rest }
    if (value) rest[key] = value
    else delete rest[key]
    s.rest = rest
  }
  if (how.blur !== undefined) {
    if (!(how.blur >= 0 && how.blur <= 2)) fail('«desenfoque» va de 0 a 2: 1 es como siempre.')
    const rest = { ...s.rest }
    if (Math.abs(how.blur - 1) > 0.001) rest.blur = round(how.blur)
    else delete rest.blur
    s.rest = rest
  }
}

/** Alarga la pista principal hasta `end` con el fondo por defecto (negro, sin archivo). */
function fit(s: Session, end: number): void {
  const total = seconds(s)
  if (end <= total + 0.001) return
  const last = s.clips.at(-1)
  if (last && isBase(last)) {
    last.to = round(last.to + (end - total))
    last.canvas = last.to
  } else {
    const more = round(end - total)
    s.clips.push(defaultBase(more))
  }
}

export function setDuration(s: Session, value: number): void {
  if (!(value > 0)) fail('La duración tiene que ser mayor que cero.')
  const only = s.clips.length === 1 && isBase(s.clips[0])
  if (only) {
    s.clips[0].to = round(value)
    s.clips[0].canvas = s.clips[0].to
  } else if (value >= seconds(s)) fit(s, value)
  else fail('Con videos en la pista principal, solo se puede alargar.')
}

export function newProject(file: string, how: { name?: string; format?: string; seconds?: number; overwrite?: boolean } = {}): Session {
  const full = projectPath(file)
  if (existsSync(full) && !how.overwrite) fail(`Ya existe ${full}. Elige otro nombre o pide sobrescribirlo.`)
  const format = ratioOf(how.format ?? '16:9')
  const s: Session = { file: full, name: how.name || basename(full, '.primecut'), format, media: [], clips: [], items: [], tracks: {}, markers: [] }
  fit(s, how.seconds && how.seconds > 0 ? how.seconds : 10)
  save(s)
  return s
}

// ---------- Capas ----------

export interface Change {
  at?: number
  seconds?: number
  lane?: number
  text?: string
  second?: string
  colors?: string[]
  x?: number
  y?: number
  size?: number
  speed?: number
  /** Desenfoque de movimiento de una pieza: 1 = normal, 0 = sin él, hasta 6. */
  shutter?: number
  /** La estela de la capa entera: 0 a 6 (1 = normal). Vale para claves, animaciones y piezas. */
  estela?: number
  value?: number
  images?: string[]
  logo?: string | null
  logoColor?: string | null
  app?: string
  /** El guion de una pieza propia. */
  code?: string | null
  opacity?: number
  filter?: string | null
  /** Nombres, o { efecto, fuerza, velocidad, color, zona }. */
  effects?: unknown[]
  volume?: number
  /** Balance del sonido, de -1 (izquierda) a 1 (derecha). */
  pan?: number
}

export const file =(path: string) => {
  const full = resolve(path)
  if (!existsSync(full) || !statSync(full).isFile()) fail(`No existe el archivo ${full}.`)
  return full
}

const color = (value: string) => (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value) ? value : fail(`Color no válido «${value}»: usa #rrggbb.`))

/** Los cambios de una pieza o texto, comprobados, sobre la capa dada. */
export const applyChange = (s: Session, item: Item, change: Change) => apply(s, item, change)

function apply(s: Session, item: Item, change: Change): void {
  if (change.at !== undefined) item.at = Math.max(0, round(change.at))
  if (change.seconds !== undefined) {
    if (!(change.seconds > 0)) fail('La duración tiene que ser mayor que cero.')
    item.to = round(item.from + change.seconds)
  }
  if (change.lane !== undefined) {
    const allowed = item.lane < 0 ? AUDIO_LANES : VIDEO_LANES
    if (!allowed.includes(change.lane)) fail(`La pista ${change.lane} no vale para esta capa.`)
    item.lane = change.lane
  }
  if (change.opacity !== undefined) item.opacity = Math.max(0, Math.min(1, change.opacity))
  if (change.volume !== undefined) item.volume = Math.max(0, Math.min(2, change.volume))
  if (change.pan !== undefined) {
    const pan = Math.round(Math.max(-1, Math.min(1, change.pan)) * 100) / 100
    if (pan) item.pan = pan
    else delete item.pan
  }
  if (change.filter !== undefined) {
    if (!change.filter) delete item.filter
    else {
      const found = FILTERS.find((f) => plain(f.name) === plain(change.filter!)) ?? fail(`No existe el filtro «${change.filter}».`)
      item.filter = { id: found.id, amount: 1 }
    }
  }
  if (change.effects !== undefined) item.effects = effectsFrom(change.effects)
  if (change.estela !== undefined) {
    if (!(change.estela >= 0 && change.estela <= 6)) fail('«estela» va de 0 (sin desenfoque) a 6 (estela larga); 1 es la normal.')
    item.estela = change.estela
  }

  const title = item.title
  const wantsPiece = ['second', 'colors', 'speed', 'shutter', 'value', 'images', 'logo', 'logoColor', 'app', 'code'].some((k) => change[k as keyof Change] !== undefined)
  if (!title) {
    if (wantsPiece || change.text !== undefined || change.size !== undefined) fail('Esa capa no es una pieza ni un texto.')
    return
  }
  const next = { ...title }
  if (change.text !== undefined) next.text = change.text
  if (change.x !== undefined) next.x = change.x
  if (change.y !== undefined) next.y = change.y
  if (!title.graphic) {
    if (wantsPiece) fail('Eso es un texto: solo admite texto, posición, tamaño y duración.')
    if (change.size !== undefined) next.size = change.size
    item.title = next
    return
  }
  const graphic: Graphic = { ...title.graphic }
  if (change.size !== undefined) Object.assign(graphic, withSize(graphic, change.size))
  if (change.second !== undefined) graphic.second = change.second
  if (change.colors !== undefined) graphic.colors = change.colors.map(color)
  if (change.speed !== undefined) graphic.speed = change.speed
  if (change.shutter !== undefined) {
    if (!(change.shutter >= 0 && change.shutter <= MOST_SHUTTER)) fail(`«estela» va de 0 (sin desenfoque) a ${MOST_SHUTTER}; 1 es el normal.`)
    graphic.shutter = change.shutter
    delete graphic.blur
  }
  if (change.value !== undefined) graphic.value = change.value
  if (change.app !== undefined) {
    if (!APPS.some((a) => a.id === change.app)) fail(`No existe la app «${change.app}».`)
    graphic.app = change.app
  }
  if (change.images !== undefined) {
    if (change.images.length && !USES_IMAGES.includes(graphic.kind)) fail('Esa pieza no usa fotos.')
    // Las fotos de ejemplo («muestra:…», «cara:…») y las propias («mi-img:…») no son archivos: van tal cual.
    const named = (path: string) => FOTO_CON_NOMBRE.test(path)
    graphic.images = change.images.map((path) => (named(path) ? path : file(path)))
    graphic.images.filter((path) => !named(path)).forEach((path) => remember(s, path))
    delete graphic.auto
  }
  if (change.logo !== undefined) {
    if (change.logo && !TAKES_LOGO.has(graphic.kind)) fail('Esa pieza no tiene marca que cambiar.')
    if (change.logo) {
      graphic.logo = file(change.logo)
      remember(s, graphic.logo)
    } else delete graphic.logo
  }
  if (change.logoColor !== undefined) graphic.logoColor = change.logoColor ? color(change.logoColor) : undefined
  if (change.code !== undefined && graphic.kind === CAPA_HTML) {
    // El de una capa HTML es HTML, CSS y, si quiere, JavaScript: corre aislado y con el reloj del video (htmlguion.ts).
    if (change.code) {
      const problema = revisarHtml(change.code)
      if (problema) fail(problema)
      graphic.code = change.code
    } else delete graphic.code
  } else if (change.code !== undefined) {
    if (graphic.kind !== PIEZA_PROPIA) fail('Solo una pieza propia o una capa HTML llevan código: crea una con primecut_crear_pieza, o con «html» en primecut_capas.')
    if (change.code) {
      const problema = validarPieza(change.code)
      if (problema) fail(`El guion no vale (línea ${problema.linea}, columna ${problema.columna}): ${problema.mensaje}`)
      graphic.code = change.code
    } else delete graphic.code
  }
  item.title = { ...next, graphic }
}

/** Las capas en el orden en que se numeran: por segundo y, a igualdad, por pista. */
export const ordered = (s: Session) => [...s.items].sort((a, b) => a.at - b.at || b.lane - a.lane)

const layerOf = (s: Session, number: number): Item =>
  ordered(s)[number - 1] ?? fail(`No hay capa ${number}: el proyecto tiene ${s.items.length}.`)

/** Como al añadir en la aplicación: encima de lo que haya en ese rato. */
function laneAbove(items: Item[], from: number, to: number): number {
  const busy = items.filter((i) => i.lane > 0 && i.at < to && i.at + length(i) > from).map((i) => i.lane)
  return Math.min(VIDEO_LANES.length, Math.max(0, ...busy) + 1)
}

function place(s: Session, item: Item, wanted?: number): void {
  const audio = item.lane < 0
  const placed = connect(s.items, item.mediaId, length(item), item.at, audio, wanted)
  item.lane = placed.added.lane
  s.items.push(item)
}

export function addPiece(s: Session, kind: string, change: Change & { sound?: boolean } = {}): { capa: number; sonido: string | null } {
  const found = kindOf(kind)
  const title = lively(graphicTitle(kind, 'own'))
  const at = Math.max(0, round(change.at ?? 0))
  const background = isBackground(kind)
  // Un fondo llega hasta el final; lo demás dura lo que la pieza.
  const span = change.seconds ?? (background ? Math.max(round(seconds(s) - at), 4) : (kitKind(kind)?.seconds ?? 4))
  const item: Item = { ...newClip(TITLE, 3600), from: 0, to: round(span), muted: true, title, at, lane: 1 }
  const { lane, sound: _, ...rest } = change
  apply(s, item, { ...rest, at, seconds: span })
  if (lane !== undefined) {
    if (!VIDEO_LANES.includes(lane)) fail(`La pista ${lane} no vale para una pieza.`)
    place(s, item, lane)
  } else if (background) {
    // Los fondos van debajo de todo: lo que ya había en ese rato sube una pista.
    for (const other of s.items)
      if (other.lane > 0 && other.at < at + span && other.at + length(other) > at) other.lane = Math.min(VIDEO_LANES.length, other.lane + 1)
    s.items.push(item)
  } else {
    item.lane = laneAbove(s.items, at, at + span)
    s.items.push(item)
  }
  fit(s, at + span)

  let sounded: string | null = null
  const choice = change.sound === false ? null : soundFor(kind, found.group)
  const path = choice ? (sound(choice.group, choice.name) ?? (choice.also ? sound(...choice.also) : undefined)) : undefined
  if (path) {
    remember(s, path)
    const link = freshLink(s.items)
    item.link = link
    const audio: Item = { ...newClip(path, 3600), from: 0, to: round(Math.min(audioSeconds(path) ?? 1, span)), at, lane: -1, volume: 0.8, duck: false, sfxOf: link }
    place(s, audio)
    sounded = basename(path, extname(path))
  }
  return { capa: ordered(s).indexOf(item) + 1, sonido: sounded }
}

export function addText(s: Session, text: string, how: Change & { style?: string } = {}): { capa: number } {
  if (!text.trim()) fail('Falta el texto.')
  const style = how.style ?? 'title'
  if (!STYLES.some((x) => x.id === style)) fail(`No existe el estilo «${style}».`)
  const at = Math.max(0, round(how.at ?? 0))
  const span = how.seconds ?? 3
  const item: Item = { ...newClip(TITLE, 3600), from: 0, to: round(span), muted: true, title: styled(style, text), at, lane: 1 }
  const { lane, ...rest } = how
  apply(s, item, { ...rest, text, at, seconds: span })
  if (lane !== undefined) {
    if (!VIDEO_LANES.includes(lane)) fail(`La pista ${lane} no vale para un texto.`)
    place(s, item, lane)
  } else {
    item.lane = laneAbove(s.items, at, at + span)
    s.items.push(item)
  }
  fit(s, at + span)
  return { capa: ordered(s).indexOf(item) + 1 }
}

export function updateLayer(s: Session, number: number, change: Change): void {
  const item = layerOf(s, number)
  const before = item.at
  apply(s, item, change)
  // El sonido de la pieza la sigue.
  if (item.link !== undefined && item.at !== before)
    for (const other of s.items) if (other.sfxOf === item.link) other.at = Math.max(0, round(other.at + item.at - before))
  if (item.lane > 0) fit(s, item.at + length(item))
}

export function removeLayer(s: Session, number: number): void {
  const item = layerOf(s, number)
  s.items = s.items.filter((i) => i !== item && !(item.link !== undefined && i.sfxOf === item.link))
}

/** El número de una capa dada por número o por nombre. */
export function layerNumber(s: Session, what: number | string): number {
  if (typeof what === 'number' || /^\s*\d+\s*$/.test(what)) return Number(what)
  const found = ordered(s).flatMap((item, i) => (item.name === what ? [i + 1] : []))
  if (!found.length) throw new UsageError(`No hay ninguna capa «${what}». Mira los nombres con primecut_ver.`)
  if (found.length > 1) throw new UsageError(`Hay ${found.length} capas llamadas «${what}» (números ${found.join(', ')}): di el número.`)
  return found[0]
}

/** Quita varias capas por número o nombre, resueltas todas antes de quitar la primera. Devuelve sus nombres. */
export function removeLayers(s: Session, which: (number | string)[]): string[] {
  if (!which.length) throw new UsageError('Di qué capa quitar: «capa» (número o nombre) o «capas» (varias).')
  const all = ordered(s)
  const found = new Set<Item>()
  for (const what of which) {
    if (typeof what === 'number' || /^\s*\d+\s*$/.test(what)) {
      found.add(layerOf(s, Number(what)))
      continue
    }
    const exact = all.filter((i) => i.name === what)
    const parts = exact.length ? exact : all.filter((i) => i.name?.startsWith(`${what}:`))
    if (!parts.length) throw new UsageError(`No hay ninguna capa «${what}». Mira los nombres con primecut_ver.`)
    if (exact.length > 1) throw new UsageError(`Hay ${exact.length} capas llamadas «${what}» (números ${exact.map((i) => all.indexOf(i) + 1).join(', ')}): di el número.`)
    for (const item of parts) found.add(item)
  }
  for (const item of found) if (s.items.includes(item)) removeLayer(s, ordered(s).indexOf(item) + 1)
  return [...found].map((i) => i.name ?? '(sin nombre)')
}

/** Tu logo en todas las piezas con marca. Devuelve en cuántas. */
/** Pone el logo en todas las piezas con marca; con `palette` (los colores del logo), las piezas los toman. */
export function setLogo(s: Session, path: string, logoColor?: string, palette?: LogoPalette): number {
  const full = file(path)
  let count = 0
  for (const item of s.items) {
    const graphic = item.title?.graphic
    if (!graphic || !TAKES_LOGO.has(graphic.kind)) continue
    const colors = palette && graphic.colors?.length ? pieceColorsFromLogo(graphic.kind, graphic.colors, palette) : graphic.colors
    item.title = { ...item.title!, graphic: { ...graphic, logo: full, logoColor: logoColor ? color(logoColor) : undefined, ...(colors ? { colors } : {}) } }
    count++
  }
  if (count) remember(s, full)
  return count
}

// ---------- Videos, fotos y sonidos del usuario ----------

function probe(): string {
  const near = [process.env.FFPROBE, join(ROOT, 'app', 'ffprobe.exe'), join(APP_FOLDER, 'ffprobe.exe'), join(APP_FOLDER, 'ffprobe'), join(process.env.LOCALAPPDATA ?? '', 'Programs', 'Prime Cut Pro', 'ffprobe.exe')]
  return near.find((p) => p && existsSync(p)) ?? 'ffprobe'
}

/** Lo que dura un archivo de video o de sonido; undefined si no se puede saber. */
export function audioSeconds(path: string): number | undefined {
  const out = spawnSync(probe(), ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], { encoding: 'utf8' })
  const value = Number(out.stdout?.trim())
  return out.status === 0 && value > 0 ? value : undefined
}

const PICTURES = ['.jpg', '.jpeg', '.jfif', '.png', '.webp', '.avif', '.heic', '.heif', '.bmp', '.tif', '.tiff', '.svg']

export function addMedia(s: Session, path: string, how: { at?: number; seconds?: number; track?: 'principal' | 'encima' | 'audio'; volume?: number; from?: number } = {}) {
  const full = file(path)
  const ext = extname(full).toLowerCase()
  const picture = PICTURES.includes(ext)
  const track = how.track ?? (AUDIO.includes(ext) ? 'audio' : 'encima')
  const own = picture ? (how.seconds ?? 3) : (audioSeconds(full) ?? how.seconds)
  if (!own) fail('No se pudo saber cuánto dura: instala FFmpeg o indica los segundos.')
  // Desde qué segundo del archivo se usa.
  const skip = picture ? 0 : Math.max(0, Math.min(own! - 0.05, how.from ?? 0))
  const span = round(picture ? own! : Math.min(how.seconds ?? own! - skip, own! - skip))
  remember(s, full)
  if (track === 'principal') {
    if (AUDIO.includes(ext)) fail('Un sonido va en una pista de audio, no en la principal.')
    // El primer video sustituye al lienzo negro.
    const onlyBase = s.clips.length > 0 && s.clips.every(isBase)
    const previous = onlyBase ? seconds(s) : 0
    if (onlyBase) s.clips = []
    s.clips.push({ ...newClip(full, 3600), from: skip, to: round(skip + span), volume: how.volume ?? 1, muted: false })
    // Si había capas más largas que el video, el negro sigue detrás.
    const longest = s.items.reduce((most, i) => (i.lane > 0 ? Math.max(most, i.at + length(i)) : most), 0)
    if (previous) fit(s, longest)
    return { pista: 'principal', segundos: span }
  }
  const at = Math.max(0, round(how.at ?? 0))
  const audio = track === 'audio'
  const item: Item = { ...newClip(full, 3600), from: skip, to: round(skip + span), at, lane: audio ? -1 : 1, volume: how.volume ?? 1, muted: false }
  place(s, item)
  if (!audio) fit(s, at + span)
  return { capa: ordered(s).indexOf(item) + 1, pista: item.lane, segundos: span }
}

// ---------- Plantillas ----------

/** Monta un proyecto listo en un archivo nuevo, con su audio si está en la biblioteca. */
export function fromTemplate(id: string, target: string, how: { name?: string; overwrite?: boolean; photos?: string[] } = {}) {
  const ready = READY.find((r) => r.id === id) ?? fail(`No existe la plantilla «${id}».`)
  const plan: MotionPlan = ready.plan((how.photos ?? []).map(file))
  const full = projectPath(target)
  if (existsSync(full) && !how.overwrite) fail(`Ya existe ${full}. Elige otro nombre o pide sobrescribirlo.`)
  const s: Session = { file: full, name: how.name || ready.name, format: ratioOf(plan.ratio), media: [], clips: [], items: [], tracks: {}, markers: [], ...(plan.fps ? { rest: { fps: plan.fps } } : {}) }
  fit(s, plan.seconds)
  ;(how.photos ?? []).forEach((p) => remember(s, resolve(p)))
  s.items = plan.items.map((i) => ({ ...i }))

  const missing: string[] = []
  const put = (path: string | undefined, at: number, span: number, extra: Partial<Item>) => {
    if (!path) return
    remember(s, path)
    const own = audioSeconds(path)
    const most = Math.min(span, plan.seconds - at, extra.from === undefined && own ? own : span)
    if (most <= 0.01) return
    const from = extra.from ?? 0
    const item: Item = { ...newClip(path, 3600), at: round(at), lane: -1, duck: false, ...extra, from, to: round(from + most) }
    place(s, item)
  }
  const audioOf = (group: string, name: string) => {
    const path = sound(group, name)
    if (!path) missing.push(`${group}/${name}`)
    return path
  }
  const original = plan.original ? audioOf('Audio original', plan.original) : undefined
  if (original && plan.cuts) for (const [from, to, at] of plan.cuts) put(original, at, to - from, { from, volume: 1 })
  else if (original) put(original, 0, plan.seconds, { volume: 1 })
  if (!original && plan.music) put(audioOf(...MUSIC[plan.music]), plan.musicAt ?? 0, plan.seconds - (plan.musicAt ?? 0), { volume: 0.5 })
  if (!original || plan.effects)
    for (const cue of plan.sounds) {
      const [folder, names] = REAL[cue.id] ?? ['', []]
      const [group, name] = LIBRARY[cue.id] ?? ['', '']
      const path = names.map((n) => sound(folder, n)).find(Boolean) ?? (group ? sound(group, name) : undefined)
      put(path, cue.at, cue.seconds ?? 1.5, { volume: original ? 0.35 : 0.55 })
    }
  save(s)
  return { session: s, sinAudio: [...new Set(missing)] }
}

// ---------- Resumen y abrir ----------

/** El recorte de una persona contado con palabras: si está analizado, si se ve y cómo va su borde. */
export function cutoutWords(s: Session, c: Session['clips'][number]) {
  const k = c.cutout!
  return {
    activo: k.on,
    contraer: k.grow,
    suavizar: k.soft,
    plumado: k.feather,
    halo: k.halo,
    analisis: !existsSync(k.matte) ? 'falta el archivo del recorte: vuelve a analizar' : k.of && k.of !== c.mediaId ? 'desactualizado: el video cambió, vuelve a analizar' : 'listo',
  }
}

export function describe(s: Session) {
  let at = 0
  const main = s.clips.map((c) => {
    // El fondo por defecto sale como «fondo»: es negro, no es un archivo y crece con las capas.
    const named = { ...(c.name ? { nombre: c.name } : {}), ...(c.tag ? { colorTarjeta: c.tag } : {}) }
    // Una forma, un texto o una pieza que hace de base (pista «principal» en primecut_capas) dice qué es.
    const capa = c.title ? (c.title.graphic ? `pieza ${c.title.graphic.kind}` : c.title.shape ? 'forma' : `texto «${c.title.text.slice(0, 40)}»`) : undefined
    const entry = isBase(c)
      ? { en: round(at), segundos: round(length(c)), fondo: true, archivo: '(fondo negro)', ...named }
      : capa
        ? { en: round(at), segundos: round(length(c)), capa, ...named }
        : { en: round(at), segundos: round(length(c)), archivo: c.mediaId ? basename(c.mediaId) : '(hueco)', ...named, ...(c.cutout ? { sinFondo: cutoutWords(s, c) } : {}) }
    at += length(c)
    return entry
  })
  return {
    archivo: s.file,
    nombre: s.name,
    formato: s.format,
    segundos: seconds(s),
    principal: main,
    capas: ordered(s).map((item, i) => {
      const graphic = item.title?.graphic
      return {
        capa: i + 1,
        ...(item.name ? { nombreDeCapa: item.name } : {}),
        ...(item.tag ? { colorTarjeta: item.tag } : {}),
        ...(item.inner ? { compuesto: item.inner.clips.length + item.inner.items.length } : {}),
        en: item.at,
        segundos: round(length(item)),
        pista: item.lane,
        ...(layerBlur(item) > 0 ? { estela: Math.round(layerBlur(item) * 100) / 100 } : {}),
        ...(item.cutout ? { sinFondo: cutoutWords(s, item) } : {}),
        ...(item.behind ? { detras: item.behind.link === undefined ? true : ordered(s).findIndex((x) => x.link === item.behind!.link) + 1 } : {}),
        ...(graphic
          ? {
              pieza: graphic.kind,
              nombre: GRAPHICS.find((g) => g.kind === graphic.kind)?.name,
              ...(item.title!.text ? { texto: item.title!.text } : {}),
              ...(graphic.second ? { segundoTexto: graphic.second } : {}),
              ...(graphic.logo ? { logo: basename(graphic.logo) } : {}),
              ...(TAKES_PHOTOS.includes(graphic.kind) || graphic.images?.length ? { fotos: graphic.images?.length ?? 0 } : {}),
            }
          : item.title
            ? { texto: item.title.text }
            : item.cam
              ? // Una cámara: de qué tipo, con qué lente y si cuenta (ver primecut_catalogo, «camaras»).
                { camara: kindName(item), lente: `${item.look?.lens ?? 50} mm`, activa: !item.hidden }
              : { [item.lane < 0 ? 'sonido' : 'archivo']: basename(item.mediaId) }),
      }
    }),
    faltan: s.media.filter((m) => !existsSync(m)),
  }
}

/** Dónde está la aplicación, por orden: la indicada, la compilada en este repositorio y la instalada. */
export function appCommands(): [string, string[]][] {
  const found: [string, string[]][] = []
  const dotnet = join(process.env.ProgramFiles ?? 'C:\\Program Files', 'dotnet', 'dotnet.exe')
  const through = (library: string): [string, string[]] => [existsSync(dotnet) ? dotnet : 'dotnet', [library]]
  // Un .exe compilado que necesita el .NET del equipo se lanza con el de Program Files: lanzado
  // solo, obedece a DOTNET_ROOT y, si apunta a otra versión, se queda esperando en un aviso.
  const direct = (exe: string): [string, string[]] => {
    const library = exe.replace(/\.exe$/i, '.dll')
    return needsDotnet(exe) && existsSync(library) && existsSync(dotnet) ? through(library) : [exe, []]
  }
  // También vale la carpeta donde está.
  const asked = process.env.PRIMECUT_APP
  const own = asked && ['Prime Cut Pro.exe', 'PrimeCutPro'].map((name) => join(asked, name)).find((exe) => existsSync(exe)) || asked
  if (own && existsSync(own) && !statSync(own).isDirectory()) found.push(own.toLowerCase().endsWith('.dll') ? through(own) : direct(own))
  const built = join(ROOT, 'src', 'PrimeCut.App', 'bin', 'Release', 'net10.0-windows', 'Prime Cut Pro.dll')
  if (existsSync(built)) found.push(through(built))
  // Cuando esto viaja con la aplicación, la tiene al lado.
  const beside = join(APP_FOLDER, 'Prime Cut Pro.exe')
  if (existsSync(beside)) found.push(direct(beside))
  const installed = join(process.env.LOCALAPPDATA ?? '', 'Programs', 'Prime Cut Pro', 'Prime Cut Pro.exe')
  if (existsSync(installed)) found.push(direct(installed))
  return found
}

/** ¿Esa aplicación necesita el .NET instalado? La publicada lo lleva dentro. */
function needsDotnet(exe: string): boolean {
  try {
    const config: unknown = JSON.parse(readFileSync(exe.replace(/\.exe$/i, '.runtimeconfig.json'), 'utf8'))
    const options = (config as { runtimeOptions?: Record<string, unknown> } | null)?.runtimeOptions
    return Boolean(options?.framework ?? options?.frameworks)
  } catch {
    // Sin ese archivo al lado (publicada en un solo .exe) no hay nada que preparar.
    return false
  }
}

export const appCommand = (): [string, string[]] | null => appCommands()[0] ?? null

export function openInApp(path: string): { abierto: string; con: string } {
  const full = load(path).file
  const command = appCommand() ?? fail('No encuentro la aplicación. Compílala con run.cmd o indica PRIMECUT_APP.')
  const [exe, args] = command!
  spawn(exe, [...args, full], { detached: true, stdio: 'ignore' }).unref()
  return { abierto: full, con: args[0] ?? exe }
}
