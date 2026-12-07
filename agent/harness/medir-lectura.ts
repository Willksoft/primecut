#!/usr/bin/env node
/**
 * Cuánto tarda la IA leyendo, sacado de los registros del harness (`harness/registro.jsonl`): lo que tarda en contestar
 * la primera vez, el tiempo hasta su primera orden de trabajo y lo que pidió antes, y lo que suman en toda la sesión
 * los pasos en los que solo lee (guías, ayuda de órdenes y catálogo). El registro corta los resultados, así que lo
 * leído se cuenta en tokens: lo que crece el contexto después de cada paso de leer.
 *
 *   node agent/harness/medir-lectura.ts                       todas las sesiones de Documentos\Prime Cut Pro\Harness
 *   node agent/harness/medir-lectura.ts <carpeta|registro.jsonl>… [--json]
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { projectFolder } from '../core.ts'
import { GATE } from '../mcp-compact.ts'

export type GrupoLectura = 'guias' | 'ayuda' | 'catalogo'

/** Las órdenes que solo leen. La puerta cuenta como ayuda salvo cuando ejecuta otra orden (ver `grupoDeLlamada`). */
const GRUPOS: Record<string, GrupoLectura> = {
  primecut_guia: 'guias',
  primecut_diagnostico: 'ayuda',
  [GATE]: 'ayuda',
  primecut_catalogo: 'catalogo',
  primecut_pieza: 'catalogo',
  primecut_plantillas: 'catalogo',
  primecut_muestrario: 'catalogo',
}

/** El grupo de lectura de una llamada, o `undefined` si trabaja (cambia el proyecto, mira cuadros, mide…). */
export function grupoDeLlamada(herramienta: string, datos: string): GrupoLectura | undefined {
  if (herramienta !== GATE) return GRUPOS[herramienta]
  let a: unknown
  try {
    a = JSON.parse(datos)
  } catch {
    return 'ayuda' // sin datos legibles la puerta solo pudo dar la lista
  }
  const d = typeof a === 'object' && a !== null ? (a as { orden?: unknown; datos?: unknown; detalle?: unknown }) : {}
  // Sin «orden» lista, sin «datos» (o con «detalle») explica; con «datos» ejecuta esa orden.
  if (typeof d.orden !== 'string' || d.datos === undefined || d.detalle === true) return 'ayuda'
  return d.orden === GATE ? undefined : GRUPOS[d.orden]
}

export interface MedidaLectura {
  carpeta: string
  modelo: string
  encargo: string
  /** Segundos de toda la sesión. */
  segundos: number
  pasos: number
  /** Tokens de la primera petición: instrucciones, órdenes y encargo. */
  contextoInicial: number
  /** Segundos que tarda el modelo en contestar la primera vez. */
  primeraRespuesta: number
  /** Segundos hasta su primera orden de trabajo (sin valor si no llegó a trabajar). */
  hastaTrabajar?: number
  primeraOrden?: string
  /** Pasos en los que solo leyó antes de esa orden, y lo que pidió en ellos. */
  pasosAlEmpezar: number
  leidoAlEmpezar: string[]
  contextoAlTrabajar?: number
  /** Los pasos de toda la sesión en los que solo lee: cuánto suman, cuánto de eso son las órdenes y los tokens que entran. */
  soloLeer: { pasos: number; segundos: number; ordenes: number; porcentaje: number; tokens: number }
  lecturas: Record<GrupoLectura, number>
}

interface Llamada {
  id: string
  herramienta: string
  datos: string
  grupo?: GrupoLectura
  en: number
  ms: number
}
interface Paso {
  en: number
  modeloMs: number
  contexto: number
  llamadas: Llamada[]
}
type Evento = Record<string, unknown> & { en: number; tipo: string }

const texto = (v: unknown): string => (typeof v === 'string' ? v : '')
const numero = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const segundos = (ms: number): number => Math.round(ms / 100) / 10

