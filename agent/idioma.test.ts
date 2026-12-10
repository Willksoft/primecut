import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import * as core from './core.ts'
import { idioma } from './idioma.ts'
import { handle } from './mcp.ts'
import { TOOLS_EN } from './mcp-en.ts'
import { COMPACT_NAMES, GATE, toolsForList } from './mcp-compact.ts'
import { call, TOOLS } from './tools.ts'

/** Corre `trabajo` con PRIMECUT_IDIOMA puesto y lo deja como estaba. */
function enIdioma<T>(valor: string | undefined, trabajo: () => T): T {
  const antes = process.env.PRIMECUT_IDIOMA
  if (valor === undefined) delete process.env.PRIMECUT_IDIOMA
  else process.env.PRIMECUT_IDIOMA = valor
  try {
    return trabajo()
  } finally {
    if (antes === undefined) delete process.env.PRIMECUT_IDIOMA
    else process.env.PRIMECUT_IDIOMA = antes
  }
}

test('el idioma sale del argumento o de PRIMECUT_IDIOMA, y por defecto es español', () => {
  assert.equal(idioma([], {}), 'es')
  assert.equal(idioma([], { PRIMECUT_IDIOMA: 'en' }), 'en')
  assert.equal(idioma([], { PRIMECUT_IDIOMA: 'English' }), 'en')
  assert.equal(idioma([], { PRIMECUT_IDIOMA: 'inglés' }), 'en')
  assert.equal(idioma(['--en'], {}), 'en')
  assert.equal(idioma(['--idioma=en'], { PRIMECUT_IDIOMA: 'es' }), 'en')
  assert.equal(idioma(['--idioma=es'], { PRIMECUT_IDIOMA: 'en' }), 'es')
})

test('cada orden del perfil compacto tiene su texto en inglés, con todos sus datos y ninguno de más', () => {
  const compactas = toolsForList(TOOLS, false)
  assert.deepEqual(new Set(compactas.map((t) => t.name)), new Set([...COMPACT_NAMES, GATE]))
  for (const tool of compactas) {
    const en = TOOLS_EN[tool.name]
    assert.ok(en, `${tool.name} no tiene texto en inglés`)
    assert.deepEqual(Object.keys(en.props).sort(), Object.keys(tool.properties).sort(), `${tool.name}: los datos traducidos no coinciden`)
    for (const [nombre, texto] of Object.entries(en.props)) assert.ok(texto.trim().length > 2, `${tool.name}.${nombre} está vacío`)
  }
})

test('en inglés, el servidor da instrucciones y descripciones en inglés con los mismos nombres y esquemas', () => {
  type Lista = { result: { tools: { name: string; description: string; inputSchema: { properties: Record<string, { description?: string; type?: string }> } }[] } }
  const es = enIdioma(undefined, () => handle({ id: 1, method: 'tools/list' })) as Lista
  const en = enIdioma('en', () => handle({ id: 1, method: 'tools/list' })) as Lista
  assert.deepEqual(en.result.tools.map((t) => t.name), es.result.tools.map((t) => t.name))
  const capasEs = es.result.tools.find((t) => t.name === 'primecut_capas')
  const capasEn = en.result.tools.find((t) => t.name === 'primecut_capas')
  assert.ok(capasEs && capasEn)
  assert.match(capasEs.description, /^Crea, cambia y quita/)
  assert.match(capasEn.description, /^Creates, changes and removes/)
  assert.deepEqual(Object.keys(capasEn.inputSchema.properties), Object.keys(capasEs.inputSchema.properties))
  assert.equal(capasEn.inputSchema.properties.capas.type, capasEs.inputSchema.properties.capas.type)
  const inicio = enIdioma('en', () => handle({ id: 2, method: 'initialize', params: {} })) as { result: { instructions: string } }
  assert.match(inicio.result.instructions, /^Creates and edits Prime Cut Pro/)
  const inicioEs = enIdioma(undefined, () => handle({ id: 2, method: 'initialize', params: {} })) as { result: { instructions: string } }
  assert.match(inicioEs.result.instructions, /^Crea y edita/)
})

