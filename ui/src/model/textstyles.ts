/**
 * Los textos de los proyectos listos como estilos del panel Texto: cada manera de vestir un texto, quieta (en
 * «Estilos») y, si el proyecto la movía, también con su movimiento (en «Animados»). Lo del proyecto más reciente va
 * primero, aparte, para encontrarlo sin buscar.
 */
import { projectLibrary, type ProjectText } from './library.ts'
import type { Title } from './title.ts'

/** El proyecto de donde salieron los últimos estilos: su biblioteca va antes que las demás. */
export const LATEST_PROJECT = 'rv-recreado'

/** El mismo texto sin nada que se mueva. */
export function stillOf(title: Title): Title {
  const { animIn: _in, animOut: _out, animLoop: _loop, animTune: _tune, animTime: _time, animators: _animators, animEmphasis: _e, emphasisAt: _at, emphasisTime: _t, ...rest } = title
  return rest
}

export const movesOf = (title: Title): boolean => Boolean(title.animIn || title.animLoop || title.animators?.length)

export interface TextStyles {
  /** Quietos: uno por cada aspecto distinto. */
  still: ProjectText[]
  /** Con su movimiento, los que lo tenían. */
  animated: ProjectText[]
  /** Los ids de los que vienen del proyecto más reciente. */
  latest: Set<string>
}

let known: TextStyles | null = null
let knownFrom: ProjectText[] | null = null

export function projectTextStyles(): TextStyles {
  const all = projectLibrary().texts
  if (known && knownFrom === all) return known
  knownFrom = all
  const latest = new Set(all.filter((t) => t.id.startsWith(`${LATEST_PROJECT}-`)).map((t) => t.id))
  // Lo más reciente primero: si un aspecto se repite, se queda el del proyecto más nuevo.
  const texts = [...all.filter((t) => latest.has(t.id)), ...all.filter((t) => !latest.has(t.id))]
  const seen = new Set<string>()
  const still: ProjectText[] = []
  for (const text of texts) {
    const quiet = stillOf(text.title)
    const key = JSON.stringify({ ...quiet, text: '' })
    if (seen.has(key)) continue
    seen.add(key)
    still.push({ ...text, title: quiet })
  }
  known = { still, animated: texts.filter((t) => movesOf(t.title)), latest }
  return known
}
