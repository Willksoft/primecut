import { Monitor, Moon, RotateCcw, Sun, X } from 'lucide-react'
import { useState, type KeyboardEvent, type RefObject } from 'react'
import { combo, keyName, keysOf } from '../model/keys'
import { rebind, resetKey, resetKeys, shortcuts, useKeys } from '../shortcuts'
import { SCALES, setScale, setTheme, useScale, useTheme, type Theme } from '../theme'

const GROUPS = ['Reproducir', 'Cortar', 'Organizar', 'Vista y archivo'] as const
const THEMES: [Theme, string, typeof Moon][] = [
  ['dark', 'Oscuro', Moon],
  ['light', 'Claro', Sun],
  ['system', 'Sistema', Monitor],
]

/** Apariencia y atajos: cada tecla se cambia pulsándola. */
export function SettingsDialog({ dialog }: { dialog: RefObject<HTMLDialogElement | null> }) {
  const overrides = useKeys((s) => s.overrides)
  const theme = useTheme((s) => s.theme)
  const scale = useScale((s) => s.scale)
  const [capturing, setCapturing] = useState<string | null>(null)
  const [note, setNote] = useState('')

  const capture = (e: KeyboardEvent, label: string) => {
    if (capturing !== label || e.key === 'Tab') return
    // La tecla es para el atajo: ni cierra el diálogo ni pulsa el botón.
    e.preventDefault()
    e.stopPropagation()
    if (e.key === 'Escape') return setCapturing(null)
    const pressed = combo(e)
    if (!pressed) return
    const taken = rebind(label, pressed)
    setCapturing(null)
    setNote(taken.length ? `${keyName(pressed)} ya no sirve para: ${taken.join(', ')}.` : '')
  }

  const close = () => {
    setCapturing(null)
    setNote('')
    dialog.current?.close()
  }

  return (
    <dialog
      ref={dialog}
      className="help glass"
      aria-label="Apariencia y atajos"
      onClose={() => setCapturing(null)}
      onClick={(e) => e.target === dialog.current && close()}
    >
      <div className="help-title">
        <h2>Apariencia y atajos</h2>
        <button className="icon" onClick={close} aria-label="Cerrar">
          <X size={16} />
        </button>
      </div>
      <div className="appearance">
        <h3 id="theme-title">Tema</h3>
        <div className="segmented" role="group" aria-labelledby="theme-title">
          {THEMES.map(([id, name, Icon]) => (
            <button key={id} aria-pressed={theme === id} onClick={() => setTheme(id)}>
              <Icon size={13} aria-hidden />
              {name}
            </button>
          ))}
        </div>
        <h3 id="size-title">Tamaño</h3>
        <div className="segmented" role="group" aria-labelledby="size-title">
          {SCALES.map((value) => (
            <button key={value} aria-pressed={scale === value} onClick={() => setScale(value)}>
              {Math.round(value * 100)} %
            </button>
          ))}
        </div>
        <p className="keys-note" aria-live="polite">
          {capturing ? 'Pulsa la tecla nueva (Esc para dejarlo como está).' : note || 'Pulsa una tecla de la lista para cambiarla.'}
        </p>
        <button className="secondary" disabled={!Object.keys(overrides).length} onClick={() => (resetKeys(), setNote(''))}>
          Restablecer atajos
        </button>
      </div>
      <div className="columns">
        {GROUPS.map((group) => (
          <section key={group}>
            <h3>{group}</h3>
            <dl>
              {shortcuts
                // Las cámaras 2 a 6 ya las explica la primera línea.
                .filter((s) => s.group === group && !/^Cámara \d$/.test(s.label))
                .map((s) => {
                  const keys = keysOf(s, overrides)
                  return (
                    <div key={s.label}>
                      <dt>{s.label}</dt>
                      <dd>
                        {overrides[s.label] && (
                          <button className="icon" onClick={() => resetKey(s.label)} aria-label={`Restablecer: ${s.label}`} title="Restablecer">
                            <RotateCcw size={12} />
                          </button>
                        )}
                        <button
                          className="key"
                          aria-label={`Cambiar la tecla de: ${s.label}`}
                          data-capturing={capturing === s.label || undefined}
                          onClick={() => setCapturing(s.label)}
                          onKeyDown={(e) => capture(e, s.label)}
                          onBlur={() => capturing === s.label && setCapturing(null)}
                        >
                          <kbd>{capturing === s.label ? '…' : keys[0] ? keyName(keys[0]) : 'sin tecla'}</kbd>
                        </button>
                      </dd>
                    </div>
                  )
                })}
            </dl>
          </section>
        ))}
      </div>
    </dialog>
  )
}
