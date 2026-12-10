/** Tema del proyecto y componentes de interfaz: se cambian una vez y todo lo montado con ellos cambia. */
import { useState } from 'react'
import { COMPONENTES, TEMAS, type InterfazTema } from '../model/interfaz'
import { FONTS } from '../model/title'
import { ponerComponente, ponerTema } from '../interfazUi'
import { useStore } from '../store'
import { Slider } from './Slider'

const COLORS: [keyof InterfazTema, string][] = [
  ['principal', 'Principal'],
  ['fondo', 'Fondo'],
  ['superficie', 'Superficie'],
  ['texto', 'Texto'],
  ['suave', 'Texto suave'],
  ['borde', 'Borde'],
]

/** Los componentes, uno a uno, para montarlos en el cursor. */
export function ComponentGrid({ onPicked }: { onPicked?: () => void }) {
  return (
    <div className="fx-grid">
      {COMPONENTES.map((component) => (
        <button type="button" key={component.id}
          className="secondary"
          title={component.nota}
          onClick={() => {
            ponerComponente(component.id)
            onPicked?.()
          }}
        >
          {component.nombre}
        </button>
      ))}
    </div>
  )
}

export function ThemePanel({ onPicked }: { onPicked?: () => void }) {
  const tema = useStore((s) => s.tema)
  const [showComponents, setShowComponents] = useState(false)

  const change = (patch: Partial<InterfazTema>) => ponerTema({ ...tema, ...patch })

  return (
    <div className="theme-panel">
      <p className="note">El tema cambia a la vez todos los componentes del proyecto. Lo que hayas pintado a mano se queda como está.</p>
      <div className="segmented" role="tablist" aria-label="Temas listos">
        {TEMAS.map((preset) => (
          <button type="button" key={preset.id} role="tab" aria-selected={tema.id === preset.id} aria-pressed={tema.id === preset.id} onClick={() => ponerTema(preset)} title={preset.claro ? 'Tema claro' : 'Tema oscuro'}>
            {preset.nombre}
          </button>
        ))}
      </div>
      <div className="fields">
        {COLORS.map(([key, label]) => (
          <label key={key} htmlFor={`theme-${key}`}>
            <span>{label}</span>
            <input id={`theme-${key}`} type="color" value={/^#[0-9a-f]{6}$/i.test(String(tema[key])) ? String(tema[key]) : '#ffffff'} onChange={(e) => change({ [key]: e.target.value } as Partial<InterfazTema>)} />
          </label>
        ))}
        <label htmlFor="theme-radio">Esquinas</label>
        <Slider id="theme-radio" min={0} max={1} step={0.01} value={tema.radio} onChange={(e) => change({ radio: Number(e.target.value) })} />
        <label htmlFor="theme-font">Letra</label>
        <select id="theme-font" value={tema.letra} onChange={(e) => change({ letra: e.target.value })}>
          {FONTS.map((font) => (
            <option key={font.id} value={font.id}>
              {font.name}
            </option>
          ))}
        </select>
        <label htmlFor="theme-dark">Claro u oscuro</label>
        <select id="theme-dark" value={tema.claro ? 'claro' : 'oscuro'} onChange={(e) => change({ claro: e.target.value === 'claro' })}>
          <option value="claro">Claro</option>
          <option value="oscuro">Oscuro</option>
        </select>
      </div>
      <button type="button" className="secondary" onClick={() => setShowComponents((open) => !open)}>
        {showComponents ? 'Ocultar componentes' : 'Añadir un componente'}
      </button>
      {showComponents && <ComponentGrid onPicked={onPicked} />}
    </div>
  )
}
