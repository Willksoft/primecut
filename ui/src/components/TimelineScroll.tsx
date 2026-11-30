/** La barra horizontal del timeline: dice qué parte se ve y deja arrastrarla. */
import { useRef, useSyncExternalStore, type PointerEvent } from 'react'
import { duration } from '../model/timeline'
import { player, useStore } from '../store'
import { GUTTER, timelineView as view } from '../timelineView'

const subscribe = (changed: () => void) => {
  const stop = [view.subscribe(changed), useStore.subscribe(changed), player.subscribe(changed)]
  window.addEventListener('resize', changed)
  return () => {
    stop.forEach((end) => end())
    window.removeEventListener('resize', changed)
  }
}

/** Lo que mide la barra entera, lo que se ve y dónde empieza, en segundos. */
const measure = () => {
  const total = duration(useStore.getState().clips)
  const seen = view.visible
  // El mismo margen que deja el desplazamiento: se puede pasar un poco del final.
  const whole = Math.max(total + seen * 0.3, view.scroll + seen)
  return [total, seen, view.scroll, whole].map((v) => v.toFixed(3)).join('|')
}

export function TimelineScroll() {
  const [total, seen, scroll, whole] = useSyncExternalStore(subscribe, measure).split('|').map(Number)
  const track = useRef<HTMLDivElement>(null)
  const grab = useRef<{ x: number; scroll: number } | null>(null)
  if (!total) return null

  const share = Math.min(1, seen / whole)
  const start = Math.min(1 - share, scroll / whole)

  const down = (e: PointerEvent) => {
    const box = track.current!.getBoundingClientRect()
    // Un clic fuera del asa lleva la vista hasta ahí.
    if (!(e.target as HTMLElement).dataset.thumb) view.scrollTo(((e.clientX - box.left) / box.width) * whole - seen / 2)
    grab.current = { x: e.clientX, scroll: view.scroll }
    track.current!.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    if (!grab.current) return
    const width = track.current!.getBoundingClientRect().width
    view.scrollTo(grab.current.scroll + ((e.clientX - grab.current.x) / width) * whole)
  }

  return (
    <div className="timeline-scroll" style={{ paddingLeft: GUTTER }}>
      <div
        ref={track}
        className="timeline-scroll-track"
        role="scrollbar"
        aria-label="Desplazar el timeline"
        aria-orientation="horizontal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round((start / Math.max(1e-6, 1 - share)) * 100) || 0}
        aria-controls="timeline-canvas"
        tabIndex={0}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={() => (grab.current = null)}
        onPointerCancel={() => (grab.current = null)}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
          e.preventDefault()
          e.stopPropagation()
          view.scrollTo(view.scroll + (e.key === 'ArrowLeft' ? -1 : 1) * seen * 0.2)
        }}
      >
        <div data-thumb="1" className="timeline-scroll-thumb" style={{ left: `${start * 100}%`, width: `${share * 100}%` }} />
      </div>
    </div>
  )
}
