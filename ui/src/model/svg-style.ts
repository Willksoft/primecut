/**
 * Lo que el SVG dice de cada etiqueta: colores, opacidad, letra, visibilidad y recorte.
 * Se hereda de padres a hijos como en el propio SVG, con los atributos y el `style` en línea.
 */
import { attr, localName, type XmlNode } from './svg-xml.ts'

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

export const num = (value: string | null | undefined, fallback = 0): number => {
  if (!value) return fallback
  const parsed = parseFloat(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

/** Una medida SVG (`12`, `12px`, `1.2em`, `50%`) en unidades del dibujo. */
export function length(value: string | undefined, basis: number, fontSize: number): number {
  if (!value) return 0
  const text = value.trim()
  const parsed = parseFloat(text)
  if (!Number.isFinite(parsed)) return 0
  if (text.endsWith('%')) return (parsed / 100) * basis
  if (text.endsWith('em')) return parsed * fontSize
  if (text.endsWith('ex')) return parsed * fontSize * 0.5
  if (text.endsWith('pt')) return (parsed * 4) / 3
  if (text.endsWith('pc')) return parsed * 16
  if (text.endsWith('in')) return parsed * 96
  if (text.endsWith('cm')) return (parsed * 96) / 2.54
  if (text.endsWith('mm')) return (parsed * 96) / 25.4
  return parsed
}

const hex2 = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')

const NAMED: Record<string, string> = {
  black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000', lime: '#00ff00', blue: '#0000ff', yellow: '#ffff00',
  orange: '#ffa500', purple: '#800080', gray: '#808080', grey: '#808080', silver: '#c0c0c0', maroon: '#800000', olive: '#808000',
  teal: '#008080', navy: '#000080', aqua: '#00ffff', cyan: '#00ffff', fuchsia: '#ff00ff', magenta: '#ff00ff', pink: '#ffc0cb',
  brown: '#a52a2a', gold: '#ffd700', indigo: '#4b0082', violet: '#ee82ee', beige: '#f5f5dc', ivory: '#fffff0', khaki: '#f0e68c',
  coral: '#ff7f50', salmon: '#fa8072', tomato: '#ff6347', crimson: '#dc143c', chocolate: '#d2691e', tan: '#d2b48c',
  turquoise: '#40e0d0', skyblue: '#87ceeb', steelblue: '#4682b4', royalblue: '#4169e1', slateblue: '#6a5acd', plum: '#dda0dd',
  orchid: '#da70d6', lavender: '#e6e6fa', lightgray: '#d3d3d3', lightgrey: '#d3d3d3', darkgray: '#a9a9a9', darkgrey: '#a9a9a9',
  dimgray: '#696969', dimgrey: '#696969', whitesmoke: '#f5f5f5', snow: '#fffafa', mintcream: '#f5fffa', aliceblue: '#f0f8ff',
}

/** Un color CSS a #rrggbb o #rrggbbaa; null si no se entiende o es «none». */
export function parseColor(raw: string | undefined, current = '#000000'): string | null {
  if (!raw) return current
  const value = raw.trim().toLowerCase()
  if (value === 'none') return null
  if (value === 'transparent') return '#00000000'
  if (value === 'currentcolor' || value === 'inherit') return current
  if (value.startsWith('#')) {
    const clean = value.slice(1)
    if (/^[0-9a-f]{3}$/.test(clean)) return `#${[...clean].map((c) => c + c).join('')}`
    if (/^[0-9a-f]{4}$/.test(clean)) return `#${[...clean].map((c) => c + c).join('')}`
    if (/^[0-9a-f]{6}$/.test(clean) || /^[0-9a-f]{8}$/.test(clean)) return `#${clean}`
    return null
  }
  const rgb = /^rgba?\(\s*([0-9.]+%?)\s*[, ]\s*([0-9.]+%?)\s*[, ]\s*([0-9.]+%?)(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/.exec(value)
  if (rgb) {
    const channel = (v: string) => (v.endsWith('%') ? (parseFloat(v) * 255) / 100 : parseFloat(v))
    const alpha = rgb[4] === undefined ? 1 : rgb[4].endsWith('%') ? parseFloat(rgb[4]) / 100 : parseFloat(rgb[4])
    return `#${hex2(channel(rgb[1]))}${hex2(channel(rgb[2]))}${hex2(channel(rgb[3]))}${alpha < 1 ? hex2(alpha * 255) : ''}`
  }
  return NAMED[value] ?? null
}

/** El color con otra opacidad (la del atributo `fill-opacity`, por ejemplo). */
export function withAlpha(color: string, alpha: number): string {
  if (alpha >= 1) return color
  return `${color.slice(0, 7)}${hex2(clamp(alpha, 0, 1) * 255)}`
}

export const alphaOf = (color: string): number => (color.length === 9 ? parseInt(color.slice(7, 9), 16) / 255 : 1)

export const isNone = (value: string | undefined) => !value || value.trim().toLowerCase() === 'none'

export interface CssRule {
  selectors: string[]
  props: Record<string, string>
}

export function parseSheet(text: string): CssRule[] {
  const rules: CssRule[] = []
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '')
  for (const match of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = match[1].split(',').map((s) => s.trim()).filter(Boolean)
    const props: Record<string, string> = {}
    for (const part of match[2].split(';')) {
      const at = part.indexOf(':')
      if (at > 0) props[part.slice(0, at).trim().toLowerCase()] = part.slice(at + 1).trim()
    }
    if (selectors.length && Object.keys(props).length) rules.push({ selectors, props })
  }
  return rules
}

/** Si un selector sencillo (`tag`, `.clase`, `#id`) casa con la etiqueta. */
function matches(selector: string, node: XmlNode): boolean {
  const tag = localName(node.name)
  if (selector.startsWith('.')) return (attr(node, 'class') ?? '').split(/\s+/).includes(selector.slice(1))
  if (selector.startsWith('#')) return attr(node, 'id') === selector.slice(1)
  if (selector.includes(' ')) return false
  if (selector === '*') return true
  return tag === selector.toLowerCase()
}

export interface Style {
  fill: string | undefined
  stroke: string | undefined
  strokeWidth: number
  fillOpacity: number
  strokeOpacity: number
  opacity: number
  color: string
  fontFamily: string
  fontSize: number
  fontWeight: number
  italic: boolean
  anchor: 'start' | 'middle' | 'end'
  display: boolean
  visible: boolean
  fillRule: 'nonzero' | 'evenodd'
  filter: string | undefined
  clipPath: string | undefined
}

const INHERITED = new Set([
  'fill', 'stroke', 'stroke-width', 'fill-opacity', 'stroke-opacity', 'color', 'font-family', 'font-size', 'font-weight',
  'font-style', 'text-anchor', 'visibility', 'fill-rule',
])

function declarations(node: XmlNode, sheets: CssRule[]): Record<string, string> {
  const out: Record<string, string> = {}
  const tag = localName(node.name)
  for (const rule of sheets) if (rule.selectors.some((s) => matches(s, node))) Object.assign(out, rule.props)
  // Una regla con la etiqueta gana a una de clase en este lector sencillo; es lo habitual en Figma.
  for (const rule of sheets) if (rule.selectors.includes(tag)) Object.assign(out, rule.props)
  for (const [key, value] of Object.entries(node.attrs)) out[key.toLowerCase()] = value
  const inline = attr(node, 'style')
  if (inline)
    for (const part of inline.split(';')) {
      const at = part.indexOf(':')
      if (at > 0) out[part.slice(0, at).trim().toLowerCase()] = part.slice(at + 1).trim()
    }
  return out
}

export function styleOf(parent: Style, node: XmlNode, sheets: CssRule[]): Style {
  const given = declarations(node, sheets)
  const base: Style = { ...parent }
  for (const key of INHERITED) {
    const value = given[key]
    if (value === undefined) continue
    if (key === 'fill') base.fill = value
    else if (key === 'stroke') base.stroke = value
    else if (key === 'stroke-width') base.strokeWidth = length(value, 1, base.fontSize)
    else if (key === 'fill-opacity') base.fillOpacity = clamp(num(value, 1), 0, 1)
    else if (key === 'stroke-opacity') base.strokeOpacity = clamp(num(value, 1), 0, 1)
    else if (key === 'color') base.color = parseColor(value) ?? base.color
    else if (key === 'font-family') base.fontFamily = value.replace(/["']/g, '')
    else if (key === 'font-size') base.fontSize = length(value, base.fontSize, base.fontSize)
    else if (key === 'font-weight') base.fontWeight = value === 'bold' ? 700 : value === 'normal' ? 400 : parseInt(value, 10) || base.fontWeight
    else if (key === 'font-style') base.italic = value === 'italic' || value === 'oblique'
    else if (key === 'text-anchor') base.anchor = value === 'middle' ? 'middle' : value === 'end' ? 'end' : 'start'
    else if (key === 'visibility') base.visible = value !== 'hidden' && value !== 'collapse'
    else if (key === 'fill-rule') base.fillRule = value === 'evenodd' ? 'evenodd' : 'nonzero'
  }
  base.opacity = parent.opacity * (given.opacity === undefined ? 1 : clamp(num(given.opacity, 1), 0, 1))
  if (given.display === 'none') base.display = false
  if (given.filter !== undefined) base.filter = given.filter
  if (given['clip-path'] !== undefined) base.clipPath = given['clip-path']
  return base
}

export const BASE_STYLE: Style = {
  fill: '#000000', stroke: undefined, strokeWidth: 1, fillOpacity: 1, strokeOpacity: 1, opacity: 1, color: '#000000',
  fontFamily: 'Inter', fontSize: 16, fontWeight: 400, italic: false, anchor: 'start', display: true, visible: true,
  fillRule: 'nonzero', filter: undefined, clipPath: undefined,
}
