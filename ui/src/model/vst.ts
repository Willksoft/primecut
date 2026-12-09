/** Plugins VST3 puestos en un clip: la cadena, en orden, y el archivo sin tocar. */

/** Un efecto instalado en el equipo. */
export interface VstPlugin {
  path: string
  id: string
  name: string
  vendor: string
  category: string
}

/** Un ajuste que ofrece un plugin; `value` e `initial` van de 0 a 1 y `text` es como él lo escribe. */
export interface VstParam {
  id: number
  title: string
  units: string
  steps: number
  initial: number
  value: number
  text: string
}

/** Un eslabón: qué plugin y cómo está puesto. `state` es lo que guardó su propia ventana. */
export interface VstSlot {
  path: string
  id: string
  name: string
  params?: Record<string, number>
  state?: string
}

export const MAX_SLOTS = 8
/** Lo más que se guarda del estado de un plugin en el proyecto (en letras de base64). */
const MAX_STATE = 4_000_000

const text = (value: unknown, max: number) => (typeof value === 'string' && value.length <= max ? value : '')

/** La cadena tal como se puede usar: lo que llega de un proyecto ajeno se limpia. */
export function tidySlots(chain: unknown): VstSlot[] {
  if (!Array.isArray(chain)) return []
  return chain.slice(0, MAX_SLOTS).flatMap((raw: unknown) => {
    if (!raw || typeof raw !== 'object') return []
    const slot = raw as Partial<Record<keyof VstSlot, unknown>>
    const path = text(slot.path, 1000)
    const id = text(slot.id, 64)
    if (!path.toLowerCase().endsWith('.vst3') || !/^[0-9A-Fa-f-]{16,64}$/.test(id) || /[\r\n]/.test(path)) return []
    const params: Record<string, number> = {}
    if (slot.params && typeof slot.params === 'object') {
      for (const [key, value] of Object.entries(slot.params)) {
        if (/^\d{1,10}$/.test(key) && typeof value === 'number' && Number.isFinite(value)) params[key] = Math.min(1, Math.max(0, value))
      }
    }
    const state = text(slot.state, MAX_STATE)
    return [
      {
        path,
        id,
        name: text(slot.name, 200) || path.split(/[\\/]/).pop()!.replace(/\.vst3$/i, ''),
        ...(Object.keys(params).length ? { params } : {}),
        ...(state && /^[A-Za-z0-9+/]+=*$/.test(state) ? { state } : {}),
      },
    ]
  })
}

/** Dos cadenas que suenan igual. */
export const sameChain = (a: VstSlot[], b: VstSlot[]): boolean => JSON.stringify(a) === JSON.stringify(b)

/** Busca un plugin por nombre (o por parte de él, o por identificador), para las órdenes escritas. */
export function findPlugin(plugins: VstPlugin[], wanted: string): VstPlugin | undefined {
  const name = wanted.trim().toLowerCase()
  if (!name) return undefined
  return (
    plugins.find((p) => p.id.toLowerCase() === name || p.name.toLowerCase() === name) ?? plugins.find((p) => p.name.toLowerCase().includes(name))
  )
}
