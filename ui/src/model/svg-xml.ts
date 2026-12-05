/**
 * Lector de XML pequeño para los SVG que llegan de fuera. No ejecuta nada, no resuelve
 * entidades ni carga direcciones: solo construye el árbol de etiquetas con sus datos.
 * Los límites de tamaño, nodos y profundidad evitan que un archivo enorme bloquee la aplicación.
 */

export interface XmlNode {
  /** Nombre tal cual viene, con su espacio de nombres si lo trae. */
  name: string
  /** Atributos tal cual vienen (respetando mayúsculas: `viewBox`). */
  attrs: Record<string, string>
  children: XmlNode[]
  /** Texto de dentro, ya sin entidades. */
  text: string
}

export interface XmlLimits {
  /** Caracteres como mucho. */
  maxLength?: number
  /** Etiquetas como mucho. */
  maxNodes?: number
  /** Anidamiento como mucho. */
  maxDepth?: number
}

const DEFAULTS: Required<XmlLimits> = { maxLength: 4_000_000, maxNodes: 20_000, maxDepth: 120 }

export class SvgXmlError extends Error {}

/** El nombre sin el espacio de nombres: `svg:rect` → `rect`. */
export const localName = (name: string): string => {
  const at = name.lastIndexOf(':')
  return (at >= 0 ? name.slice(at + 1) : name).toLowerCase()
}

/** Un atributo por su nombre, sin distinguir mayúsculas ni el espacio de nombres. */
export function attr(node: XmlNode, name: string): string | undefined {
  const exact = node.attrs[name]
  if (exact !== undefined) return exact
  const wanted = name.toLowerCase()
  for (const [key, value] of Object.entries(node.attrs)) {
    const local = key.includes(':') ? key.slice(key.indexOf(':') + 1) : key
    if (local.toLowerCase() === wanted) return value
  }
  return undefined
}

/** El `href` de una imagen, con o sin el prefijo `xlink:`. */
export const hrefOf = (node: XmlNode): string | undefined => attr(node, 'href')

/** Las entidades permitidas: las cinco de XML y las numéricas. Cualquier otra es un error. */
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

function decode(text: string): string {
  if (!text.includes('&')) return text
  return text.replace(/&([^;]*);/g, (whole, inside: string) => {
    if (inside.startsWith('#x') || inside.startsWith('#X')) {
      const code = parseInt(inside.slice(2), 16)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole
    }
    if (inside.startsWith('#')) {
      const code = parseInt(inside.slice(1), 10)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole
    }
    const known = ENTITIES[inside.toLowerCase()]
    if (known === undefined) throw new SvgXmlError(`El SVG usa una entidad que no se admite («&${inside};»).`)
    return known
  })
}

/**
 * Convierte el texto en un árbol. La raíz que devuelve es la primera etiqueta del documento
 * (normalmente `<svg>`). Los comentarios, la declaración y las instrucciones se ignoran.
 */
