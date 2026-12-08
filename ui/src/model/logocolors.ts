/**
 * Los colores de un logo y los de una pieza que los toma: al reemplazar el logo de una intro, el acento pasa a ser
 * el color del logo y el fondo y el texto se ajustan para que el logo se lea. Puro: lo usan la ventana (con los
 * píxeles de la imagen) y el agente (con los que lee FFmpeg).
 */

export interface LogoPalette {
  /** Los colores con más presencia, del más presente al menos. */
  colors: string[]
  /** La parte del logo casi negra y la casi blanca (0 a 1). */
  dark: number
  light: number
}

const hex = (c: readonly number[]) => `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`
const rgb = (value: string): [number, number, number] => {
  const h = value.replace('#', '')
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h.padEnd(6, '0').slice(0, 6)
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) || 0) as [number, number, number]
}
/** Luz percibida, de 0 a 255. */
export const luma = (value: string): number => {
  const [r, g, b] = rgb(value)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** Cuánto color tiene (0 gris, 1 puro). */
const chroma = (value: string): number => {
  const c = rgb(value)
  return (Math.max(...c) - Math.min(...c)) / 255
}

/** Los colores con más presencia entre los píxeles que se ven (RGBA seguidos), agrupados de 16 en 16 por canal. */
export function paletteOf(p: ArrayLike<number>): LogoPalette {
  const count = new Map<number, { n: number; r: number; g: number; b: number }>()
  let total = 0
  let dark = 0
  let light = 0
  for (let i = 0; i + 3 < p.length; i += 4) {
    if (p[i + 3] < 200) continue
    const [r, g, b] = [p[i], p[i + 1], p[i + 2]]
    const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
    const c = count.get(k) ?? { n: 0, r: 0, g: 0, b: 0 }
    c.n++
    c.r += r
    c.g += g
    c.b += b
    count.set(k, c)
    total++
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
    if (l < 70) dark++
    else if (l > 200) light++
  }
  const colors = [...count.values()]
    .filter((c) => c.n / Math.max(1, total) > 0.03)
    .sort((a, b) => b.n - a.n)
    .slice(0, 4)
    .map((c) => hex([c.r / c.n, c.g / c.n, c.b / c.n]))
  return { colors, dark: dark / Math.max(1, total), light: light / Math.max(1, total) }
}

/** Los colores de un SVG, por cuántas veces salen (sus rellenos y trazos en #rrggbb o #rgb). */
export function paletteOfSvg(svg: string): LogoPalette {
  const seen = new Map<string, number>()
  for (const m of svg.matchAll(/(?:fill|stroke|stop-color|color)\s*[:=]\s*["']?\s*(#[0-9a-f]{6}|#[0-9a-f]{3})\b/gi)) {
    const value = hex(rgb(m[1].toLowerCase()))
    seen.set(value, (seen.get(value) ?? 0) + 1)
  }
  const colors = [...seen.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c).slice(0, 4)
  const share = (test: (l: number) => boolean) => colors.filter((c) => test(luma(c))).length / Math.max(1, colors.length)
  return { colors, dark: share((l) => l < 70), light: share((l) => l > 200) }
}

/** ¿Lo que tiene ese logo se lee sobre claro, sobre oscuro o sobre cualquiera? */
export const readsOn = (logo: LogoPalette): 'claro' | 'oscuro' | 'cualquiera' =>
  logo.dark > 0.2 && logo.light < 0.2 ? 'claro' : logo.light > 0.2 && logo.dark < 0.2 ? 'oscuro' : 'cualquiera'

/**
 * Los colores [acento, fondo, texto] de una pieza que toma los del logo: el acento, el color con más vida del logo;
 * el fondo se queda si el logo se lee en él (si no, uno claro u oscuro) y el texto, el que se lea sobre el fondo.
 */
export function colorsFromLogo(logo: LogoPalette, now: readonly [string, string, string]): [string, string, string] {
  const lively = logo.colors.filter((c) => chroma(c) >= 0.22 && luma(c) > 35 && luma(c) < 235).sort((a, b) => chroma(b) - chroma(a))
  const accent = lively[0] ?? now[0]
  let back = now[1]
  const on = readsOn(logo)
  if (on === 'claro' && luma(back) < 150) back = '#f7f5f0'
  if (on === 'oscuro' && luma(back) > 110) back = '#111318'
  // El acento no puede perderse en el fondo (un logo rojo sobre un fondo rojo).
  const [ar, ag, ab] = rgb(accent)
  const [br, bg, bb] = rgb(back)
  if (Math.hypot(ar - br, ag - bg, ab - bb) < 70) back = luma(accent) > 140 ? '#111318' : '#f7f5f0'
  const text = luma(back) > 140 ? (luma(now[2]) < 110 ? now[2] : '#111111') : luma(now[2]) > 150 ? now[2] : '#ffffff'
  return [accent, back, text]
}

/** Los colores de una pieza con los del logo: en las intros (`li-…`), acento, fondo y texto; en las demás, solo el acento. */
export function pieceColorsFromLogo(kind: string, colors: readonly string[], logo: LogoPalette): string[] {
  if (!logo.colors.length || !colors.length) return [...colors]
  const made = colorsFromLogo(logo, [colors[0], colors[1] ?? '#ffffff', colors[2] ?? '#111111'])
  return kind.startsWith('li-') && colors.length >= 3 ? [...made, ...colors.slice(3)] : [made[0], ...colors.slice(1)]
}
