/**
 * Las partes que se cargan aparte (diálogos y módulos) van dentro de esto: si alguna no llega o falla al
 * dibujarse, se dice y se puede seguir. Sin ello React quita toda la ventana y queda la pantalla en negro.
 */
import { Component, type ReactNode } from 'react'
import { comeBack } from '../crash'

interface Props {
  children: ReactNode
  /** Cómo cerrar lo que falló (un diálogo), para volver al editor. */
  onClose?: () => void
  /** La ventana entera: no queda nada más que usar, así que se ofrece volver al proyecto. */
  whole?: boolean
  /** Recibe el fallo, para apuntarlo. */
  onError?: (error: Error) => void
  /** Al cambiar (otro módulo, otro diálogo) se olvida el fallo y se vuelve a intentar. */
  resetKey: string
}

interface State {
  failed: string | null
  key: string
}

export class LoadGuard extends Component<Props, State> {
  state: State = { failed: null, key: this.props.resetKey }

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return { failed: error instanceof Error ? error.message : String(error) }
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey === state.key ? null : { failed: null, key: props.resetKey }
  }

  componentDidCatch(error: Error): void {
    this.props.onError?.(error)
  }

  render(): ReactNode {
    if (this.state.failed === null) return this.props.children
    if (this.props.whole)
      return (
        <div className="load-failed load-failed-over" role="alert">
          <p>
            <strong>La ventana ha fallado.</strong> Tu proyecto se guarda solo mientras editas.
          </p>
          <p className="note">{this.state.failed}</p>
          <div className="choices">
            <button type="button" className="primary" onClick={comeBack}>
              Volver al proyecto
            </button>
          </div>
        </div>
      )
    const close = this.props.onClose
    return (
      <div className={close ? 'load-failed load-failed-over' : 'load-failed'} role="alert">
        <p>
          <strong>No se pudo abrir esta parte.</strong> El resto del editor sigue funcionando.
        </p>
        <p className="note">{this.state.failed}</p>
        <div className="choices">
          {close && (
            <button
              type="button"
              className="secondary"
              onClick={() => {
                this.setState({ failed: null })
                close()
              }}
            >
              Cerrar
            </button>
          )}
          <button type="button" className="primary" onClick={() => location.reload()} title="Guarda antes el proyecto si has cambiado algo">
            Recargar
          </button>
        </div>
      </div>
    )
  }
}
