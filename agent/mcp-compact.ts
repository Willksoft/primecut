/**
 * El perfil compacto del servidor MCP: en `tools/list` se ofrecen solo las órdenes imprescindibles
 * para montar motion graphics y una orden puerta (`primecut_mas`) que lista las demás, da el detalle
 * de una o la ejecuta. Así una IA no empieza con 56.000 caracteres de descripciones. Llamar a
 * cualquier orden por su nombre sigue funcionando aunque no esté en la lista.
 */
import { optObjects, optStr, string, boolean, type Args, type Tool } from './toolkit.ts'
import { UsageError } from './core.ts'
import { referenceOf } from './tool-guide.ts'

/** Las que se enseñan siempre. Lo nuevo de otros temas queda detrás de la puerta si no está aquí. */
export const COMPACT_NAMES = [
  'primecut_guia',
  'primecut_diagnostico',
  'primecut_catalogo',
  'primecut_muestrario',
  'primecut_pieza',
  'primecut_nuevo',
  'primecut_capas',
  'primecut_ver',
  'primecut_ver_cuadros',
  'primecut_analizar_video',
  // Recrear es mirar la referencia, medir su ritmo y compararse cuadro a cuadro: muchos clientes solo dejan llamar a
  // las órdenes de la lista, y estas tres se usan a cada paso.
  'primecut_cuadros_video',
  'primecut_cadencia',
  'primecut_comparar',
  'primecut_estudiar',
  'primecut_borrador',
  'primecut_escenas',
  'primecut_unir',
  'primecut_crear_pieza',
  'primecut_exportar',
]

export const GATE = 'primecut_mas'

/** ¿Se pide la lista completa? `--todas` o PRIMECUT_MCP_TODAS=1. */
export const wantsAll = (): boolean => process.argv.includes('--todas') || /^(1|true|si|sí)$/i.test(process.env.PRIMECUT_MCP_TODAS ?? '')

/** La lista que sale en tools/list. La puerta va siempre. */
export function toolsForList(tools: readonly Tool[], complete = wantsAll()): Tool[] {
  if (complete) return [...tools]
  const wanted = new Set(COMPACT_NAMES)
  return tools.filter((t) => wanted.has(t.name) || t.name === GATE)
}

/** Un esquema sin «aliases»: solo los entiende Prime Cut Pro, que los acepta igual al llamar. */
export function withoutAliases(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutAliases)
  if (typeof value !== 'object' || value === null) return value
  return Object.fromEntries(Object.entries(value as Record<string, unknown>).filter(([k]) => k !== 'aliases').map(([k, v]) => [k, withoutAliases(v)]))
}

/**
 * El esquema de entrada de una orden tal como lo publica el servidor: JSON Schema sin claves propias (Gemini y otros
 * clientes estrictos rechazan las que no conocen) y sin «required» vacío.
 */
export function inputSchemaOf(tool: Tool): Record<string, unknown> {
  return { type: 'object', properties: withoutAliases(tool.properties), ...(tool.required?.length ? { required: tool.required } : {}), additionalProperties: false }
}

/** Una línea: qué hace, sin el resto de la descripción. */
export function lineOf(tool: Tool): string {
  const first = tool.description.split(/\n/)[0]
  const sentence = first.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? first
  return sentence.length > 180 ? `${sentence.slice(0, 177)}…` : sentence
}

/**
 * La orden puerta. Sin `orden` lista todas; con `orden` y sin `datos` da el detalle; con `datos`
 * ejecuta esa orden. Los datos se pasan tal cual a la orden de verdad.
 */
export function gateTool(all: () => readonly Tool[], run: (name: string, args: unknown) => unknown): Tool {
  return {
    name: GATE,
    description:
      'La puerta a TODAS las órdenes de Prime Cut Pro. Sin datos: una línea por orden (las que no salen en tools/list incluidas). Con «orden» y sin «datos»: el detalle de esa orden (datos y tipos). Con «orden» y «datos»: la ejecuta, igual que llamarla por su nombre. Úsala para descubrir y usar todo lo que no está a la vista, sin perder ninguna capacidad.',
    properties: {
      orden: string('Nombre de la orden (p. ej. primecut_acciones). Sin ella, lista todas.'),
      datos: { type: 'object', description: 'Datos de esa orden, como si la llamaras directamente: {"proyecto": "…"}' },
      detalle: boolean('Con «orden»: true para el detalle aunque mandes «datos» (no ejecuta).'),
    },
    run: (a: Args) => {
      const tools = all()
      const name = optStr(a.orden, 'orden')
      if (!name) return { total: tools.filter((t) => t.name !== GATE).length, ordenes: tools.filter((t) => t.name !== GATE).map((t) => ({ nombre: t.name, linea: lineOf(t) })) }
      const tool = tools.find((t) => t.name === name)
      if (!tool) {
        const lower = name.toLowerCase().replace(/^primecut[_\-\s]*/, '')
        const guess = tools.find((t) => t.name.toLowerCase().replace(/^primecut_/, '') === lower)
        throw new UsageError(`No existe la orden «${name}».${guess ? ` ¿Quisiste decir «${guess.name}»?` : ''} Pide la lista con ${GATE} sin datos.`)
      }
      if (tool.name === GATE) throw new UsageError('La puerta no se llama a sí misma: di el nombre de otra orden.')
      if (a.datos === undefined || a.detalle === true) return { orden: tool.name, detalle: referenceOf(tools, tool.name) }
      const datos = optObjects([a.datos], 'datos')?.[0]
      if (!datos) throw new UsageError('«datos» tiene que ser un objeto {"nombre": valor}.')
      return run(tool.name, datos)
    },
  }
}
