/** Sobre el visor, con varias capas elegidas: el contorno de cada una, el del conjunto y el recuadro de elegir. */
import { useEffect, useRef, useState } from 'react'
import type { Bounds } from '../model/bounds'
import { player, useStore } from '../store'
import { layersNow, outlineOf } from '../viewerSelect'
import { useViewerUi } from '../viewerUi'
import { useViewZoom } from '../viewZoom'

interface Measured {
  rect: { left: number; top: number; width: number; height: number }
  boxes: ({ id: number } & Bounds)[]
}

export function MultiSelection() {
  const selection = useStore((s) => s.selection)
  const items = useStore((s) => s.items)
  const marquee = useViewerUi((s) => s.marquee)
  // Mientras se arrastra el recuadro se enseña lo que quedaría elegido; solo se vuelve a medir cuando eso cambia.
  const picking = marquee?.ids.join(',')
  const view = useViewZoom()
  const root = useRef<HTMLDivElement>(null)
  const [measured, setMeasured] = useState<Measured | null>(null)
  const active = selection.length > 1 || marquee !== null

  useEffect(() => {
    if (!active) return void setMeasured(null)
    const measure = () => {
      const stage = root.current?.parentElement
      const canvas = stage?.querySelector('canvas')
      if (!stage || !canvas || player.playing) return void setMeasured(null)
      const outer = stage.getBoundingClientRect()
      const inner = canvas.getBoundingClientRect()
      const chosen = useViewerUi.getState().marquee?.ids ?? useStore.getState().selection
      setMeasured({
        rect: { left: inner.left - outer.left, top: inner.top - outer.top, width: inner.width, height: inner.height },
        boxes: chosen.length > 1 || (picking && chosen.length) ? layersNow(chosen).map(({ item }) => ({ id: item.id, ...outlineOf(item) })) : [],
      })
    }
    measure()
    const stop = player.subscribe(measure)
    // El visor cambia de sitio al abrirse o cerrarse los paneles.
    const stage = root.current?.parentElement
    const watch = stage ? new ResizeObserver(measure) : null
    if (stage) watch?.observe(stage)
    return () => {
      stop()
      watch?.disconnect()
    }
  }, [active, selection, items, view, picking])

  const place = (left: number, top: number, width: number, height: number) => ({
    left: measured!.rect.left + left * measured!.rect.width,
    top: measured!.rect.top + top * measured!.rect.height,
    width: width * measured!.rect.width,
    height: height * measured!.rect.height,
  })
  const boxes = measured?.boxes ?? []
  const union = boxes.length > 1 && {
    left: Math.min(...boxes.map((b) => b.x - b.width / 2)),
    top: Math.min(...boxes.map((b) => b.y - b.height / 2)),
    right: Math.max(...boxes.map((b) => b.x + b.width / 2)),
    bottom: Math.max(...boxes.map((b) => b.y + b.height / 2)),
  }

  return (
    <div ref={root} className="sel-layer" aria-hidden>
      {measured &&
        boxes.map((box) => (
          <div key={box.id} className="multi-box" style={{ ...place(box.x - box.width / 2, box.y - box.height / 2, box.width, box.height), transform: box.rotate ? `rotate(${box.rotate}deg)` : undefined }} />
        ))}
      {measured && union && <div className="multi-union" style={place(union.left, union.top, union.right - union.left, union.bottom - union.top)} />}
      {measured && marquee && <div className="multi-marquee" style={place(marquee.area.left, marquee.area.top, marquee.area.right - marquee.area.left, marquee.area.bottom - marquee.area.top)} />}
    </div>
  )
}
