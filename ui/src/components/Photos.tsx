/**
 * Las fotos de una pieza (carrusel, producto, escena…). En el panel derecho se ven en orden
 * y se arrastran; el editor grande sirve para añadir, cambiar y encuadrar viendo el resultado.
 */
import { ArrowDownAZ, ArrowLeftRight, ImagePlus, Images, Pencil, Replace, Trash2, X } from '../icons'
import { useEffect, useRef, useState } from 'react'
import { drawGraphic } from '../media/graphics'
import { graphicClock, type Graphic } from '../model/graphics'
import { byName, fromSlots, insertSlots, moveSlot, removeSlot, replaceSlot, slotsOf, tidyFrame, WHOLE, type Frame, type Slot } from '../model/photos'
import type { Title } from '../model/title'
import { platform } from '../platform'
import { commands } from '../commands'
import { beginChange, collectPhotos, projectCanvas, useStore } from '../store'
import { Sheet } from './Sheet'
import { Slider } from './Slider'

const DRAG = 'application/x-primecut-photo'

/** Una foto recortada al cuadro, con el encuadre que se le haya puesto. */
function Picture({ id, width, height, frame = WHOLE }: { id: string; width: number; height: number; frame?: Frame }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const image = useStore((s) => s.media[id]?.asset?.image)
  const [zoom, x, y] = frame
  useEffect(() => {
    const g = canvas.current?.getContext('2d')
    if (!g) return
    g.clearRect(0, 0, width, height)
    if (!image) return
    const scale = Math.max(width / image.width, height / image.height) * zoom
    const w = image.width * scale
    const h = image.height * scale
    g.drawImage(image, (width - w) / 2 + (x * Math.max(0, w - width)) / 2, (height - h) / 2 + (y * Math.max(0, h - height)) / 2, w, h)
  }, [image, width, height, zoom, x, y])
  return <canvas ref={canvas} width={width} height={height} draggable={false} aria-hidden />
}

/** Las que están puestas, numeradas, para arrastrarlas a su sitio. */
function Strip({ slots, chosen, onChoose, onChange, onDropPhoto }: {
  slots: Slot[]
  chosen: number
  onChoose: (i: number) => void
  onChange: (slots: Slot[], chosen: number) => void
  /** Una foto de la biblioteca soltada en un sitio. */
  onDropPhoto?: (id: string, at: number) => void
}) {
  const names = useStore((s) => s.media)
  const [over, setOver] = useState(-1)
  const drop = (e: React.DragEvent, at: number) => {
    const data = e.dataTransfer.getData(DRAG)
    if (!data) return
    e.preventDefault()
    e.stopPropagation()
    setOver(-1)
    const { from, id } = JSON.parse(data) as { from?: number; id?: string }
    if (from !== undefined) onChange(moveSlot(slots, from, at), at)
    else if (id) onDropPhoto?.(id, at)
  }
  const carry = (e: React.DragEvent, data: object) => e.dataTransfer.setData(DRAG, JSON.stringify(data))

  return (
    <ol className="photo-strip" onDragLeave={() => setOver(-1)}>
      {slots.map((slot, i) => (
        <li
          key={`${slot.id}-${i}`}
          draggable
          data-chosen={i === chosen || undefined}
          data-over={i === over || undefined}
          title={`${names[slot.id]?.info.name ?? 'Foto'} — arrástrala para cambiar el orden`}
          onDragStart={(e) => carry(e, { from: i })}
          onDragOver={(e) => {
            if (!e.dataTransfer.types.includes(DRAG)) return
            e.preventDefault()
            setOver(i)
          }}
          onDrop={(e) => drop(e, i)}
          onDragEnd={() => setOver(-1)}
        >
          <button type="button" onClick={() => onChoose(i)} aria-pressed={i === chosen} aria-label={`Foto ${i + 1}`}>
            <Picture id={slot.id} width={72} height={72} frame={slot.frame} />
          </button>
          <b>{i + 1}</b>
          <button type="button" className="photo-remove" aria-label={`Quitar la foto ${i + 1}`} title="Quitar" onClick={() => onChange(removeSlot(slots, i), Math.max(0, i - 1))}>
            <X size={11} />
          </button>
        </li>
      ))}
      <li
        className="photo-end"
        data-over={over === slots.length || undefined}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes(DRAG)) return
          e.preventDefault()
          setOver(slots.length)
        }}
        onDrop={(e) => drop(e, slots.length)}
      >
        {slots.length ? 'Soltar al final' : 'Aún no hay fotos'}
      </li>
    </ol>
  )
}