/** Cómo se nombra una llamada en el informe: guia:recrear, catalogo:fotos, ayuda:capas (pidió su detalle) o capas. */
function nombre(l: Llamada): string {
  const campo = (clave: string): string | undefined => new RegExp(`"${clave}":"([^"]+)"`).exec(l.datos)?.[1].replace('primecut_', '')
  if (l.herramienta === GATE) return l.grupo === 'ayuda' ? `ayuda:${campo('orden') ?? 'lista'}` : (campo('orden') ?? 'mas')
  const detalle = campo('tema') ?? campo('tipo') ?? campo('que')
  return `${l.herramienta.replace('primecut_', '')}${detalle ? `:${detalle}` : ''}`
}

function eventosDe(registro: string): Evento[] {
  const eventos: Evento[] = []
  for (const linea of registro.split('\n')) {
    if (!linea.trim()) continue
    let e: unknown
    try {
      e = JSON.parse(linea)
    } catch {
      continue // una línea cortada al final de una sesión interrumpida
    }
    if (typeof e !== 'object' || e === null) continue
    const crudo = e as Record<string, unknown>
    const en = Date.parse(texto(crudo.en))
    if (Number.isFinite(en)) eventos.push({ ...crudo, en, tipo: texto(crudo.tipo) })
  }
  return eventos
}

/** La medida de una sesión a partir del texto de su registro, o `undefined` si no llegó a pedir nada al modelo. */
export function medirRegistro(registro: string, carpeta = ''): MedidaLectura | undefined {
  const eventos = eventosDe(registro)
  const inicio = eventos.find((e) => e.tipo === 'inicio')
  if (!inicio) return undefined
  const pasos: Paso[] = []
  const porId = new Map<string, Llamada>()
  for (const e of eventos) {
    const actual = pasos.at(-1)
    if (e.tipo === 'paso') pasos.push({ en: e.en, modeloMs: 0, contexto: 0, llamadas: [] })
    else if (e.tipo === 'tokens' && actual) {
      actual.modeloMs = e.en - actual.en
      actual.contexto = numero(e.contexto)
    } else if (e.tipo === 'llamada' && actual) {
      const l: Llamada = { id: texto(e.id), herramienta: texto(e.herramienta), datos: texto(e.datos), en: e.en, ms: 0 }
      l.grupo = grupoDeLlamada(l.herramienta, l.datos)
      actual.llamadas.push(l)
      porId.set(l.id, l)
    } else if (e.tipo === 'resultado') {
      const l = porId.get(texto(e.id))
      if (l) l.ms = numero(e.ms)
    }
  }
  if (!pasos.some((p) => p.contexto > 0)) return undefined
  const fin = (eventos.find((e) => e.tipo === 'fin') ?? eventos[eventos.length - 1]).en
  const duracion = (i: number): number => (i + 1 < pasos.length ? pasos[i + 1].en : fin) - pasos[i].en
  const iTrabajo = pasos.findIndex((p) => p.llamadas.some((l) => l.grupo === undefined))
  const primera = iTrabajo < 0 ? undefined : pasos[iTrabajo].llamadas.find((l) => l.grupo === undefined)
  const antes = iTrabajo < 0 ? pasos : pasos.slice(0, iTrabajo)
  const soloLeer = pasos.map((p, i) => ({ p, i })).filter(({ p }) => p.llamadas.length > 0 && p.llamadas.every((l) => l.grupo !== undefined))
  const msSoloLeer = soloLeer.reduce((a, { i }) => a + duracion(i), 0)
  const lecturas = pasos.flatMap((p) => p.llamadas).filter((l) => l.grupo !== undefined)
  return {
    carpeta,
    modelo: texto(inicio.modelo),
    encargo: texto(eventos.find((e) => e.tipo === 'encargo')?.encargo),
    segundos: segundos(fin - inicio.en),
    pasos: pasos.length,
    contextoInicial: pasos[0].contexto,
    primeraRespuesta: segundos(pasos[0].modeloMs),
    hastaTrabajar: primera ? segundos(primera.en - inicio.en) : undefined,
    primeraOrden: primera ? nombre(primera) : undefined,
    pasosAlEmpezar: antes.length,
    leidoAlEmpezar: antes.flatMap((p) => p.llamadas).map(nombre),
    contextoAlTrabajar: iTrabajo < 0 ? undefined : pasos[iTrabajo].contexto,
    soloLeer: {
      pasos: soloLeer.length,
      segundos: segundos(msSoloLeer),
      // Las órdenes de un paso van a la vez: cuenta la más larga.
      ordenes: segundos(soloLeer.reduce((a, { p }) => a + Math.max(...p.llamadas.map((l) => l.ms)), 0)),
      porcentaje: Math.round((100 * msSoloLeer) / Math.max(1, fin - inicio.en)),
      tokens: soloLeer.reduce((a, { i }) => a + (i + 1 < pasos.length ? Math.max(0, pasos[i + 1].contexto - pasos[i].contexto) : 0), 0),
    },
    lecturas: {
      guias: lecturas.filter((l) => l.grupo === 'guias').length,
      ayuda: lecturas.filter((l) => l.grupo === 'ayuda').length,
      catalogo: lecturas.filter((l) => l.grupo === 'catalogo').length,
    },
  }
}

