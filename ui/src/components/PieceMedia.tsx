/**
 * Las fotos y los iconos que una pieza enseña, para cambiarlos ahí mismo: se ven los que lleva
 * puestos (aunque sean de ejemplo) y se sustituyen con un clic.
 */
import { FolderOpen, Pencil, RotateCcw, X } from '../icons'
import { commands } from '../commands'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { appIcon } from '../media/appicons'
import { icon, type Brush } from '../media/elements'
import { picture, sample, samplesIn, PHOTOS, FACES } from '../media/samples'
import { alPrimerCuadroHtml } from '../media/htmllayer'
import { onArrival } from '../media/stored'
import { drawTitle } from '../media/titles'
import { APPS } from '../model/apps'
import type { Graphic } from '../model/graphics'
import { KIT_ICONS } from '../model/kit'
import { slotsOf, WHOLE } from '../model/photos'
import type { Shape } from '../model/shapes'
import type { Title } from '../model/title'
import { platform } from '../platform'
import { adopt, beginChange, notify, useStore } from '../store'

/** Vuelve a pintar cuando llega una foto que faltaba. */
function useArrivals(): number {
  const [count, setCount] = useState(0)
  useEffect(() => {
    const otra = () => setCount((n) => n + 1)
    const sinFotos = onArrival(otra)
    // La primera imagen de una capa HTML llega aparte (ver htmllayer.ts).
    const sinHtml = alPrimerCuadroHtml(otra)
    return () => {
      sinFotos()
      sinHtml()
    }
  }, [])
  return count
}

function Canvas({ width, height, paint, version }: { width: number; height: number; paint: (g: CanvasRenderingContext2D) => void; version: unknown }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = ref.current!.getContext('2d')!
    g.clearRect(0, 0, width, height)
    paint(g)
    // `paint` cambia en cada dibujo: manda `version`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, version])
  return <canvas ref={ref} width={width} height={height} aria-hidden />
}

/** Una foto recortada al cuadrado: de la biblioteca o de ejemplo. */
function Thumb({ id }: { id: string }) {
  const asset = useStore((s) => s.media[id]?.asset)
  const arrived = useArrivals()
  const image = asset?.image ?? picture(id)
  return (
    <Canvas
      width={96}
      height={96}
      version={`${id}:${arrived}:${Boolean(image)}`}
      paint={(g) => {
        if (!image) return
        const scale = Math.max(96 / image.width, 96 / image.height)
        g.drawImage(image, 48 - (image.width * scale) / 2, 48 - (image.height * scale) / 2, image.width * scale, image.height * scale)
      }}
    />
  )
}

/** De dónde sale una foto nueva: un archivo, la biblioteca o las de ejemplo. */
function PhotoSource({ examples, onPick }: { examples: string[]; onPick: (photo: string) => void }) {
  const order = useStore((s) => s.order)
  const media = useStore((s) => s.media)
  const library = order.filter((m) => media[m]?.info.image && !media[m].info.name.startsWith('Base '))
  const bring = async () => {
    try {
      const made = await platform.pickPicture()
      if (!made) return
      await adopt(made)
      onPick(made.id)
    } catch (e) {
      notify((e as Error).message, { kind: 'error' })
    }
  }
  const grid = (label: string, list: string[]) => (
    <>
      <span className="label">{label}</span>
      <div className="photo-grid" role="group" aria-label={label}>
        {list.map((photo) => (
          <button key={photo} type="button" onClick={() => onPick(photo)} title={media[photo]?.info.name ?? photo.split(':')[1]} aria-label={media[photo]?.info.name ?? photo.split(':')[1]}>
            <Thumb id={photo} />
          </button>
        ))}
      </div>
    </>
  )
  return (
    <>
      <button type="button" className="primary" onClick={() => void bring()}>
        <FolderOpen size={13} /> Elegir un archivo…
      </button>
      {library.length > 0 && grid('Tu biblioteca', library)}
      {grid('Ejemplos', examples)}
    </>
  )
}

