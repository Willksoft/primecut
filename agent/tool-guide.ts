/** La lista corta de órdenes y el detalle de una, escritos a partir de las propias órdenes. */
import { UsageError } from './core.ts'
import type { Tool } from './tools.ts'

type Schema = Record<string, unknown>

const typeOf = (schema: Schema): string => {
  const items = schema.items as Schema | undefined
  const base = schema.type === 'array' ? `lista de ${(items?.anyOf as Schema[] | undefined)?.map((a) => a.type).join(' o ') ?? items?.type ?? 'texto'}` : String(schema.type)
  return schema.enum ? `${base}: ${(schema.enum as string[]).join(' | ')}` : base
}

const section = (t: Tool): string[] => [
  `## ${t.name}`,
  '',
  t.description,
  '',
  ...(Object.keys(t.properties).length
    ? Object.entries(t.properties).map(([key, schema]) => `- \`${key}\`${t.required?.includes(key) ? '*' : ''} (${typeOf(schema)})${schema.description ? `: ${schema.description}` : ''}`)
    : ['- Sin datos.']),
  '',
]

/** Una línea por orden; el detalle se pide aparte para no llenar el contexto. */
export function reference(tools: readonly Tool[]): string {
  return [
    '# Órdenes de Prime Cut Pro (lista corta)',
    '',
    `Hay ${tools.length}. Para el detalle de una: primecut_guia con tema «herramientas» y herramienta: su nombre.`,
    '',
    ...tools.map((t) => `## ${t.name} — ${t.description.split(/\n/)[0].split(/(?<=\.)\s/)[0].slice(0, 120)}`),
  ].join('\n')
}

/** El detalle de una orden, con sus datos y tipos. */
export function referenceOf(tools: readonly Tool[], name: string): string {
  const tool = tools.find((t) => t.name === name)
  if (!tool) throw new UsageError(`No existe la herramienta «${name}». Mira la lista con primecut_guia y tema «herramientas».`)
  return [`# ${tool.name}`, '', ...section(tool)].join('\n')
}
