/** La pluma: los puntos y tiradores de una figura sobre el visor, y sus botones en el panel. */
import { Diamond } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from 'react'
import { commands, keyMoment } from '../commands'
import { freed, insertPoint, isFree, pathAt, pathKeyIndex, penOf, removePoint, toggleCurve, type Pen, type PenPoint } from '../model/pen'
import type { Clip } from '../model/timeline'
import { beginChange, currentComposition, player, useStore } from '../store'

const round = (v: number) => Math.round(v * 1e4) / 1e4

/** La figura tal como está ahora (con claves, la del instante del cursor). */
function current(clip: Clip): Pen {
  const keys = clip.title?.pathKeys
  const at = keyMoment(clip.id)
  return keys?.length ? pathAt(keys, at ?? clip.from) : penOf(clip.title!.shape!)
}

const find = (id: number) => useStore.getState().items.find((i) => i.id === id)

export function PenControls({ clip }: { clip: Clip }) {
  const editing = useStore((s) => s.penEdit === clip.id)
  const point = useStore((s) => s.penPoint)
  const time = useSyncExternalStore(
    (changed) => player.subscribe(changed),
    () => player.time,
  )
  const shape = clip.title?.shape
  if (!shape) return null
  if (!isFree(shape))
    return freed(shape) ? (
      <button className="secondary" onClick={() => commands.freeShape(clip.id)}>
        Convertir en figura editable punto a punto
      </button>
    ) : null
  const at = keyMoment(clip.id, time)
  const keys = clip.title!.pathKeys ?? []
  const marked = at !== null && pathKeyIndex(keys, at) >= 0
  const pen = current(clip)
  const chosen = Math.min(point, pen.points.length - 1)
  const change = (next: Pen, select = chosen) => {
    const done = beginChange()
    commands.setPen(clip.id, next)
    done()
    useStore.setState({ penPoint: Math.max(0, Math.min(select, next.points.length - 1)) })
  }
  return (
    <div className="pen-controls">
      <button className="secondary" aria-pressed={editing} onClick={() => useStore.setState({ penEdit: editing ? null : clip.id, penPoint: 0 })}>
        {editing ? 'Terminar de editar los puntos' : 'Editar los puntos (pluma)'}
      </button>
      {editing && (
        <>
          <p className="note">
            Punto {chosen + 1} de {pen.points.length}. Arrástralos en el visor.
          </p>
          <div className="prop-chips">
            {/* Con la figura animada se añade o se quita en todas sus claves. */}
            <button
              className="chip"
              onClick={() => {
                commands.repoint(clip.id, (p) => insertPoint(p, chosen, Boolean(shape.closed)))
                useStore.setState({ penPoint: chosen + 1 })
              }}
            >
              Añadir punto
            </button>
            <button
              className="chip"
              disabled={pen.points.length <= 2}
              onClick={() => {
                commands.repoint(clip.id, (p) => removePoint(p, chosen))
                useStore.setState({ penPoint: Math.max(0, chosen - 1) })
              }}
            >
              Quitar punto
            </button>
            <button className="chip" aria-pressed={Boolean(pen.handles[chosen])} onClick={() => change(toggleCurve(pen, chosen))}>
              Punto curvo
            </button>
            <button className="chip" aria-pressed={Boolean(shape.closed)} onClick={() => commands.setTitle(new Set([clip.id]), { shape: { ...shape, closed: !shape.closed } })}>
              Figura cerrada
            </button>
          </div>
        </>
      )}
      <button className="secondary" aria-pressed={marked} disabled={at === null} title={at === null ? 'Pon el cursor dentro del clip' : undefined} onClick={() => commands.togglePathKey(clip.id)}>
        <Diamond size={13} fill={marked ? 'currentColor' : 'none'} /> {marked ? 'Quitar la clave de la figura' : keys.length ? 'Clave de la figura aquí' : 'Animar la figura'}
      </button>
      {keys.length > 0 && <p className="note">{keys.length} claves. Muévete en el tiempo y cambia los puntos: la figura se transforma de una a otra.</p>}
    </div>
  )
}

