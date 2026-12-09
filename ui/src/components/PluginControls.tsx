/**
 * Las piezas de la ficha de un plugin que comparten el módulo «Plugins» y el creador: la vista previa en marcha, cada
 * ajuste con el control de su tipo y las fotos del proyecto para los plugins que ponen piezas con fotos.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { loaded } from '../media/sample'
import { fontsReady } from '../media/titles'
import { paintPlugin } from '../media/pluginpreview'
import type { PluginControl, PluginDef, PluginValue, PluginValues } from '../model/plugins'
import { useStore } from '../store'
import { Slider } from './Slider'
import { Tile } from './Tile'
import { locale } from '../i18n/lang'
/** Las fotos de la biblioteca del proyecto, para los plugins que ponen piezas con fotos. */
export function usePhotos(): string[] {
  const joined = useStore((s) => s.order.filter((id) => s.media[id].info.image && !s.media[id].info.name.startsWith('Base ')).slice(0, 12).join('|'))
  return useMemo(() => (joined ? joined.split('|') : []), [joined])
}

/** La vista grande: en marcha mientras se ve, a 30 cuadros por segundo. */
export function Preview({ plugin, values, photos }: { plugin: PluginDef; values: PluginValues; photos: string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef({ plugin, values, photos })
  latest.current = { plugin, values, photos }
  const [ready, setReady] = useState(false)
  useEffect(() => {
    void Promise.all([loaded, fontsReady]).then(() => setReady(true))
  }, [])
  // Cada cambio de ajuste vuelve a empezar la vista previa: así se ve enseguida lo que hace.
  const restart = useRef(performance.now())
  useEffect(() => {
    restart.current = performance.now()
  }, [values])
  useEffect(() => {
    if (!ready) return
    const element = canvas.current!
    const g = element.getContext('2d')!
    let timer = 0
    const draw = () => {
      const { plugin: p, values: v, photos: f } = latest.current
      try {
        paintPlugin(g, element.width, element.height, (performance.now() - restart.current) / 1000, p, v, f)
      } catch (error) {
        // Un plugin mal hecho no rompe el panel: se ve en negro y se dice en la consola.
        console.warn('Vista previa del plugin', error)
      }
      timer = window.setTimeout(draw, 33)
    }
    draw()
    return () => window.clearTimeout(timer)
  }, [ready])
  return <canvas ref={canvas} className="plugin-preview" width={480} height={300} aria-label={`Vista previa de ${plugin.nombre}`} />
}

const shown = (c: PluginControl, value: PluginValue): string => {
  if (typeof value !== 'number') return String(value)
  if (c.unidad === '%') return `${Math.round(value * 100)} %`
  if (c.unidad === 's') return `${value.toFixed(value < 10 ? 2 : 1).replace('.', ',')} s`
  return `${value.toLocaleString(locale)}${c.unidad ? ` ${c.unidad}` : ''}`
}

/** Un ajuste del plugin, con el control de su tipo. */
export function Control({ plugin, control, values, set, photos }: { plugin: PluginDef; control: PluginControl; values: PluginValues; set: (id: string, value: PluginValue) => void; photos: string[] }) {
  const value = values[control.id]
  const label = <span className="plugin-label">{control.nombre}</span>
  if (control.tipo === 'fichas') {
    return (
      <div className="plugin-control plugin-control-wide">
        {label}
        <div className="fx-grid plugin-tiles">
          {control.opciones!.map((o) => (
            <Tile key={o.valor} name={o.nombre} loop pressed={value === o.valor} onClick={() => set(control.id, o.valor)} paint={(g, seconds) => paintPlugin(g, g.canvas.width, g.canvas.height, seconds, plugin, { ...values, [control.id]: o.valor }, photos)} />
          ))}
        </div>
      </div>
    )
  }
  if (control.tipo === 'direccion' || control.tipo === 'opciones') {
    return (
      <div className="plugin-control">
        {label}
        <div className={`segmented plugin-choices${control.tipo === 'direccion' ? ' plugin-arrows' : ''}`} role="radiogroup" aria-label={control.nombre}>
          {control.opciones!.map((o) => (
            <button key={o.valor} role="radio" aria-checked={value === o.valor} aria-pressed={value === o.valor} title={o.nombre} onClick={() => set(control.id, o.valor)}>
              {o.icono ?? o.nombre}
            </button>
          ))}
        </div>
      </div>
    )
  }
  if (control.tipo === 'deslizador') {
    return (
      <label className="plugin-control plugin-slider">
        <span className="plugin-label">
          {control.nombre}
          <output>{shown(control, value)}</output>
        </span>
        <Slider min={control.min ?? 0} max={control.max ?? 1} step={control.paso ?? 0.01} value={Number(value)} onChange={(e) => set(control.id, Number(e.target.value))} />
      </label>
    )
  }
  if (control.tipo === 'color') {
    return (
      <label className="plugin-control">
        {label}
        <span className="plugin-color">
          <input type="color" value={String(value)} onChange={(e) => set(control.id, e.target.value)} />
          <code>{String(value).toUpperCase()}</code>
        </span>
      </label>
    )
  }
  if (control.tipo === 'interruptor') {
    return (
      <div className="plugin-control">
        {label}
        <div className="segmented plugin-choices" role="radiogroup" aria-label={control.nombre}>
          {[false, true].map((on) => (
            <button key={String(on)} role="radio" aria-checked={value === on} aria-pressed={value === on} onClick={() => set(control.id, on)}>
              {on ? 'Sí' : 'No'}
            </button>
          ))}
        </div>
      </div>
    )
  }
  return (
    <label className="plugin-control">
      {label}
      <input
        className="plugin-input"
        type={control.tipo === 'numero' ? 'number' : 'text'}
        value={String(value)}
        {...(control.tipo === 'numero' ? { min: control.min, max: control.max, step: control.paso ?? 1 } : { maxLength: 200, placeholder: 'Escribe aquí' })}
        onChange={(e) => set(control.id, control.tipo === 'numero' ? Number(e.target.value) || 0 : e.target.value)}
      />
    </label>
  )
}