/** Lo que se ve en el panel derecho. */
export function PhotoList({ graphic, set, id }: { graphic: Graphic; set: (change: Partial<Graphic>) => void; id: number }) {
  const [chosen, setChosen] = useState(0)
  const slots = slotsOf(graphic.images, graphic.fit)
  return (
    <>
      <span className="label">Fotos ({slots.length}), en este orden</span>
      {graphic.auto && slots.length > 0 && <p className="note">Son las de tu biblioteca, puestas solas.</p>}
      <Strip
        slots={slots}
        chosen={chosen}
        onChoose={setChosen}
        onChange={(next, at) => {
          set({ ...fromSlots(next), auto: undefined })
          setChosen(at)
        }}
      />
      <button className="primary" onClick={() => useStore.setState({ dialog: 'photos', photoItem: id })}>
        <Pencil size={13} /> Elegir fotos…
      </button>
    </>
  )
}

/** El resultado, en marcha, mientras se eligen. */
function Result({ title }: { title: Title }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef(title)
  latest.current = title
  const { width, height } = projectCanvas()
  const tall = Math.round((420 * height) / width)
  const w = tall > 260 ? Math.round((260 * width) / height) : 420
  const h = tall > 260 ? 260 : tall

  useEffect(() => {
    const g = canvas.current!.getContext('2d')!
    const start = performance.now()
    const timer = window.setInterval(() => {
      g.fillStyle = '#15171c'
      g.fillRect(0, 0, w, h)
      const t = (performance.now() - start) / 1000
      drawGraphic(g, latest.current, { width: w, height: h }, graphicClock(latest.current, (t % 14) + 0.4))
    }, 66)
    return () => window.clearInterval(timer)
  }, [w, h])

  return <canvas ref={canvas} width={w} height={h} className="photo-result" aria-label="Así se ve la pieza" />
}

