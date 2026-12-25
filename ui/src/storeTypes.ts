/** Piezas del estado que se guardan para deshacer y para editar dentro de un compuesto. */
import type { Size } from './model/compose'
import type { Item, Tracks } from './model/connected'
import type { Marker, SequenceContent } from './model/project'
import type { Clip } from './model/timeline'

export interface Snapshot {
  clips: Clip[]
  items: Item[]
  tracks: Tracks
  markers: Marker[]
  selection: number[]
  /** El paso que vino después deshizo solo estos clips (ver model/cliphistory.ts). */
  only?: number[]
}

/** Una línea de tiempo del proyecto (ver sequences.ts). La que se edita vive en el almacén: lo de aquí es lo último que se dejó. */
export interface Sequence extends SequenceContent {
  id: number
  /** Por dónde se iba; no se guarda en el proyecto. */
  view?: { past: Snapshot[]; future: Snapshot[]; selection: number[]; markIn: number | null; markOut: number | null; time: number }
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
