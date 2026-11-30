/** Los contornos del mundo: se piden cuando un mapa los necesita. */
import { decode, type Land, type Topology } from '../model/geo'
import { arrived, stored } from './stored'

/** Detallado para los mapas planos; ligero para el globo, que se recalcula cada cuadro. */
export type Detail = '50m' | '110m'
const url = (detail: Detail) => `https://cdn.jsdelivr.net/npm/world-atlas@2/countries-${detail}.json`

const ready = new Map<Detail, Land[]>()
const loading = new Map<Detail, Promise<void>>()
/** Tras un fallo no se reintenta en cada cuadro. */
let failedAt = 0
export let mapProblem = ''

function load(detail: Detail): Promise<void> {
  let made = loading.get(detail)
  if (!made) {
    made = stored(url(detail), 'el mapa')
      .then((r) => r.json() as Promise<Topology>)
      .then((topology) => {
        ready.set(detail, decode(topology))
        mapProblem = ''
        arrived()
      })
      .catch((e: Error) => {
        loading.delete(detail)
        failedAt = Date.now()
        mapProblem = e.message
        throw e
      })
    loading.set(detail, made)
  }
  return made
}

/** Los países, o null mientras llegan (se piden solos). */
export function lands(detail: Detail = '50m'): Land[] | null {
  const have = ready.get(detail)
  if (have) return have
  if (!failedAt || Date.now() - failedAt > 8000) void load(detail).catch(() => {})
  return null
}

/** Antes de exportar: si en `data` hay algún mapa geográfico, que ya estén. */
export async function loadMapsIn(data: unknown): Promise<void> {
  if (/"kind":"map-(?!city|nearby|delivery|radar|store)/.test(JSON.stringify(data) ?? '')) await Promise.all([load('50m'), load('110m')])
}