test('en inglés, primecut_guia da la guía traducida si existe y la española si no', () => {
  const recrear = enIdioma('en', () => call('primecut_guia', { tema: 'recrear' })) as { recrear: string }
  assert.match(recrear.recrear, /^# Recreating a motion graphics video/)
  const skill = enIdioma('en', () => call('primecut_guia', {})) as { guia: string }
  assert.match(skill.guia, /^# Prime Cut Pro for agents \(English\)/)
  const lecciones = enIdioma('en', () => call('primecut_guia', { tema: 'lecciones' })) as { lecciones: string }
  assert.ok(lecciones.lecciones.length > 100)
  const recrearEs = enIdioma(undefined, () => call('primecut_guia', { tema: 'recrear' })) as { recrear: string }
  assert.match(recrearEs.recrear, /^# Recrear un video/)
})

test('las guías en inglés son las mismas que en español, van igual en las tres carpetas y caben en 8.000 caracteres', () => {
  const root = (p: string) => readFileSync(join(core.ROOT, p), 'utf8')
  const guias = (skill: string) => readdirSync(join(core.ROOT, 'agent/skills', skill)).sort()
  assert.deepEqual(guias('primecut-en'), guias('primecut'), 'cada guía tiene su traducción')
  const promo = root('agent/skills/promo-primecut-en/SKILL.md')
  for (const copia of ['.claude', '.agents']) assert.equal(root(`${copia}/skills/promo-primecut-en/SKILL.md`), promo, copia)
  for (const guia of guias('primecut-en')) {
    const texto = root(`agent/skills/primecut-en/${guia}`)
    for (const copia of ['.claude', '.agents']) assert.equal(root(`${copia}/skills/primecut-en/${guia}`), texto, `${copia}/${guia}`)
    assert.ok(texto.replace(/\r/g, '').length < 8000, `${guia} pasa de 8.000 caracteres`)
  }
})

test('todas las órdenes y todos sus datos, en cualquier nivel, tienen su texto en inglés', () => {
  // Una descripción se recorre también dentro de «properties», «items» y «anyOf».
  const textos = (esquema: Record<string, unknown>, ruta: string): string[] => {
    const hijos: [string, Record<string, unknown>][] = []
    const propiedades = esquema.properties as Record<string, Record<string, unknown>> | undefined
    for (const [nombre, hijo] of Object.entries(propiedades ?? {})) hijos.push([`${ruta}.${nombre}`, hijo])
    if (esquema.items) hijos.push([`${ruta}[]`, esquema.items as Record<string, unknown>])
    for (const uno of (esquema.anyOf as Record<string, unknown>[] | undefined) ?? []) hijos.push([`${ruta}|`, uno])
    return [...(typeof esquema.description === 'string' ? [ruta] : []), ...hijos.flatMap(([r, h]) => textos(h, r))]
  }
  const sinTraducir: string[] = []
  for (const tool of TOOLS) {
    const en = TOOLS_EN[tool.name]
    if (!en) {
      sinTraducir.push(tool.name)
      continue
    }
    for (const [nombre, esquema] of Object.entries(tool.properties)) {
      if (textos(esquema, nombre).length === 0) continue
      if (!en.props[nombre]) sinTraducir.push(`${tool.name}.${nombre}`)
      else if (textos(esquema, nombre).length > 1) sinTraducir.push(`${tool.name}.${nombre} (datos anidados)`)
    }
    for (const nombre of Object.keys(en.props)) if (!tool.properties[nombre]) sinTraducir.push(`${tool.name}.${nombre} (sobra)`)
  }
  assert.deepEqual(sinTraducir, [], `sin texto en inglés: ${sinTraducir.join(', ')}`)
})