type SliderRow = (id: string, label: string, shown: string, min: number, max: number, step: number, value: number, apply: (value: number) => void) => ReactNode

/** La foto que rellena una forma: se ve, se cambia, se acerca y se mueve. */
export function ShapePhoto({ id, title, slider }: { id: number; title: Title; slider: SliderRow }) {
  const shape = title.shape!
  const items = useStore((s) => s.items)
  const [everywhere, setEverywhere] = useState(true)
  const twins = items.filter((i) => i.id !== id && i.title?.shape?.photo === shape.photo)

  /** Cambia la forma elegida y, si se pide, las demás que llevan la misma foto. */
  const change = (patch: Partial<Shape>, others = false) => {
    commands.setTitle(new Set([id]), { shape: { ...shape, ...patch } })
    if (others) for (const twin of twins) commands.setTitle(new Set([twin.id]), { shape: { ...twin.title!.shape!, ...patch } })
  }
  const once = (patch: Partial<Shape>, others = false) => {
    const done = beginChange()
    change(patch, others)
    done()
  }
  const place = (label: string, key: 'photoZoom' | 'photoX' | 'photoY', min: number, max: number, rest: number) => {
    const value = Math.round((shape[key] ?? rest) * 100)
    return slider(`foto-${key}`, label, `${value} %`, min, max, 1, value, (v) => change({ [key]: v / 100 }))
  }

  return (
    <div className="piece-photos section-body">
      <span className="label">Foto de la forma</span>
      <div className="photo-grid numbered">
        <button type="button" aria-label="Foto actual" aria-pressed>
          <Thumb id={shape.photo!} />
        </button>
      </div>
      {twins.length > 0 && (
        <label className="row switch">
          <span>Cambiar también en las otras {twins.length} capas con esta foto</span>
          <input type="checkbox" role="switch" checked={everywhere} onChange={(e) => setEverywhere(e.target.checked)} />
        </label>
      )}
      {place('Acercar', 'photoZoom', 100, 300, 1)}
      {place('A los lados', 'photoX', -50, 50, 0)}
      {place('Arriba o abajo', 'photoY', -50, 50, 0)}
      <div className="photo-choose">
        <strong>Cambiar la foto</strong>
        <PhotoSource examples={PHOTOS.map((p) => `muestra:${p}`)} onPick={(photo) => once({ photo }, everywhere)} />
      </div>
      <button type="button" className="secondary" onClick={() => once({ photo: undefined, photoZoom: undefined, photoX: undefined, photoY: undefined })}>
        <X size={13} /> Quitar la foto
      </button>
    </div>
  )
}

/** Las fotos que la pieza enseña ahora mismo, en su orden. */
function shownPhotos(title: Title): string[] {
  const own = title.graphic!.images
  if (own?.length) return own
  return samplesIn(() => {
    // Varios momentos: algunas van sacando las fotos poco a poco.
    for (const time of [0.4, 1.6, 3.5]) drawTitle(title, { width: 192, height: 108 }, { time, length: 6 })
  })
}