/** Los registros de lo que se pide: un registro, la carpeta de una sesión o una carpeta con sesiones dentro. */
export function registrosDe(rutas: readonly string[]): string[] {
  const deCarpeta = (c: string): string | undefined => {
    const r = join(c, 'harness', 'registro.jsonl')
    return existsSync(r) ? r : undefined
  }
  return rutas.flatMap((ruta) => {
    if (!existsSync(ruta)) throw new Error(`No existe: ${ruta}`)
    if (!statSync(ruta).isDirectory()) return [ruta]
    const propio = deCarpeta(ruta)
    if (propio) return [propio]
    return readdirSync(ruta)
      .sort()
      .map((n) => join(ruta, n))
      .filter((c) => statSync(c).isDirectory())
      .flatMap((c) => deCarpeta(c) ?? [])
  })
}

const coma = (n: number): string => String(n).replace('.', ',')
const pasos = (n: number): string => `${n} ${n === 1 ? 'paso' : 'pasos'}`

/** El informe de una sesión en tres líneas. */
export function informe(m: MedidaLectura): string {
  const leyendo = m.pasosAlEmpezar ? `tras ${pasos(m.pasosAlEmpezar)} leyendo` : 'sin leer antes'
  const trabajo =
    m.hastaTrabajar === undefined
      ? `no llegó a trabajar (${pasos(m.pasosAlEmpezar)} leyendo)`
      : `primera orden de trabajo a los ${coma(m.hastaTrabajar)} s (${m.primeraOrden}) ${leyendo}` +
        (m.leidoAlEmpezar.length ? `: ${m.leidoAlEmpezar.join(', ')}` : '') +
        (m.contextoAlTrabajar ? `; contexto ${m.contextoAlTrabajar} tokens` : '')
  const s = m.soloLeer
  return [
    `${m.carpeta} (${m.modelo}, ${coma(m.segundos)} s, ${pasos(m.pasos)})`,
    `  al empezar: contesta a los ${coma(m.primeraRespuesta)} s con ${m.contextoInicial} tokens de instrucciones, órdenes y encargo; ${trabajo}`,
    `  en toda la sesión: ${pasos(s.pasos)} solo de leer, ${coma(s.segundos)} s (${s.porcentaje} %; las órdenes ${coma(s.ordenes)} s, el resto es el modelo), ` +
      `unos ${s.tokens} tokens; lecturas: ${m.lecturas.guias} de guías, ${m.lecturas.ayuda} de ayuda y ${m.lecturas.catalogo} de catálogo`,
  ].join('\n')
}

function principal(args: string[]): void {
  const json = args.includes('--json')
  const rutas = args.filter((a) => a !== '--json')
  const registros = registrosDe(rutas.length ? rutas : [join(projectFolder(), 'Harness')])
  const medidas = registros.flatMap((r) => medirRegistro(readFileSync(r, 'utf8'), basename(dirname(dirname(r)))) ?? [])
  if (json) process.stdout.write(`${JSON.stringify(medidas, null, 1)}\n`)
  else process.stdout.write(medidas.length ? `${medidas.map(informe).join('\n\n')}\n` : 'No hay registros del harness con pasos del modelo.\n')
}

const llamado = process.argv[1] ? resolve(process.argv[1]).toLowerCase() : ''
if (llamado === fileURLToPath(import.meta.url).toLowerCase()) {
  try {
    principal(process.argv.slice(2))
  } catch (e) {
    process.stderr.write(`${(e as Error).message}\n`)
    process.exitCode = 1
  }
}
