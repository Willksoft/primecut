/** Los controles de una pieza propia: lo que la persona cambia sin ver el código. */
import { useMemo, useRef, type ReactNode } from 'react'
import { commands } from '../commands'
import { contextoDeCapa, declaracionesDePieza, EJEMPLO_PIEZA, normalizarValor, reescribirLiteral } from '../model/ownpiece'
import type { AjusteDeclarado, ValorAjuste } from '../model/ownpiece-types'
import type { Graphic } from '../model/graphics'
import type { Title } from '../model/title'
import { beginChange, notify, useStore } from '../store'
import { ResetButton } from './ResetButton'

type SliderRow = (id: string, label: string, shown: string, min: number, max: number, step: number, value: number, apply: (value: number) => void) => ReactNode

const decimales = (paso: number): number => Math.min(3, Math.max(0, Math.ceil(-Math.log10(paso || 1))))

/** El aspecto de un número en su control. */
function comoNumero(valor: number, paso: number): string {
  return valor.toFixed(decimales(paso))
}

export function OwnAjustes({ title, ids, slider }: { title: Title; ids: Set<number>; slider: SliderRow }) {
  const graphic = title.graphic!
  const codigo = graphic.code?.trim() ? graphic.code : EJEMPLO_PIEZA
  // Con lo que la capa ya tiene: si no, un control de color enseñaría un color que no es el que se ve.
  const ajustes = useMemo(() => declaracionesDePieza(codigo, title.graphic?.ajustes, contextoDeCapa(title)), [codigo, title])
  const finish = useRef<(() => void) | null>(null)

  const actual = (): Graphic | undefined => {
    const state = useStore.getState()
    const found = [...state.items, ...state.clips].find((c) => ids.has(c.id) && c.title?.graphic)
    return found?.title?.graphic
  }
  const start = () => {
    finish.current ??= beginChange()
  }
  const end = () => {
    finish.current?.()
    finish.current = null
  }

  const escribir = (change: Partial<Graphic>) => {
    const now = actual()
    if (!now) return
    commands.setTitle(ids, { graphic: { ...now, ...change } })
  }

  /** Los ajustes declarados se guardan; los automáticos reescriben su literal en el guion. */
  const fijar = (ajuste: AjusteDeclarado, valor: ValorAjuste) => {
    const now = actual()
    if (!now) return
    if (ajuste.automatico && ajuste.variable) {
      const escrito = reescribirLiteral(now.code?.trim() ? now.code : codigo, ajuste.variable, valor)
      if ('error' in escrito) {
        notify(escrito.error, { kind: 'error' })
        return
      }
      commands.setTitle(ids, { graphic: { ...now, code: escrito.codigo } })
      return
    }
    escribir({ ajustes: { ...(now.ajustes ?? {}), [ajuste.nombre]: normalizarValor(ajuste, valor) } })
  }

  /** Un cambio suelto (lista o interruptor): un paso de deshacer. */
  const deGolpe = (ajuste: AjusteDeclarado, valor: ValorAjuste) => {
    const done = beginChange()
    fijar(ajuste, valor)
    done()
  }

  const restablecer = () => {
    const now = actual()
    if (!now) return
    const done = beginChange()
    const { ajustes: _, ...rest } = now
    commands.setTitle(ids, { graphic: rest })
    done()
  }

  const declarados = ajustes.filter((a) => !a.automatico)
  const cambiado = declarados.some((a) => JSON.stringify(a.valor) !== JSON.stringify(a.porDefecto))

  if (!ajustes.length) return null

  return (
    <div className="section-body">
      <div className="row switch">
        <h3 className="panel-title">Ajustes de la pieza</h3>
        {cambiado && (
          <ResetButton label="Restablecer los ajustes de la pieza" onClick={restablecer} />
        )}
      </div>
      {ajustes.map((ajuste, i) => {
        const id = `pieza-ajuste-${i}`
        if (ajuste.tipo === 'numero') {
          const paso = ajuste.paso && ajuste.paso > 0 ? ajuste.paso : 1
          const min = ajuste.minimo ?? 0
          const max = ajuste.maximo ?? 1
          const valor = typeof ajuste.valor === 'number' ? ajuste.valor : 0
          return slider(id, ajuste.nombre, comoNumero(valor, paso), min, max, paso, valor, (v) => fijar(ajuste, v))
        }
        if (ajuste.tipo === 'punto') {
          const punto = typeof ajuste.valor === 'object' && !Array.isArray(ajuste.valor) ? ajuste.valor : { x: 0.5, y: 0.5 }
          const poner = (eje: 'x' | 'y', v: number) => fijar(ajuste, { ...punto, [eje]: v / 100 })
          return (
            <div key={id}>
              {slider(`${id}-x`, `${ajuste.nombre}: de lado`, `${Math.round(punto.x * 100)} %`, 0, 100, 1, Math.round(punto.x * 100), (v) => poner('x', v))}
              {slider(`${id}-y`, `${ajuste.nombre}: arriba y abajo`, `${Math.round(punto.y * 100)} %`, 0, 100, 1, Math.round(punto.y * 100), (v) => poner('y', v))}
              <p className="note">También puedes arrastrar el punto sobre el visor.</p>
            </div>
          )
        }
        if (ajuste.tipo === 'color') {
          return (
            <label className="row switch" key={id}>
              <span>{ajuste.nombre}</span>
              <input
                type="color"
                value={typeof ajuste.valor === 'string' ? ajuste.valor : '#ffffff'}
                onFocus={start}
                onChange={(e) => fijar(ajuste, e.target.value)}
                onBlur={end}
              />
            </label>
          )
        }
        if (ajuste.tipo === 'texto') {
          const valor = typeof ajuste.valor === 'string' ? ajuste.valor : ''
          const lineas = valor.split('\n').length
          return (
            <label className="field" key={id}>
              <span>{ajuste.nombre}</span>
              <textarea
                rows={ajuste.multilinea || lineas > 1 ? Math.min(8, Math.max(3, lineas)) : 1}
                value={valor}
                onChange={(e) => fijar(ajuste, e.target.value)}
                onFocus={start}
                onBlur={end}
              />
            </label>
          )
        }
        if (ajuste.tipo === 'opcion') {
          return (
            <label className="row switch" key={id}>
              <span>{ajuste.nombre}</span>
              <select
                value={typeof ajuste.valor === 'string' ? ajuste.valor : ''}
                onChange={(e) => deGolpe(ajuste, e.target.value)}
              >
                {(ajuste.opciones ?? []).map((opcion) => (
                  <option key={opcion} value={opcion}>
                    {opcion}
                  </option>
                ))}
              </select>
            </label>
          )
        }
        return (
          <label className="row switch" key={id}>
            <span>{ajuste.nombre}</span>
            <input
              type="checkbox"
              role="switch"
              checked={ajuste.valor === true}
              onChange={(e) => deGolpe(ajuste, e.target.checked)}
            />
          </label>
        )
      })}
      {ajustes.some((a) => a.automatico) && <p className="hint">Estos controles vienen de los valores del guion: al cambiarlos se ajusta el código.</p>}
    </div>
  )
}
