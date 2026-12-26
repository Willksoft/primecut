/** Los macros: grabar lo que se hace y repetirlo en otro clip. Cuelga de un botón: arriba, junto a los de archivo (en el teléfono, en la barra del timeline). */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { MacroIcon, Play, Square, Trash2 } from '../icons'
import { tr } from '../i18n/lang'
import { removeMacro, renameMacro, runMacro, showMacros, toggleMacro } from '../macros'
import { useMacros } from '../myMacros'
import { summary, type Macro } from '../model/macro'
import { READY_MACROS } from '../model/macro-ready'
import { useHint } from '../shortcuts'
import { ask } from '../store'

const does = (macro: Macro) => summary(macro.steps).map((text) => tr(text)).join(' · ')

/** Lo usa y, si salió, se quita de en medio: el resultado está en el visor, justo detrás. */
const use = (macro: Macro) => void runMacro(macro.id).then((done) => done && showMacros(false))

/** Uno de los que trae la aplicación: toda la fila lo usa. */
function ReadyRow({ macro }: { macro: Macro }) {
  return (
    <button className="macro-ready" title="Usar en lo elegido" onClick={() => use(macro)}>
      <Play size={14} aria-hidden />
      <span className="macro-text">
        <strong>{macro.name}</strong>
        <small translate="no">{does(macro)}</small>
      </span>
    </button>
  )
}

function Row({ macro, index, fresh }: { macro: Macro; index: number; fresh: boolean }) {
  const [name, setName] = useState(macro.name)
  const field = useRef<HTMLInputElement>(null)
  const hint = useHint()
  // El recién grabado queda listo para ponerle nombre.
  useEffect(() => {
    if (fresh) field.current?.select()
  }, [fresh])
  const what = does(macro)
  return (
    <div className="macro-row" role="group" aria-label={macro.name}>
      <button className="macro-play" aria-label={`Usar ${macro.name}`} title={`Usar en lo elegido${index < 9 ? hint(`Macro ${index + 1}`) : ''}`} onClick={() => use(macro)}>
        <Play size={14} />
      </button>
      <span className="macro-text">
        <input
          ref={field}
          type="text"
          value={name}
          maxLength={60}
          aria-label="Nombre del macro"
          translate="no"
          onChange={(e) => setName(e.target.value)}
          onBlur={() => (name.trim() ? renameMacro(macro.id, name) : setName(macro.name))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
        />
        <small title={what} translate="no">
          {what}
        </small>
      </span>
      <button
        className="macro-remove"
        aria-label={`Borrar ${macro.name}`}
        title="Borrar"
        onClick={() => void ask({ title: 'Borrar macro', text: `Se borra «${macro.name}». Lo que ya hiciste con él no cambia.`, action: 'Borrar', danger: true }).then((yes) => yes && removeMacro(macro.id))}
      >
        <Trash2 size={14} />
      </button>
    </div>
  )
}

const ANCHO = 340

/** Al lado del botón, hacia donde haya sitio: debajo en la barra de arriba, encima en la del timeline y a un lado en la vertical. */
function sitio(boton: DOMRect): CSSProperties {
  const { innerWidth: ancho, innerHeight: alto } = window
  const left = Math.max(8, Math.min(boton.left, ancho - ANCHO - 8))
  if (boton.top < 60) return { left, top: boton.bottom + 8 }
  if (boton.left < 60) return { left: boton.right + 10, top: Math.min(boton.top, alto * 0.35) }
  if (boton.right > ancho - 60) return { right: ancho - boton.left + 10, top: Math.min(boton.top, alto * 0.35) }
  return { left, bottom: alto - boton.top + 6 }
}

export function Macros({ className, size, tip: name }: { className: string; size: number; tip: (text: string) => object }) {
  const { list, recording, open } = useMacros()
  const box = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState<CSSProperties | null>(null)
  const known = useRef(list.length)
  const hint = useHint()
  const [fresh, setFresh] = useState<string | null>(null)

  useEffect(() => {
    if (list.length > known.current) setFresh(list.at(-1)!.id)
    known.current = list.length
  }, [list])

  useEffect(() => {
    if (!open) return setPlace(null)
    const button = box.current?.getBoundingClientRect()
    if (!button) return
    setPlace(sitio(button))
    const away = (e: PointerEvent) => {
      const at = e.target as Element
      if (!box.current?.contains(at) && !panel.current?.contains(at) && !at.closest('dialog')) showMacros(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return
      e.stopPropagation()
      showMacros(false)
    }
    window.addEventListener('pointerdown', away)
    window.addEventListener('keydown', escape, true)
    return () => {
      window.removeEventListener('pointerdown', away)
      window.removeEventListener('keydown', escape, true)
    }
  }, [open])

  // Al salir del editor no se queda abierto.
  useEffect(() => () => showMacros(false), [])

  const tip = recording ? 'Terminar de grabar el macro' : 'Macros: graba lo que haces y repítelo'
  return (
    <>
      <button
        ref={box}
        className={`${className} macros-boton`}
        {...name(`${tip}${hint('Grabar o terminar un macro')}`)}
        aria-label={recording ? tip : 'Macros'}
        aria-expanded={open}
        aria-pressed={recording}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => (recording ? toggleMacro() : showMacros())}
      >
        {recording ? <Square size={size} /> : <MacroIcon size={size} />}
      </button>
      {place &&
        createPortal(
          <div className="macros-panel" role="dialog" aria-label="Macros" ref={panel} style={place}>
            <header>
              <strong>Macros</strong>
              <button className="primary macro-record" onClick={toggleMacro}>
                <i aria-hidden />
                Grabar
              </button>
            </header>
            <p className="note">Elige uno o varios clips y pulsa un macro.</p>
            <div className="macros-list">
              <h4>Tuyos</h4>
              {list.map((macro, i) => (
                <Row key={macro.id} macro={macro} index={i} fresh={macro.id === fresh} />
              ))}
              {!list.length && <p className="note">Pulsa Grabar, haz tus cambios en un clip y termina. Luego los repites en otro con un toque.</p>}
              <h4>Listos para usar</h4>
              {READY_MACROS.map((macro) => (
                <ReadyRow key={macro.id} macro={macro} />
              ))}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