export function PenHandles() {
  const clip = useStore((s) => {
    if (s.penEdit === null || !s.selection.includes(s.penEdit)) return undefined
    const found = s.items.find((c) => c.id === s.penEdit)
    return found?.title?.shape && isFree(found.title.shape) ? found : undefined
  })
  const chosen = useStore((s) => s.penPoint)
  const [, redraw] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; finish: () => void } | null>(null)

  useEffect(() => {
    if (!clip) return
    const update = () => redraw((n) => n + 1)
    update()
    const stop = player.subscribe(update)
    window.addEventListener('resize', update)
    return () => {
      stop()
      window.removeEventListener('resize', update)
    }
  }, [clip])

  if (!clip) return <div ref={box} className="pen-handles" />
  const stage = box.current?.parentElement
  const canvas = stage?.querySelector('canvas')
  const outer = stage?.getBoundingClientRect()
  const inner = canvas?.getBoundingClientRect()
  const layer = currentComposition()
    .tracks.flat()
    .find((l) => l.clipId === clip.id && l.at <= player.time + 0.002)
  const geometry = layer && (layer.keyed ? layer.keyed(player.time - layer.at).geometry : layer.geometry)
  const title = clip.title!
  const shape = title.shape!
  const pen = current(clip)
  const aspect = inner ? inner.width / inner.height : 1
  const turn = ((shape.turn ?? 0) * Math.PI) / 180
  const layerTurn = ((geometry?.rotate ?? 0) * Math.PI) / 180

  /** De un punto de la figura a la pantalla, pasando por su giro y por la colocación de la capa. */
  const screen = ([px, py]: PenPoint): [number, number] => {
    if (!inner || !outer || !geometry) return [0, 0]
    const [sx, sy] = [px * shape.width, py * shape.height]
    const u = title.x + (sx * Math.cos(turn) - sy * Math.sin(turn)) / aspect
    const v = title.y + sx * Math.sin(turn) + sy * Math.cos(turn)
    const [x, y] = [(u - 0.5) * geometry.width * inner.width, (v - 0.5) * geometry.height * inner.height]
    return [
      inner.left - outer.left + geometry.x * inner.width + x * Math.cos(layerTurn) - y * Math.sin(layerTurn),
      inner.top - outer.top + geometry.y * inner.height + x * Math.sin(layerTurn) + y * Math.cos(layerTurn),
    ]
  }
  /** Un desplazamiento en pantalla, llevado a las medidas de la figura. */
  const local = (dx: number, dy: number): PenPoint => {
    if (!inner || !geometry) return [0, 0]
    const x = dx * Math.cos(-layerTurn) - dy * Math.sin(-layerTurn)
    const y = dx * Math.sin(-layerTurn) + dy * Math.cos(-layerTurn)
    const [h, v] = [(x / (geometry.width * inner.width)) * aspect, y / (geometry.height * inner.height)]
    return [(h * Math.cos(-turn) - v * Math.sin(-turn)) / shape.width, (h * Math.sin(-turn) + v * Math.cos(-turn)) / shape.height]
  }

  /** `part`: 0 = el punto, 1 = tirador de entrada, 2 = de salida. */
  const nudge = (index: number, part: 0 | 1 | 2, dx: number, dy: number) => {
    const found = find(clip.id)
    if (!found) return
    const now = current(found)
    const [mx, my] = local(dx, dy)
    const points = now.points.map((p, i): PenPoint => (i === index && part === 0 ? [round(p[0] + mx), round(p[1] + my)] : p))
    const handles = now.handles.map((h, i) => {
      if (i !== index || part === 0 || !h) return h
      const next = [...h] as [number, number, number, number]
      const at = part === 1 ? 0 : 2
      next[at] = round(next[at] + mx)
      next[at + 1] = round(next[at + 1] + my)
      return next
    })
    commands.setPen(clip.id, { points, handles })
  }

  const events = (index: number, part: 0 | 1 | 2) => ({
    onPointerDown(e: PointerEvent<HTMLButtonElement>) {
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      useStore.setState({ penPoint: index })
      drag.current = { x: e.clientX, y: e.clientY, finish: beginChange() }
    },
    onPointerMove(e: PointerEvent<HTMLButtonElement>) {
      const now = drag.current
      if (!now) return
      nudge(index, part, e.clientX - now.x, e.clientY - now.y)
      now.x = e.clientX
      now.y = e.clientY
    },
    onPointerUp() {
      drag.current?.finish()
      drag.current = null
    },
    onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
      const step = e.shiftKey ? 10 : 2
      const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key]
      if (!by) return
      e.preventDefault()
      e.stopPropagation()
      useStore.setState({ penPoint: index })
      const finish = beginChange()
      nudge(index, part, by[0], by[1])
      finish()
    },
  })

  const selected = Math.min(chosen, pen.points.length - 1)
  const handle = pen.handles[selected]
  const arms = handle
    ? ([1, 2] as const).map((part) => {
        const [x, y] = pen.points[selected]
        const k = part === 1 ? 0 : 2
        return { part, from: screen([x, y]), to: screen([x + handle[k], y + handle[k + 1]]) }
      })
    : []

  return (
    <div ref={box} className="pen-handles">
      <svg aria-hidden="true">
        {arms.map(({ part, from, to }) => (
          <line key={part} className="arm" x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} />
        ))}
      </svg>
      {pen.points.map((p, i) => {
        const [x, y] = screen(p)
        return <button key={i} className="point" aria-pressed={i === selected} style={{ left: x, top: y }} aria-label={`Punto ${i + 1}`} title={`Punto ${i + 1}`} {...events(i, 0)} />
      })}
      {arms.map(({ part, to }) => {
        const name = part === 1 ? 'Tirador de entrada del punto' : 'Tirador de salida del punto'
        return <button key={part} className="grip" style={{ left: to[0], top: to[1] }} aria-label={name} title={name} {...events(selected, part)} />
      })}
    </div>
  )
}
