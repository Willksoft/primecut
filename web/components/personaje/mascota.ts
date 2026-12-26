// Copia de ui/src hecha por web/scripts/personaje.mjs: se cambia allí, no aquí.
/** Qué mascota lleva puesta el agente y si se quiere ver: se elige en components/MascotaDialog.tsx y se recuerda. */
import { useSyncExternalStore } from 'react'
import { DE_SIEMPRE, leerMascota, nombreDeFabrica, type Mascota } from './mascotas'

const CLAVE = 'mascota'
let puesta: Mascota | null = null
const oyentes = new Set<() => void>()

function leer(): Mascota {
  try {
    return leerMascota(JSON.parse(localStorage.getItem(CLAVE) ?? 'null'))
  } catch {
    // Sin almacén o con algo ilegible dentro: la de siempre.
    return DE_SIEMPRE
  }
}

export const mascotaPuesta = (): Mascota => (puesta ??= leer())

export function ponerMascota(mascota: Mascota) {
  puesta = leerMascota(mascota)
  try {
    localStorage.setItem(CLAVE, JSON.stringify(puesta))
  } catch {
    // Sin almacén, dura hasta cerrar.
  }
  for (const avisar of oyentes) avisar()
}

const escuchar = (avisar: () => void) => {
  oyentes.add(avisar)
  return () => void oyentes.delete(avisar)
}

export const useMascota = (): Mascota => useSyncExternalStore(escuchar, mascotaPuesta, () => DE_SIEMPRE)

const CLAVE_VER = 'mascota-ver'
let seVe: boolean | null = null

/** ¿Se quiere ver? Si no, el agente lleva su icono de siempre y no salta ni pasea. */
export function mascotaActiva(): boolean {
  if (seVe === null) {
    try {
      seVe = localStorage.getItem(CLAVE_VER) !== 'no'
    } catch {
      // Sin almacén: como viene de fábrica.
      seVe = true
    }
  }
  return seVe
}

export function activarMascota(ver: boolean) {
  seVe = ver
  try {
    localStorage.setItem(CLAVE_VER, ver ? 'si' : 'no')
  } catch {
    // Sin almacén, dura hasta cerrar.
  }
  for (const avisar of oyentes) avisar()
}

export const useMascotaActiva = (): boolean => useSyncExternalStore(escuchar, mascotaActiva, () => true)

const CLAVE_NOMBRE = 'mascota-nombre'
/** Lo más largo que puede ser su nombre. */
export const LARGO_NOMBRE = 18
let propio: string | null = null

/** El nombre que le ha puesto la persona, o vacío. */
export function nombrePropio(): string {
  if (propio === null) {
    try {
      propio = (localStorage.getItem(CLAVE_NOMBRE) ?? '').slice(0, LARGO_NOMBRE)
    } catch {
      // Sin almacén: sin nombre propio.
      propio = ''
    }
  }
  return propio
}

export function ponerNombre(nombre: string) {
  propio = nombre.slice(0, LARGO_NOMBRE)
  try {
    localStorage.setItem(CLAVE_NOMBRE, propio.trim())
  } catch {
    // Sin almacén, dura hasta cerrar.
  }
  for (const avisar of oyentes) avisar()
}

export const useNombrePropio = (): string => useSyncExternalStore(escuchar, nombrePropio, () => '')

/** Cómo se llama: el nombre que le han puesto o el que trae. El suyo se traduce; el puesto, no. */
export const nombreDeLaMascota = (t: (texto: string) => string): string => nombrePropio().trim() || t(nombreDeFabrica(mascotaPuesta()) ?? 'Prime')

const CLAVE_VISITA = 'mascota-visita'

/** Días desde la última vez que saludó; null si aún no lo ha hecho. */
export function diasSinVerla(): number | null {
  try {
    const antes = Number(localStorage.getItem(CLAVE_VISITA))
    return antes ? (Date.now() - antes) / 86_400_000 : null
  } catch {
    // Sin almacén no se sabe: se presenta.
    return null
  }
}

export function apuntarVisita() {
  try {
    localStorage.setItem(CLAVE_VISITA, String(Date.now()))
  } catch {
    // Sin almacén, la próxima vez vuelve a presentarse.
  }
}
