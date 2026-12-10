/** La lista corta de órdenes y el detalle de una, escritos a partir de las propias órdenes. */
import { UsageError } from './core.ts'
import { idioma } from './idioma.ts'
import type { Tool } from './tools.ts'

type Schema = Record<string, unknown>

const typeOf = (schema: Schema): string => {
  const items = schema.items as Schema | undefined
  const en = idioma() === 'en'
  const of = (items?.anyOf as Schema[] | undefined)?.map((a) => a.type).join(en ? ' or ' : ' o ') ?? items?.type ?? (en ? 'text' : 'texto')
  const base = schema.type === 'array' ? `${en ? 'list of' : 'lista de'} ${of}` : String(schema.type)
  return schema.enum ? `${base}: ${(schema.enum as string[]).join(' | ')}` : base
}

const section = (t: Tool): string[] => [
  `## ${t.name}`,
  '',
  t.description,
  '',
  ...(Object.keys(t.properties).length
    ? Object.entries(t.properties).map(([key, schema]) => `- \`${key}\`${t.required?.includes(key) ? '*' : ''} (${typeOf(schema)})${schema.description ? `: ${schema.description}` : ''}`)
    : [idioma() === 'en' ? '- No fields.' : '- Sin datos.']),
  '',
]

/** Una línea por orden; el detalle se pide aparte para no llenar el contexto. */
export function reference(tools: readonly Tool[]): string {
  const en = idioma() === 'en'
  return [
    en ? '# Prime Cut Pro tools (short list)' : '# Órdenes de Prime Cut Pro (lista corta)',
    '',
    en ? `There are ${tools.length}. For the detail of one: primecut_guia with tema «herramientas» and herramienta: its name.` : `Hay ${tools.length}. Para el detalle de una: primecut_guia con tema «herramientas» y herramienta: su nombre.`,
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
