/**
 * La respuesta de las órdenes que cambian un proyecto. Con muchas capas, repetirlo entero cada vez
 * llena el contexto de la IA (y todo lo que entra se vuelve a leer en cada paso): solo se dice lo
 * que cambió y cómo quedaron los números.
 */
import * as core from './core.ts'

/** Con pocas capas, el proyecto entero cabe y evita preguntar. */
export const FULL_UNTIL = 10

type Described = ReturnType<typeof core.describe>
type Layer = Described['capas'][number]

export interface Before {
  layers: Map<number, { capa: number; text: string }>
  main: string
}

/** Cómo es una capa sin contar su número, para saber si cambió algo en ella. */
const face = (layer: Layer): string => JSON.stringify({ ...layer, capa: 0 })

/** La foto de antes del cambio. */
export function snapshot(s: core.Session): Before {
  const seen = core.describe(s)
  const items = core.ordered(s)
  return { layers: new Map(seen.capas.map((layer, i) => [items[i].id, { capa: layer.capa, text: face(layer) }])), main: JSON.stringify(seen.principal) }
}

/** «5-42 → 6-43»: los tramos de capas que siguen igual pero ahora tienen otro número. */
function renumbered(moves: [number, number][]): string[] {
  const out: { from: number; to: number; shift: number }[] = []
  for (const [was, now] of [...moves].sort((a, b) => a[0] - b[0])) {
    const last = out.at(-1)
    if (last && last.to === was - 1 && last.shift === now - was) last.to = was
    else out.push({ from: was, to: was, shift: now - was })
  }
  return out.map(({ from, to, shift }) => (from === to ? `${from} → ${from + shift}` : `${from}-${to} → ${from + shift}-${to + shift}`))
}

export function briefly(before: Before, s: core.Session): unknown {
  const seen = core.describe(s)
  if (seen.capas.length <= FULL_UNTIL) return seen
  const items = core.ordered(s)
  const changed: Layer[] = []
  const moves: [number, number][] = []
  const left = new Set(before.layers.keys())
  seen.capas.forEach((layer, i) => {
    const was = before.layers.get(items[i].id)
    left.delete(items[i].id)
    if (!was || was.text !== face(layer)) changed.push(layer)
    if (was && was.capa !== layer.capa) moves.push([was.capa, layer.capa])
  })
  const gone = [...left].map((id) => before.layers.get(id)!.capa).sort((a, b) => a - b)
  return {
    archivo: seen.archivo,
    segundos: seen.segundos,
    totalCapas: seen.capas.length,
    ...(JSON.stringify(seen.principal) !== before.main ? { principal: seen.principal } : {}),
    capas: changed,
    ...(gone.length ? { quitadasEranLas: gone } : {}),
    ...(moves.length ? { renumeradas: renumbered(moves) } : {}),
    ...(seen.faltan.length ? { faltan: seen.faltan } : {}),
    nota: 'Solo salen las capas nuevas o cambiadas. Todas, con primecut_ver.',
  }
}
