/**
 * Saca del código los textos que puede ver una persona, para traducirlos (src/i18n). Lo usa la prueba del diccionario
 * (src/i18n/diccionario.test.ts). `node scripts/textos.mjs` cuenta cuántos hay y dónde.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseSync } from 'vite'

const root = fileURLToPath(new URL('../src/', import.meta.url))

/** Lo que no es interfaz: pruebas, el propio diccionario y el código que corre dentro de un video. */
const SKIP = /(\.test\.tsx?$|test-setup|selftest|^i18n[\\/]|\.d\.ts$)/

/** Atributos de JSX cuyo texto se lee en pantalla o lo lee un lector. */
export const SPOKEN = new Set(['title', 'aria-label', 'placeholder', 'alt', 'label', 'data-tip', 'aria-description', 'aria-valuetext'])
const SILENT = new Set(['className', 'id', 'key', 'type', 'role', 'htmlFor', 'name', 'd', 'viewBox', 'fill', 'stroke', 'href', 'src', 'accept', 'autoComplete', 'inputMode', 'mask', 'transform', 'points', 'style', 'target', 'rel', 'dir', 'method', 'value'])

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return files(path)
    return /\.tsx?$/.test(name) && !SKIP.test(relative(root, path)) ? [path] : []
  })
}

/** ¿Parece una frase o un rótulo, y no un identificador, un selector o una medida? */
export function looksSpoken(text) {
  const t = text.trim()
  if (t.length < 2 || !/\p{L}{2}/u.test(t)) return false
  if (/^(https?:|data:|\.\/|\.\.\/|[.#[]|@|--|var\(|rgb|hsl|url\(|M\d|\/)/.test(t)) return false
  if (/\b\d+(\.\d+)?(px|em|rem|ms|deg|vh|vw)\b/.test(t) || /var\(--|^[\w-]+\/[\w+.-]+$/.test(t)) return false
  // Con acentos o signos españoles casi siempre es un texto.
  if (/[áéíóúñ¿¡«»]/i.test(t) && /\s|^\p{Lu}|[«»¿¡]/u.test(t)) return true
  if (/^\p{Lu}[\p{Ll}]+([ ,:;.…!?()0-9%·×+/-]|$)/u.test(t)) return true
  // Varias palabras en minúscula separadas por espacios (no clases de CSS: esas llevan guiones).
  return /^[\p{L}\d][\p{L}\d]*( [\p{L}\d,.:;()…%·]+){1,}/u.test(t) && !/[a-z][A-Z]/.test(t) && /\p{Ll}/u.test(t)
}

const squash = (text) => text.replace(/\s*\n\s*/g, ' ').replace(/\s+/g, ' ')

/** Todos los textos: {text, file, kind}. Los de plantilla llevan {0}, {1}… donde va cada hueco. */
export function collect() {
  const found = new Map()
  let current = ''
  const add = (raw, file, kind) => {
    const text = squash(raw).trim()
    if (!text || found.has(text)) return
    found.set(text, { text, file, kind, prop: current })
  }
  for (const path of files(root)) {
    const file = relative(root, path).replaceAll('\\', '/')
    const { program, errors } = parseSync(path, readFileSync(path, 'utf8'))
    if (errors.length) throw new Error(`${file}: ${errors[0].message}`)

    const visit = (node, parent) => {
      if (!node || typeof node.type !== 'string') return
      const { type } = node
      if (type === 'Property' && !node.computed) {
        const before = current
        current = node.key.name ?? String(node.key.value)
        visit(node.value, node)
        current = before
        return
      }
      if (/^(ImportDeclaration|ExportAllDeclaration|TSTypeAnnotation|TSTypeAliasDeclaration|TSInterfaceDeclaration|TSTypeParameterInstantiation)$/.test(type)) return
      // Los mensajes para quien programa (console) no se traducen.
      if (type === 'CallExpression' && node.callee.type === 'MemberExpression' && node.callee.object.name === 'console') return
      if (type === 'JSXAttribute') {
        const name = node.name.type === 'JSXNamespacedName' ? node.name.name.name : node.name.name
        if (SPOKEN.has(name) && node.value?.type === 'Literal') return add(String(node.value.value), file, 'jsx')
        if (SILENT.has(name) || (name.startsWith('data-') && !SPOKEN.has(name))) {
          if (name === 'value' && node.value?.type === 'JSXExpressionContainer') visit(node.value, node)
          return
        }
      }
      if (type === 'JSXText') {
        if (/\p{L}{2}/u.test(node.value)) add(node.value, file, 'jsx')
        return
      }
      if (type === 'Literal') {
        if (typeof node.value !== 'string') return
        const key = parent?.type === 'Property' && parent.key === node
        const compared = parent?.type === 'BinaryExpression' && /^[!=]==?$/.test(parent.operator)
        if (!key && !compared && looksSpoken(node.value)) add(node.value, file, 'literal')
        return
      }
      if (type === 'TemplateLiteral') {
        const text = node.quasis.map((q, i) => (i ? `{${i - 1}}` : '') + (q.value.cooked ?? q.value.raw)).join('')
        const words = text.replace(/\{\d+\}/g, ' ')
        const spoken = /\p{L}{2}/u.test(words) && (looksSpoken(words) || looksSpoken(text.replace(/\{\d+\}/g, 'X')))
        if (spoken) add(text, file, node.expressions.length ? 'plantilla' : 'literal')
        node.expressions.forEach((e) => visit(e, node))
        return
      }
      for (const value of Object.values(node)) {
        if (Array.isArray(value)) value.forEach((child) => visit(child, node))
        else if (value && typeof value.type === 'string') visit(value, node)
      }
    }
    current = ''
    visit(program, null)
  }
  return [...found.values()]
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const all = collect()
  const areas = {}
  for (const { file } of all) {
    const area = file.includes('/') ? file.split('/').slice(0, -1).join('/') : file
    areas[area] = (areas[area] ?? 0) + 1
  }
  console.log(`${all.length} textos, ${all.reduce((n, t) => n + t.text.length, 0)} letras`)
  console.log(Object.entries(areas).sort((a, b) => b[1] - a[1]).slice(0, 25))
  const byFile = {}
  for (const { file } of all) byFile[file] = (byFile[file] ?? 0) + 1
  console.log(Object.entries(byFile).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([f, n]) => `${f} ${n}`).join('\n'))
}
