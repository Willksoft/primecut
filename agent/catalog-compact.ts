/** El catálogo por defecto no vuelca todo: quita campos vacíos y, si no cabe, dice qué falta. */
const CATALOG_BUDGET = 6000

function stripEmpty(value: unknown): unknown {
  if (Array.isArray(value)) {
    const list = value.map(stripEmpty).filter((v) => v !== undefined)
    return list.length ? list : undefined
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, raw] of Object.entries(value)) {
      const clean = stripEmpty(raw)
      if (clean !== undefined) out[key] = clean
    }
    return Object.keys(out).length ? out : undefined
  }
  if (value === null || value === undefined || value === '') return undefined
  return value
}

/** Las listas que se pueden acortar sin romper el resto. */
function longLists(value: unknown, out: unknown[][] = []): unknown[][] {
  if (Array.isArray(value)) out.push(value)
  else if (value !== null && typeof value === 'object') for (const child of Object.values(value)) longLists(child, out)
  return out
}

/** El catálogo por defecto: sin campos vacíos y sin pasar de ~6.000 caracteres. */
export function compactCatalog(value: unknown): unknown {
  const clean = stripEmpty(value)
  // Nunca «undefined»: por MCP llegaba un texto vacío y la IA concluía que eso no existía.
  if (clean === undefined) return { total: 0, nota: 'Nada que mostrar con eso: prueba otra palabra (en español o en inglés) o pídelo sin «buscar».' }
  const size = (v: unknown) => JSON.stringify(v).length
  if (size(clean) <= CATALOG_BUDGET) return clean
  const clone = JSON.parse(JSON.stringify(clean)) as unknown
  const lists = longLists(clone).sort((a, b) => size(b) - size(a))
  const before = new Map(lists.map((list) => [list, list.length]))
  const room = () => CATALOG_BUDGET - 380 - size(clone)
  let guard = 200000
  while (room() < 0 && guard-- > 0) {
    const biggest = lists.find((list) => list.length > 1)
    if (!biggest) break
    biggest.pop()
  }
  const missing = [...before].reduce((sum, [list, total]) => sum + Math.max(0, total - list.length), 0)
  const comoAfinar = 'Afina con «buscar» o «grupo», baja «limite», o pide «completo: true» para verlo todo.'
  if (Array.isArray(clone)) return { resultado: clone, total: before.get(lists[0]) ?? clone.length, mostrados: clone.length, faltan: missing, comoAfinar, completo: false }
  const out = clone as Record<string, unknown>
  if (missing) out.faltan = missing
  out.comoAfinar = comoAfinar
  out.completo = false
  return out
}