export function PhotoEditor() {
  const itemId = useStore((s) => s.photoItem)
  const item = useStore((s) => s.items.find((i) => i.id === itemId))
  const order = useStore((s) => s.order)
  const media = useStore((s) => s.media)
  const [chosen, setChosen] = useState(0)
  const [replacing, setReplacing] = useState(false)
  const drag = useRef<{ x: number; y: number; frame: Frame; done: () => void } | null>(null)
  const title = item?.title
  const graphic = title?.graphic

  const library = order.filter((id) => media[id].info.image && !media[id].info.name.startsWith('Base '))
  const slots = slotsOf(graphic?.images, graphic?.fit)
  const at = Math.max(0, Math.min(chosen, slots.length - 1))
  const slot = slots[at]

  /** Escribe la lista nueva; desde ese momento las fotos son las elegidas, no las puestas solas. */
  const write = (next: Slot[], live = false) => {
    const now = useStore.getState().items.find((i) => i.id === itemId)?.title?.graphic
    if (!now) return
    const done = live ? null : beginChange()
    commands.setTitle(new Set([itemId!]), { graphic: { ...now, ...fromSlots(next), auto: undefined } })
    done?.()
  }
  /** Las puestas solas se sustituyen en cuanto el usuario elige las suyas. */
  const current = () => {
    const now = useStore.getState().items.find((i) => i.id === itemId)?.title?.graphic
    return now?.auto ? [] : slotsOf(now?.images, now?.fit)
  }
  const add = (ids: string[], where?: number) => {
    const base = current()
    write(insertSlots(base, ids, where ?? base.length))
    setChosen(where ?? base.length)
  }

  // Mientras está abierto, lo que se importe (con el botón o arrastrado) entra en la pieza.
  const adding = useRef(add)
  adding.current = add
  useEffect(() => collectPhotos((ids) => adding.current(ids)), [])

  const pick = (id: string) => {
    if (replacing && slot && !graphic?.auto) {
      write(replaceSlot(slots, at, id))
      setReplacing(false)
    } else add([id])
  }
  const reframe = (next: Frame, live = false) => write(slots.map((s, i) => (i === at ? { ...s, frame: tidyFrame(next) } : s)), live)

  return (
    <Sheet title="Fotos de la pieza" action="Listo" only wide onSubmit={() => useStore.setState({ dialog: null })}>
      {!title || !graphic ? (
        <p className="note">Esa pieza ya no está en el timeline.</p>
      ) : (
        <div
          className="photo-editor"
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes('Files')) {
              e.preventDefault()
              e.stopPropagation()
            }
          }}
          onDrop={(e) => {
            if (!e.dataTransfer.files.length) return
            e.preventDefault()
            e.stopPropagation()
            platform.drop(e.dataTransfer.files)
          }}
        >
          <div className="photo-stage">
            <Result title={title} />
            {slot && (
              <div className="photo-frame">
                <span className="label">Encuadre de la foto {at + 1}: arrástrala</span>
                <div
                  className="photo-pan"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId)
                    drag.current = { x: e.clientX, y: e.clientY, frame: slot.frame, done: beginChange() }
                  }}
                  onPointerMove={(e) => {
                    const d = drag.current
                    if (!d) return
                    // Arrastrar la foto a la derecha enseña lo que había a la izquierda.
                    reframe([d.frame[0], d.frame[1] - (e.clientX - d.x) / 90, d.frame[2] - (e.clientY - d.y) / 70], true)
                  }}
                  onPointerUp={() => {
                    drag.current?.done()
                    drag.current = null
                  }}
                >
                  <Picture id={slot.id} width={200} height={150} frame={slot.frame} />
                </div>
                <label className="row switch">
                  <span>Acercar</span>
                  <Slider min={100} max={400} step={5} value={Math.round(slot.frame[0] * 100)} onChange={(e) => reframe([Number(e.target.value) / 100, slot.frame[1], slot.frame[2]])} />
                </label>
                <div className="fx-actions">
                  <button type="button" className="secondary" aria-pressed={replacing} onClick={() => setReplacing(!replacing)}>
                    <Replace size={13} /> {replacing ? 'Elige la nueva abajo' : 'Cambiar esta foto'}
                  </button>
                  <button type="button" className="secondary" onClick={() => reframe(WHOLE)}>
                    Centrar
                  </button>
                </div>
              </div>
            )}
          </div>

          <span className="label">
            En la pieza ({slots.length}). Arrástralas para ordenarlas; la 1 sale primero.
          </span>
          {graphic.auto && <p className="note">Ahora se ven las de tu biblioteca, puestas solas. La primera que elijas empieza tu propia lista.</p>}
          <Strip slots={slots} chosen={at} onChoose={setChosen} onChange={(next, to) => (write(next), setChosen(to))} onDropPhoto={(id, where) => add([id], where)} />
          <div className="fx-actions">
            <button type="button" className="secondary" disabled={slots.length < 2} onClick={() => write(byName(slots, (s) => media[s.id]?.info.name ?? ''))}>
              <ArrowDownAZ size={13} /> Ordenar por nombre
            </button>
            <button type="button" className="secondary" disabled={slots.length < 2} onClick={() => write([...slots].reverse())}>
              <ArrowLeftRight size={13} /> Invertir
            </button>
            <button type="button" className="secondary" disabled={!library.length} onClick={() => (write(insertSlots([], byName(library, (id) => media[id].info.name))), setChosen(0))}>
              <Images size={13} /> Usar todas
            </button>
            <button type="button" className="secondary" disabled={!slots.length} onClick={() => write([])}>
              <Trash2 size={13} /> Vaciar
            </button>
          </div>

          <span className="label">Tus fotos. Clic para añadirla al final, o arrástrala a un sitio.</span>
          <div className="photo-library">
            <button type="button" className="photo-import" onClick={() => void platform.import()}>
              <ImagePlus size={18} />
              <span>Importar del equipo…</span>
              <small>o arrástralas aquí</small>
            </button>
            {library.map((id) => {
              const used = graphic.auto ? [] : slots.flatMap((s, i) => (s.id === id ? [i + 1] : []))
              return (
                <button type="button" key={id} title={media[id].info.name} draggable onDragStart={(e) => e.dataTransfer.setData(DRAG, JSON.stringify({ id }))} onClick={() => pick(id)}>
                  <Picture id={id} width={72} height={72} />
                  {used.length > 0 && <b>{used.join(', ')}</b>}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </Sheet>
  )
}