export function parseXml(source: string, limits: XmlLimits = {}): XmlNode {
  const max = { ...DEFAULTS, ...limits }
  if (typeof source !== 'string') throw new SvgXmlError('El SVG tiene que ser texto.')
  // La marca de orden de bytes y los espacios del principio no cuentan.
  if (source.charCodeAt(0) === 0xfeff) source = source.slice(1)
  if (source.length > max.maxLength) throw new SvgXmlError(`El SVG es demasiado grande: ${Math.round(source.length / 1024)} KB (el máximo son ${Math.round(max.maxLength / 1024)} KB).`)
  if (/<!doctype/i.test(source) || /<!entity/i.test(source)) throw new SvgXmlError('El SVG trae un DTD o entidades: por seguridad no se abre.')

  const stack: XmlNode[] = []
  const roots: XmlNode[] = []
  let nodes = 0
  let at = 0

  const pushText = (text: string) => {
    if (!text || !stack.length) return
    stack[stack.length - 1].text += decode(text)
  }

  while (at < source.length) {
    const open = source.indexOf('<', at)
    if (open < 0) {
      pushText(source.slice(at))
      break
    }
    if (open > at) pushText(source.slice(at, open))

    if (source.startsWith('<!--', open)) {
      const end = source.indexOf('-->', open + 4)
      if (end < 0) throw new SvgXmlError('El SVG tiene un comentario sin terminar.')
      at = end + 3
      continue
    }
    if (source.startsWith('<![CDATA[', open)) {
      const end = source.indexOf(']]>', open + 9)
      if (end < 0) throw new SvgXmlError('El SVG tiene un bloque CDATA sin terminar.')
      pushText(source.slice(open + 9, end))
      at = end + 3
      continue
    }
    if (source.startsWith('<?', open)) {
      const end = source.indexOf('?>', open + 2)
      if (end < 0) throw new SvgXmlError('El SVG tiene una instrucción sin terminar.')
      at = end + 2
      continue
    }
    if (source.startsWith('<!', open)) {
      const end = source.indexOf('>', open + 2)
      if (end < 0) throw new SvgXmlError('El SVG tiene una declaración sin terminar.')
      at = end + 1
      continue
    }

    if (source[open + 1] === '/') {
      const end = source.indexOf('>', open + 2)
      if (end < 0) throw new SvgXmlError('El SVG tiene una etiqueta de cierre sin terminar.')
      const name = source.slice(open + 2, end).trim()
      const current = stack.pop()
      if (!current || localName(current.name) !== localName(name)) throw new SvgXmlError(`El SVG cierra «${name}» donde tocaba «${current?.name ?? 'nada'}».`)
      at = end + 1
      continue
    }

    // Etiqueta de apertura: nombre y atributos.
    let i = open + 1
    while (i < source.length && !/[\s/>]/.test(source[i])) i++
    const rawName = source.slice(open + 1, i)
    if (!rawName) throw new SvgXmlError('El SVG tiene una etiqueta sin nombre.')
    const node: XmlNode = { name: rawName, attrs: {}, children: [], text: '' }
    let selfClosing = false
    for (;;) {
      while (i < source.length && /\s/.test(source[i])) i++
      if (i >= source.length) throw new SvgXmlError(`La etiqueta «${rawName}» no termina.`)
      if (source[i] === '/' && source[i + 1] === '>') {
        selfClosing = true
        i += 2
        break
      }
      if (source[i] === '>') {
        i++
        break
      }
      const nameStart = i
      while (i < source.length && !/[\s=/>]/.test(source[i])) i++
      const name = source.slice(nameStart, i)
      if (!name) throw new SvgXmlError(`La etiqueta «${rawName}» tiene un atributo mal escrito.`)
      while (i < source.length && /\s/.test(source[i])) i++
      if (source[i] !== '=') throw new SvgXmlError(`Al atributo «${name}» de «${rawName}» le falta el valor.`)
      i++
      while (i < source.length && /\s/.test(source[i])) i++
      const quote = source[i]
      if (quote !== '"' && quote !== "'") throw new SvgXmlError(`El atributo «${name}» de «${rawName}» no está entre comillas.`)
      const valueStart = ++i
      const end = source.indexOf(quote, valueStart)
      if (end < 0) throw new SvgXmlError(`El atributo «${name}» de «${rawName}» no termina.`)
      node.attrs[name] = decode(source.slice(valueStart, end))
      i = end + 1
    }

    nodes++
    if (nodes > max.maxNodes) throw new SvgXmlError(`El SVG tiene demasiadas etiquetas (más de ${max.maxNodes}).`)
    if (stack.length >= max.maxDepth) throw new SvgXmlError('El SVG está anidado demasiado hondo.')
    // Un `<script>` no se ejecuta nunca: se descarta con su contenido.
    if (localName(node.name) === 'script') {
      const close = source.toLowerCase().indexOf('</script', i)
      if (close < 0) throw new SvgXmlError('El SVG tiene un script sin terminar.')
      const end = source.indexOf('>', close)
      at = end < 0 ? source.length : end + 1
      continue
    }
    if (stack.length) stack[stack.length - 1].children.push(node)
    else roots.push(node)
    if (!selfClosing) stack.push(node)
    at = i
  }

  if (stack.length) throw new SvgXmlError(`Al SVG le falta cerrar «${stack[stack.length - 1].name}».`)
  const root = roots.find((node) => localName(node.name) === 'svg') ?? roots[0]
  if (!root) throw new SvgXmlError('El SVG no tiene ninguna etiqueta.')
  return root
}
