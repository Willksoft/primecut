/** Piezas del inspector que no dependen de lo elegido: las secciones plegables, las constantes y el bloque de montaje. */
import { AudioLines, ChevronRight, Ellipsis, Eye, EyeOff, Palette, RotateCcw, SlidersHorizontal, Type, Wand2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { commands } from '../commands'
import { useStore } from '../store'

export const SPEEDS = [0.25, 0.5, 1, 1.5, 2, 4]
export const CROP = ['Izquierda', 'Arriba', 'Derecha', 'Abajo']
/** Imagen pequeña en una esquina. */
export const CORNERS: [label: string, symbol: string, x: number, y: number][] = [
  ['Arriba a la izquierda', '↖', -0.3, -0.3],
  ['Arriba a la derecha', '↗', 0.3, -0.3],
  ['Abajo a la izquierda', '↙', -0.3, 0.3],
  ['Abajo a la derecha', '↘', 0.3, 0.3],
]

export const COLORS: [key: 'exposure' | 'contrast' | 'saturation' | 'temperature' | 'tint' | 'hue', name: string][] = [
  ['exposure', 'Exposición'],
  ['contrast', 'Contraste'],
  ['saturation', 'Saturación'],
  ['temperature', 'Temperatura'],
  ['tint', 'Tinte'],
  ['hue', 'Tono'],
]

export type Tab = 'text' | 'style' | 'video' | 'color' | 'audio' | 'motion' | 'more'
/** Las mismas pestañas siempre en el mismo orden: qué lleva, cómo se ve, cómo se mueve y lo demás. */
export const TABS: Record<Tab, [name: string, icon: typeof Type]> = {
  text: ['Contenido', Type],
  style: ['Estilo', Palette],
  video: ['Básico', SlidersHorizontal],
  color: ['Color', Palette],
  audio: ['Audio', AudioLines],
  motion: ['Animar', Wand2],
  more: ['Más', Ellipsis],
}

/** Apartado plegable, con botón para apagarlo y para dejarlo como estaba. */
export function Section({
  id,
  title,
  initially = false,
  on,
  onToggle,
  onReset,
  used,
  children,
}: {
  id: string
  title: string
  initially?: boolean
  /** Si lo del apartado se aplica; sin `onToggle` no se puede apagar. */
  on?: boolean
  onToggle?: () => void
  /** Solo se ofrece cuando hay algo que restablecer. */
  onReset?: () => void
  /** Hay algo puesto que se pueda apagar; si no se dice, cuando hay algo que restablecer. */
  used?: boolean
  children: ReactNode
}) {
  const key = `inspector-${id}`
  const [open, setOpen] = useState(() => (localStorage.getItem(key) ?? String(initially)) === 'true')
  const toggle = () => {
    localStorage.setItem(key, String(!open))
    setOpen(!open)
  }
  return (
    <section className="section" data-off={on === false || undefined} data-changed={Boolean(onReset || used) || undefined}>
      <header>
        <button className="section-title" aria-expanded={open} onClick={toggle}>
          <ChevronRight size={13} aria-hidden />
          <span>{title}</span>
        </button>
        {onReset && (
          <button className="icon" onClick={onReset} aria-label={`Restablecer ${title.toLowerCase()}`} title="Restablecer">
            <RotateCcw size={13} />
          </button>
        )}
        {onToggle && (on === false || (used ?? Boolean(onReset))) && (
          <button
            className="icon"
            aria-pressed={on !== false}
            onClick={onToggle}
            aria-label={`Aplicar ${title.toLowerCase()}`}
            title={on === false ? 'Apagado: clic para aplicarlo' : 'Apagar sin perder los valores'}
          >
            {on === false ? <EyeOff size={13} /> : <Eye size={13} />}
          </button>
        )}
      </header>
      <div className="section-body" hidden={!open}>
        {children}
      </div>
    </section>
  )
}

/** Grupos, sincronía por sonido y multicámara, según lo que haya elegido. */
export function Montage({ ids }: { ids: Set<number> }) {
  const clips = useStore((s) => s.clips)
  const items = useStore((s) => s.items)
  const media = useStore((s) => s.media)
  const active = useStore((s) => s.activeMedia)
  const grouped = [...clips, ...items].some((c) => ids.has(c.id) && c.group)
  const main = ids.size === 1 ? clips.find((c) => ids.has(c.id) && media[c.mediaId]?.info.hasAudio) : undefined
  const other = main && active && active !== main.mediaId && media[active]?.info.hasAudio ? media[active].info.name : null
  const angles = [...new Set(items.flatMap((i) => (i.angle ? [i.angle] : [])))].sort((a, b) => a - b)

  if (ids.size < 2 && !grouped && !other && !angles.length) return null
  return (
    <div className="montage">
      {ids.size > 1 && !grouped && (
        <button className="toggle" onClick={commands.group}>
          Agrupar (Ctrl+G)
        </button>
      )}
      {grouped && (
        <button className="toggle" onClick={commands.ungroup}>
          Desagrupar
        </button>
      )}
      {other && (
        <button className="toggle" onClick={commands.sync} title="Alinea las dos grabaciones comparando su sonido">
          Sincronizar con {other}
        </button>
      )}
      {angles.length > 0 && (
        <>
          <span>Cámara desde el cursor</span>
          <div className="segmented" role="group" aria-label="Cámara desde el cursor">
            {[1, ...angles].map((n) => (
              <button key={n} onClick={() => commands.angle(n)}>
                {n}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

/** Solo aparece cuando hay clips elegidos. */
