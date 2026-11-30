/** A qué tamaño se dibuja un SVG: el lado largo, siempre grande, con sus proporciones. */
export interface SvgSize {
  width: number
  height: number
  /** El `viewBox` que hay que ponerle si no trae uno. */
  viewBox?: string
}

const LONG = 2048

/** `10`, `10px` o `10pt` valen; un porcentaje no dice nada del tamaño. */
const number = (value: string | null | undefined) => {
  const n = parseFloat(value ?? '')
  return value && !value.trim().endsWith('%') && n > 0 ? n : 0
}

export function svgSize(width: string | null, height: string | null, viewBox: string | null): SvgSize {
  const box = (viewBox ?? '').trim().split(/[\s,]+/).map(Number)
  const boxed = box.length === 4 && box[2] > 0 && box[3] > 0
  let w = number(width)
  let h = number(height)
  if (boxed) {
    if (!w && !h) [w, h] = [box[2], box[3]]
    else if (!w) w = (h * box[2]) / box[3]
    else if (!h) h = (w * box[3]) / box[2]
  }
  const extra = !boxed && w && h ? { viewBox: `0 0 ${w} ${h}` } : {}
  w ||= 512
  h ||= 512
  const k = LONG / Math.max(w, h)
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)), ...extra }
}
