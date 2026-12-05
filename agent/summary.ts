/**
 * El resumen de un proyecto para no llenar el contexto: una fila corta por capa (número, tiempos,
 * pista y qué es), el total por tipo y el detalle solo cuando se pide una capa o un tramo.
 */
import { kindName } from '../ui/src/model/cameras.ts'
import { layerBlur } from '../ui/src/model/blur.ts'
import { length } from '../ui/src/model/timeline.ts'
import * as core from './core.ts'

const round = (v: number) => Math.round(v * 100) / 100
const shorten = (text: string, most = 44) => (text.length > most ? `${text.slice(0, most - 1)}…` : text)

export interface SummaryLayer {
  capa: number
  en: number
  segundos: number
  pista: number
  tipo: 'texto' | 'forma' | 'pieza' | 'camara' | 'sonido' | 'video' | 'foto' | 'ajuste' | 'compuesto'
  nombreDeCapa?: string
  colorTarjeta?: string
  texto?: string
  compuesto?: number
  detras?: boolean
  estela?: number
  camara?: string
  lente?: string
  activa?: boolean
}

const kindOfItem = (item: core.Session['items'][number]): SummaryLayer['tipo'] => {
  if (item.inner) return 'compuesto'
  if (item.title) return item.title.graphic ? 'pieza' : item.title.shape ? 'forma' : 'texto'
  if (item.cam) return 'camara'
  if (item.lane < 0) return 'sonido'
  return /\.(mp4|mov|m4v|mkv|webm|avi|gif)$/i.test(item.mediaId) ? 'video' : 'foto'
}

/** El resumen: todas las capas (numeradas como en la lista) sin sus detalles largos. */
export function summarize(s: core.Session, how: { desde?: number; hasta?: number } = {}) {
  const full = core.describe(s)
  const items = core.ordered(s)
  const desde = how.desde
  const hasta = how.hasta
  const inside = (item: core.Session['items'][number]) => (desde === undefined || item.at + length(item) > desde + 0.001) && (hasta === undefined || item.at < hasta - 0.001)
  const rows: SummaryLayer[] = items.flatMap((item, i) => {
    if (!inside(item)) return []
    const tipo = kindOfItem(item)
    const text = item.title?.text?.trim()
    return [
      {
        capa: i + 1,
        en: round(item.at),
        segundos: round(length(item)),
        pista: item.lane,
        tipo,
        ...(item.name ? { nombreDeCapa: shorten(item.name, 34) } : {}),
        ...(item.tag ? { colorTarjeta: item.tag } : {}),
        ...(text ? { texto: shorten(text, tipo === 'forma' ? 28 : 44) } : {}),
        ...(item.inner ? { compuesto: item.inner.clips.length + item.inner.items.length } : {}),
        ...(item.behind ? { detras: true } : {}),
        ...(layerBlur(item) > 0 ? { estela: Math.round(layerBlur(item) * 100) / 100 } : {}),
        ...(item.cam ? { camara: kindName(item), lente: `${item.look?.lens ?? 50} mm`, activa: !item.hidden } : {}),
      },
    ]
  })
  const porTipo: Record<string, number> = {}
  for (const row of rows) porTipo[row.tipo] = (porTipo[row.tipo] ?? 0) + 1
  const principal = (full.principal.length > 20
    ? full.principal.map((clip) => ({ en: clip.en, segundos: clip.segundos, ...('archivo' in clip ? { archivo: clip.archivo } : {}) }))
    : full.principal).map((clip) => ({ ...clip, ...('archivo' in clip && clip.archivo ? { archivo: shorten(String(clip.archivo), 40) } : {}) }))
  return {
    archivo: full.archivo,
    nombre: full.nombre,
    formato: full.formato,
    segundos: full.segundos,
    principal,
    totalCapas: items.length,
    mostradas: rows.length,
    resumen: porTipo,
    capas: rows,
    ...(full.faltan.length ? { faltan: full.faltan.map((path) => shorten(path, 60)) } : {}),
    nota: 'Resumen corto: pide el detalle con capa:N (todas sus propiedades) o un tramo con desde/hasta. Para mirar, primecut_ver_cuadros.',
  }
}
