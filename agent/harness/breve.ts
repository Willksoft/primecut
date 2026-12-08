/**
 * Lo que pide una orden, reducido a lo que sirve para contarlo en la bitácora de la aplicación («Montó 3 capas:
 * «Hola» y la pieza pn-logo», «Buscó «logo» en piezas»): sin rutas, sin códigos ni listas largas, y siempre un JSON
 * entero (los `datos` del registro van recortados y a veces no se pueden leer).
 */
const CAMPOS = ['orden', 'tema', 'que', 'buscar', 'texto', 'tipo', 'pieza', 'forma', 'pista', 'formato', 'segundos', 'editar', 'principal', 'capa'] as const
const MAS_CAPAS = 12
const LARGO = 60

function campos(v: unknown): Record<string, unknown> | undefined {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return undefined
  const o = v as Record<string, unknown>
  const fuera: Record<string, unknown> = {}
  for (const k of CAMPOS) {
    const x = o[k]
    if (typeof x === 'string') fuera[k] = x.slice(0, LARGO)
    else if (typeof x === 'number' || typeof x === 'boolean') fuera[k] = x
    else if (k === 'segundos' && Array.isArray(x)) fuera[k] = x.filter((n) => typeof n === 'number').slice(0, 6)
  }
  return fuera
}

export function breve(args: unknown): Record<string, unknown> {
  const base = campos(args) ?? {}
  const o = typeof args === 'object' && args !== null ? (args as Record<string, unknown>) : {}
  if (Array.isArray(o.capas)) base.capas = o.capas.slice(0, MAS_CAPAS).map((c) => campos(c) ?? {})
  // La puerta (primecut_mas) lleva la orden de verdad dentro de «datos».
  const dentro = typeof o.datos === 'string' ? (() => {
    try {
      return JSON.parse(o.datos) as unknown
    } catch {
      return undefined // datos que no son JSON: la frase va sin detalle
    }
  })() : o.datos
  if (typeof o.orden === 'string' && dentro !== undefined) base.datos = breve(dentro)
  return base
}
