/** Piezas del inspector que no dependen de lo elegido: las tarjetas plegables, sus pestañas, las constantes y el bloque de montaje. */
import { ChevronDown, Eye, EyeOff, RotateCcw, type Type } from '../icons'
import { createContext, useContext, useState, type ReactNode } from 'react'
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

/** Los temas del panel. Con `inspectorTab` se pide uno desde fuera y el panel baja hasta su tarjeta. */
export type Tab = 'text' | 'style' | 'video' | 'cutout' | 'color' | 'audio' | 'motion' | 'more' | 'speed' | 'info'

/** Lo escrito en «Buscar un ajuste…»: mientras haya algo, todas las tarjetas se abren para poder mirar dentro. */
export const InspectorSearch = createContext('')

/**
 * Una tarjeta del panel: icono, título, lo que se haga desde la cabecera y el contenido plegable, con botón para
 * apagarlo y para dejarlo como estaba. Lo de dentro no se monta hasta que se abre la primera vez.
 */
export function Section({
  id,
  title,
  icon: Icon,
  ask,
  extra,
  keywords,
  initially = false,
  on,
  onToggle,
  onReset,
  used,
  children,
}: {
  id: string
  title: string
  icon?: typeof Type
  /** Con qué temas se llega aquí (separados por espacios); el primero es el de la tarjeta. */
  ask?: string
  /** Lo que va en la cabecera, a la derecha del título. */
  extra?: ReactNode
  /** Palabras que el buscador debe encontrar aunque estén en otra pestaña de la tarjeta. */
  keywords?: string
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
  const searching = useContext(InspectorSearch) !== ''
  const [open, setOpen] = useState(() => (localStorage.getItem(key) ?? String(initially)) === 'true')
  const shown = open || searching
  const [seen, setSeen] = useState(shown)
  if (shown && !seen) setSeen(true)
  const toggle = () => {
    localStorage.setItem(key, String(!open))
    setOpen(!open)
  }
  return (
    <section className="section" data-card={id} data-ask={ask} data-keywords={keywords} data-off={on === false || undefined} data-changed={Boolean(onReset || used) || undefined}>
      <header>
        <button className="section-title" aria-expanded={shown} onClick={toggle}>
          {Icon && <Icon size={15} aria-hidden />}
          <span>{title}</span>
        </button>
        {extra}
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
            {on === false ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        )}
        {/* El título ya se maneja con el teclado: la flecha es solo para el ratón. */}
        <button className="section-chevron" tabIndex={-1} aria-hidden onClick={toggle}>
          <ChevronDown size={14} />
        </button>
      </header>
      <div className="section-body" hidden={!shown}>
        {seen && children}
      </div>
    </section>
  )
}

/** Las pestañas de dentro de una tarjeta, subrayadas. La elegida se recuerda. */
export function CardTabs({
  id,
  label,
  pages,
  jump,
}: {
  id: string
  label: string
  pages: [id: string, name: string, render: () => ReactNode, used?: boolean][]
  /** Salta a esa pestaña cuando lo segundo cambia a algo nuevo (poner un LUT lleva a «LUT»). */
  jump?: [page: string, when: string | undefined]
}) {
  const key = `inspector-page-${id}`
  const [chosen, setChosen] = useState(() => localStorage.getItem(key) ?? '')
  const [last, setLast] = useState(jump?.[1])
  if (jump && jump[1] !== last) {
    setLast(jump[1])
    if (jump[1]) setChosen(jump[0])
  }
  const page = pages.find(([name]) => name === chosen) ?? pages[0]
  const pick = (next: string) => {
    localStorage.setItem(key, next)
    setChosen(next)
  }
  return (
    <>
      {pages.length > 1 && (
        <div className="card-tabs" role="tablist" aria-label={label}>
          {pages.map(([name, text, , used]) => (
            <button key={name} role="tab" aria-selected={page[0] === name} data-used={used || undefined} onClick={() => pick(name)}>
              {text}
            </button>
          ))}
        </div>
      )}
      <div className="card-page" role="tabpanel">
        {page[2]()}
      </div>
    </>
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
  // Dos clips ya colocados, uno al menos en una pista conectada, con sonido los dos: se pueden alinear por el sonido.
  const pair = ids.size >= 2 ? [...clips, ...items].filter((c) => ids.has(c.id)) : []
  const pairable = pair.length === ids.size && items.some((i) => ids.has(i.id)) && pair.every((c) => media[c.mediaId]?.info.hasAudio)

  if (ids.size < 2 && !grouped && !other && !angles.length) return null
  return (
    <div className="montage">
      {ids.size > 1 && !grouped && (
        <button className="secondary" onClick={commands.group}>
          Agrupar (Ctrl+G)
        </button>
      )}
      {grouped && (
        <button className="secondary" onClick={commands.ungroup}>
          Desagrupar
        </button>
      )}
      {pairable && (
        <button
          className="toggle"
          onClick={commands.syncClips}
          title="Mueve los de las pistas de encima hasta que lo mismo suene a la vez que en el primero (un video con su grabadora, o varias cámaras)"
        >
          Sincronizar por el sonido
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
