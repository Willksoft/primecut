import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import type * as TS from 'typescript'
import { handle } from './mcp.ts'
import { MENSAJES_EN, mensajeEnIngles } from './mensajes-en.ts'

const AQUI = dirname(fileURLToPath(import.meta.url))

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

/** El compilador de TypeScript, de la raíz o de ui/. */
function cargarTypescript(): typeof TS {
  const require = createRequire(import.meta.url)
  const rutas = ['typescript', join(AQUI, '..', 'ui', 'node_modules', 'typescript')]
  for (const ruta of rutas) {
    try {
      return require(ruta) as typeof TS
    } catch {
      // Prueba con la siguiente ruta.
    }
  }
  throw new Error('No encuentro el paquete typescript (ni en la raíz ni en ui/node_modules): npm install.')
}

/** Lo que dice la parte de la expresión: texto fijo y huecos (null) para lo que se calcula. */
function trozos(ts: typeof TS, nodo: TS.Expression, acc: (string | null)[]): void {
  if (ts.isParenthesizedExpression(nodo)) return trozos(ts, nodo.expression, acc)
  if (ts.isStringLiteral(nodo) || ts.isNoSubstitutionTemplateLiteral(nodo)) return void acc.push(nodo.text)
  if (ts.isTemplateExpression(nodo)) {
    acc.push(nodo.head.text)
    for (const parte of nodo.templateSpans) acc.push(null, parte.literal.text)
    return
  }
  if (ts.isBinaryExpression(nodo) && nodo.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    trozos(ts, nodo.left, acc)
    return trozos(ts, nodo.right, acc)
  }
  acc.push(null)
}

/** Las plantillas de mensaje (con {0}, {1}…) de los errores que lanzan los fuentes de agent/ (sin pruebas ni harness). */
function plantillasDelCodigo(): Map<string, string[]> {
  const ts = cargarTypescript()
  const plantillas = new Map<string, string[]>()
  const archivos = readdirSync(AQUI).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts') && !f.includes('.e2e.'))
  for (const archivo of archivos) {
    const fuente = ts.createSourceFile(archivo, readFileSync(join(AQUI, archivo), 'utf8'), ts.ScriptTarget.Latest, true)
    const visitar = (nodo: TS.Node): void => {
      const llamada = ts.isNewExpression(nodo) || ts.isCallExpression(nodo)
      if (llamada && nodo.arguments?.length) {
        const nombre = nodo.expression.getText()
        const esError = ts.isNewExpression(nodo) ? /^(core\.)?UsageError$|^Error$/.test(nombre) : /^(fail|need)$/.test(nombre)
        if (esError) {
          const arg = nodo.arguments[0]
          const variantes = ts.isConditionalExpression(arg) ? [arg.whenTrue, arg.whenFalse] : [arg]
          for (const variante of variantes) {
            const acc: (string | null)[] = []
            trozos(ts, variante, acc)
            let n = 0
            const plantilla = acc.map((t) => (t === null ? `{${n++}}` : t)).join('')
            // Una sola palabra no es un mensaje (un nombre, una palabra clave): no se traduce.
            if (/[A-Za-zÁ-ú]{3}/.test(plantilla.replace(/\{\d+\}/g, '')) && /\s/.test(plantilla.replace(/\{\d+\}/g, ''))) {
              plantillas.set(plantilla, [...(plantillas.get(plantilla) ?? []), archivo])
            }
          }
        }
      }
      ts.forEachChild(nodo, visitar)
    }
    visitar(fuente)
  }
  return plantillas
}

test('cada mensaje de error de agent/ tiene su traducción al inglés', () => {
  const plantillas = plantillasDelCodigo()
  assert.ok(plantillas.size > 300, `se esperaban cientos de mensajes y salieron ${plantillas.size}`)
  const faltan = [...plantillas].filter(([plantilla]) => !(plantilla in MENSAJES_EN)).map(([plantilla, archivos]) => `${archivos[0]}: ${JSON.stringify(plantilla)}`)
  assert.deepEqual(faltan, [], `Faltan en agent/mensajes-en.ts:\n${faltan.join('\n')}`)
})

test('cada traducción conserva los mismos huecos {n} que su plantilla', () => {
  const huecos = (texto: string) => (texto.match(/\{\d+\}/g) ?? []).sort().join(',')
  const mal = Object.entries(MENSAJES_EN).filter(([es, en]) => huecos(es) !== huecos(en)).map(([es]) => es)
  assert.deepEqual(mal, [])
})

test('mensajeEnIngles pone de vuelta lo que trae el mensaje, también con saltos de línea', () => {
  assert.equal(mensajeEnIngles('No existe el proyecto C:\\a\\b.primecut.'), 'The project C:\\a\\b.primecut does not exist.')
  assert.equal(mensajeEnIngles('El cuadro 12 no está en v.mp4 (¿pasa del final?).'), 'Frame 12 is not in v.mp4 (is it past the end?).')
  assert.equal(mensajeEnIngles('C:\\x.json no es JSON simple (¿tiene comentarios?). Añade el bloque a mano:\n\n{\n  "a": 1\n}'), 'C:\\x.json is not plain JSON (does it have comments?). Add the block by hand:\n\n{\n  "a": 1\n}')
})

test('mensajeEnIngles prefiere la plantilla más específica', () => {
  // «Falta «{0}» en «{1}».» le gana a «Falta {0}.», que también casaría.
  assert.equal(mensajeEnIngles('Falta «en» en «clave».'), '«en» is missing in «clave».')
  assert.equal(mensajeEnIngles('Falta «archivo».'), '«archivo» is missing.')
})

test('mensajeEnIngles traduce un nivel de mensajes anidados', () => {
  assert.equal(mensajeEnIngles('Capa 3 de la lista: No existe el efecto «x».'), 'Layer 3 of the list: The effect «x» does not exist.')
  assert.equal(
    mensajeEnIngles('No existe la orden «foo». ¿Quisiste decir «bar»? Las que hay: a, b.'),
    'The tool «foo» does not exist. Did you mean «bar»? The available ones: a, b.',
  )
})

test('lo que no es un mensaje conocido queda igual', () => {
  assert.equal(mensajeEnIngles('Un texto cualquiera que nadie escribió.'), 'Un texto cualquiera que nadie escribió.')
  assert.equal(mensajeEnIngles(''), '')
})

test('el servidor MCP traduce el error en inglés y no toca nada en español', () => {
  const pedir = () => handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'primecut_no_existe', arguments: {} } }) as { result: { content: { text: string }[]; isError: boolean } }
  const en = enIdioma('en', pedir)
  assert.equal(en.result.isError, true)
  assert.match(en.result.content[0].text, /^The tool «primecut_no_existe» does not exist\./)
  const es = enIdioma(undefined, pedir)
  assert.match(es.result.content[0].text, /^No existe la orden «primecut_no_existe»\./)
  assert.equal((enIdioma('en', () => handle({ jsonrpc: '2.0', id: 2, method: 'raro' })) as { error: { message: string } }).error.message, 'Unknown method: raro')
  assert.equal((enIdioma(undefined, () => handle({ jsonrpc: '2.0', id: 2, method: 'raro' })) as { error: { message: string } }).error.message, 'Método desconocido: raro')
})