export function PiecePhotos({ title, id, set }: { title: Title; id: number; set: (change: Partial<Graphic>) => void }) {
  const graphic = title.graphic!
  const [chosen, setChosen] = useState<number | null>(null)
  const [shown, setShown] = useState<string[]>([])
  const arrived = useArrivals()

  // Se mira después de pintar el panel: dibujar la pieza lleva su tiempo.
  const key = `${graphic.kind}:${graphic.images?.join()}:${title.text}:${arrived}`
  useEffect(() => {
    const timer = window.setTimeout(() => setShown(shownPhotos(title)), 60)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const own = Boolean(graphic.images?.length) && !graphic.auto
  const examples = shown.some((s) => s.startsWith('cara:')) ? FACES.map((f) => `cara:${f}`) : PHOTOS.map((p) => `muestra:${p}`)

  /** Cambia solo la elegida: las demás siguen como se veían. */
  const replace = (photo: string) => {
    if (chosen === null) return
    const slots = slotsOf(shown, graphic.fit)
    const next = slots.map((s, i) => (i === chosen ? { id: photo, frame: WHOLE } : s))
    set({ images: next.map((s) => s.id), fit: next.map((s) => s.frame), auto: undefined })
    setShown(next.map((s) => s.id))
  }
  return (
    <div className="piece-photos">
      <span className="label">
        Fotos de la pieza ({shown.length}){own ? '' : ': de ejemplo, pulsa una para cambiarla'}
      </span>
      <div className="photo-grid numbered" role="group" aria-label="Fotos de la pieza">
        {shown.map((photo, i) => (
          <button key={`${photo}-${i}`} type="button" aria-pressed={chosen === i} aria-label={`Foto ${i + 1}`} onClick={() => setChosen(chosen === i ? null : i)}>
            <Thumb id={photo} />
            <b>{i + 1}</b>
          </button>
        ))}
      </div>
      {chosen !== null && chosen < shown.length && (
        <div className="photo-choose">
          <strong>Cambiar la foto {chosen + 1}</strong>
          <PhotoSource examples={examples} onPick={replace} />
        </div>
      )}
      <button type="button" className="secondary" onClick={() => useStore.setState({ dialog: 'photos', photoItem: id })}>
        <Pencil size={13} /> Elegir fotos…
      </button>
      {own && (
        <button type="button" className="secondary" onClick={() => (set({ images: undefined, fit: undefined, auto: undefined }), setChosen(null))}>
          <RotateCcw size={13} /> Fotos de ejemplo
        </button>
      )}
    </div>
  )
}

/** Una rejilla de dibujos para elegir uno. */
function Choices({ label, value, options, draw, onPick }: { label: string; value: string; options: [string, string][]; draw: (g: CanvasRenderingContext2D, id: string) => void; onPick: (id: string) => void }): ReactNode {
  return (
    <div className="piece-icons">
      <span className="label">{label}</span>
      <div className="icon-grid" role="group" aria-label={label}>
        {options.map(([id, name]) => (
          <button key={id} type="button" aria-pressed={value === id} aria-label={name} title={name} onClick={() => onPick(id)}>
            <Canvas width={56} height={56} version={id} paint={(g) => draw(g, id)} />
          </button>
        ))}
      </div>
    </div>
  )
}

/** Un pincel suelto: los dibujos de iconos esperan uno de una pieza. */
const brush = (g: CanvasRenderingContext2D) => ({ g, u: 1, t: 0, length: 1, title: { text: '' } }) as unknown as Brush

export function IconChoices({ value, onPick, removable }: { value: string; onPick: (icon: string) => void; removable?: boolean }) {
  const names = removable ? ['none', 'punto', 'arrow-right', ...KIT_ICONS] : KIT_ICONS
  const options = [...new Set([value, ...names])].map((n): [string, string] => [n, n === 'none' ? 'Sin icono' : n === 'punto' ? 'Un punto' : n])
  return (
    <Choices
      label="Icono"
      value={value}
      options={options}
      onPick={onPick}
      draw={(g, id) => {
        if (id !== 'none' && id !== 'punto') return icon(brush(g), id, 28, 28, 34, '#9aa0a6', 2)
        g.beginPath()
        g.arc(28, 28, id === 'punto' ? 8 : 14, 0, Math.PI * 2)
        g.fillStyle = g.strokeStyle = '#9aa0a6'
        g.lineWidth = 2.5
        if (id === 'punto') return g.fill()
        g.moveTo(18, 38)
        g.lineTo(38, 18)
        g.stroke()
      }}
    />
  )
}

export function AppChoices({ value, onPick }: { value: string; onPick: (app: string) => void }) {
  return <Choices label="Aplicación" value={value} options={APPS.map((a) => [a.id, a.name])} onPick={onPick} draw={(g, id) => appIcon(brush(g), id, 28, 28, 52)} />
}

// Las de ejemplo se piden al abrir el panel, para que la rejilla no salga vacía.
export const preloadExamples = () => PHOTOS.forEach((p) => sample(`muestra:${p}`))
