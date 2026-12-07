/** Zoom y desplazamiento del timeline, compartidos entre el dibujo y el teclado. */
import { duration } from './model/timeline'
import { player, useStore } from './store'

/** Columna fija con el nombre y los botones de cada pista. */
export const GUTTER = 138
const LEFT = GUTTER + 8
const RIGHT = 12
const PADDING = LEFT + RIGHT
/** Con 3000 px por segundo un cuadro mide unos 100 px. */
const MAX_SCALE = 3000
/** Cuánto se puede alejar por debajo de "todo cabe". */
const FARTHEST = 0.1
/** Al abrir, lo mínimo que se ve de timeline: un clip corto no ocupa todo el ancho. */
const OPENING_SECONDS = 20
/** Y el sitio libre que queda a la derecha para seguir arrastrando. */
const ROOM = 1.15

class TimelineView {
  width = 800
  /** Si el ancho ya es el del lienzo y no el de partida. */
  private measured = false
  /** Segundos que quedan fuera por la izquierda. */
  scroll = 0
  /**
   * Píxeles por segundo; null = timeline vacío o sin medir. Una vez puesto solo lo cambia
   * el usuario: cortar, mover o alargar clips nunca reescala la vista.
   */
  private chosen: number | null = null
  /**
   * «Ajustar» pedido con el timeline sin medir (oculto en la portada, al abrir una plantilla): con ancho 0 la escala
   * saldría negativa, así que se ajusta en cuanto tenga ancho.
   */
  private fitWhenMeasured = false
  onChange: () => void = () => {}
  private watchers = new Set<() => void>()

  subscribe = (watcher: () => void): (() => void) => {
    this.watchers.add(watcher)
    return () => this.watchers.delete(watcher)
  }

  private changed(): void {
    this.onChange()
    for (const watcher of this.watchers) watcher()
  }

  private get minScale(): number {
    return this.fitScale * FARTHEST
  }

  /** El zoom como posición de un deslizador, de 0 a 1. Cada paso multiplica lo mismo. */
  get level(): number {
    return Math.log(this.scale / this.minScale) / Math.log(MAX_SCALE / this.minScale)
  }

  setLevel(level: number): void {
    this.zoom((this.minScale * (MAX_SCALE / this.minScale) ** level) / this.scale)
  }

  private get total(): number {
    return duration(useStore.getState().clips)
  }

  /** Lo que queda para los clips; nunca menos de un píxel, para que la escala no salga negativa ni cero. */
  private get room(): number {
    return Math.max(this.width - PADDING, 1)
  }

  private get fitScale(): number {
    return Math.min(MAX_SCALE, this.room / Math.max(this.total, 1))
  }

  get scale(): number {
    if (this.chosen !== null) return this.chosen
    const total = this.total
    const opening = Math.min(MAX_SCALE, this.room / Math.max(total * ROOM, OPENING_SECONDS))
    if (total && this.measured) this.chosen = opening
    return opening
  }

  resize(width: number): void {
    this.width = width
    this.measured = width > 0
    if (this.measured && this.fitWhenMeasured) {
      this.fitWhenMeasured = false
      this.chosen = this.fitScale
      this.scroll = 0
    }
  }

  /** Otro proyecto o timeline vaciado: la escala se vuelve a elegir. */
  forget(): void {
    this.chosen = null
    this.scroll = 0
    this.fitWhenMeasured = false
  }

  x = (time: number) => LEFT + (time - this.scroll) * this.scale

  time = (x: number) => Math.max(0, Math.min(this.total, this.scroll + (x - LEFT) / this.scale))

  fit(): void {
    if (this.measured) this.chosen = this.fitScale
    else {
      this.chosen = null
      this.fitWhenMeasured = true
    }
    this.scroll = 0
    this.changed()
  }

  /** `anchor` es el punto de pantalla que no se mueve; por defecto, el cursor de reproducción. */
  zoom(factor: number, anchor = this.x(player.time)): void {
    const x = anchor >= 0 && anchor <= this.width ? anchor : this.width / 2
    const time = this.scroll + (x - LEFT) / this.scale
    const next = Math.max(this.minScale, Math.min(MAX_SCALE, this.scale * factor))
    this.chosen = next
    this.scroll = this.scale <= this.fitScale ? 0 : time - (x - LEFT) / this.scale
    this.clamp()
    this.changed()
  }

  pan(pixels: number): void {
    this.scroll += pixels / this.scale
    this.clamp()
    this.changed()
  }

  /** Segundos que caben a lo ancho. */
  get visible(): number {
    return this.room / this.scale
  }

  scrollTo(seconds: number): void {
    this.scroll = seconds
    this.clamp()
    this.changed()
  }

  /** Desplaza lo justo para que el cursor siga a la vista. */
  reveal(time: number): void {
    const x = this.x(time)
    if (x >= LEFT && x <= this.width - RIGHT) return
    this.scroll = time - (this.width * (x > this.width / 2 ? 0.1 : 0.5)) / this.scale
    this.clamp()
  }

  clamp(): void {
    const visible = this.room / this.scale
    this.scroll = Math.max(0, Math.min(this.scroll, this.total - visible * 0.7))
  }
}

export const timelineView = new TimelineView()

/**
 * Una vista quieta con todo el proyecto a lo ancho y los mismos márgenes (el timeline del agente). Aunque el lienzo sea
 * más estrecho que los márgenes (mientras se abre o se encoge la ventana), la escala nunca baja de cero.
 */
export function fittedView(width: number, total: number): { width: number; scale: number; scroll: number; x: (time: number) => number } {
  const scale = Math.min(MAX_SCALE, Math.max(width - PADDING, 1) / Math.max(total, 1))
  return { width, scale, scroll: 0, x: (time) => LEFT + time * scale }
}

/** Olvida lo dibujado al cambiar de proyecto o quedarse sin clips. El almacén y esta vista se importan el uno al otro, así que store.ts lo arranca al final, con los dos ya cargados. */
export function watchTimeline(): void {
  useStore.subscribe((state, previous) => {
    if (state.projectId !== previous.projectId || (previous.clips.length && !state.clips.length)) timelineView.forget()
  })
}
