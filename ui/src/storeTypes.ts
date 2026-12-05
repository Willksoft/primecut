/** Piezas del estado que se guardan para deshacer y para editar dentro de un compuesto. */
import type { Size } from './model/compose'
import type { Item, Tracks } from './model/connected'
import type { Marker } from './model/project'
import type { Clip } from './model/timeline'

export interface Snapshot {
  clips: Clip[]
  items: Item[]
  tracks: Tracks
  markers: Marker[]
  selection: number[]
}

/** Lo de fuera mientras se edita dentro de un compuesto. */
export interface Level {
  compound: number
  canvas: Size
  clips: Clip[]
  items: Item[]
  markers: Marker[]
  tracks: Tracks
  selection: number[]
  past: Snapshot[]
  future: Snapshot[]
  markIn: number | null
  markOut: number | null
  time: number
}
