import type { ReactNode } from 'react'
import { Blend, Sparkles, X } from '@/components/glifos'
import { activa, codigo, entrada, esFondo, segundos, textos, type Pieza } from '@/lib/demo'

/** Una fila del panel: nombre a la izquierda, valor a la derecha y, si se da, una barra con su proporción. */
function Ajuste({ nombre, valor, barra }: { nombre: string; valor: ReactNode; barra?: number }) {
  return (
    <div className="ajuste">
      <span>{nombre}</span>
      <b>{valor}</b>
      {barra !== undefined && (
        <span className="ajuste__barra" aria-hidden="true">
          <i style={{ width: `${Math.max(0, Math.min(1, barra)) * 100}%` }} />
        </span>
      )}
    </div>
  )
}

/** El panel de la derecha de la aplicación: los ajustes de la pieza elegida o, si no hay, de la que se está viendo. */
export function Inspector({ pieza, fija, instante, soltar }: { pieza?: Pieza; fija: boolean; instante: number; soltar: () => void }) {
  if (!pieza) {
    return (
      <aside className="inspector" aria-label="Ajustes de la pieza">
        <p className="inspector__vacio">Pulsa una pieza del timeline para ver sus ajustes.</p>
      </aside>
    )
  }
  const fondo = esFondo(pieza)
  const lineas = textos(pieza)
  const viva = activa(pieza, instante)
  const avance = (instante - pieza.i) / pieza.d
  const Icono = fondo ? Blend : Sparkles
  return (
    <aside className="inspector" aria-label={`Ajustes de ${pieza.n}`}>
      <header className="inspector__cabeza">
        <Icono className="glyph-holo" />
        <span className="inspector__titulo">
          <strong>{pieza.n}</strong>
          <span>{fondo ? 'Fondo' : `Pieza animada · ${pieza.g}`}</span>
        </span>
        {fija ? (
          <button type="button" onClick={soltar} aria-label="Dejar de fijar la pieza">
            <X />
          </button>
        ) : (
          <em>Sigue al cabezal</em>
        )}
      </header>

      <section>
        <h4>Texto</h4>
        {lineas.length ? (
          lineas.map((l, n) => (
            <p className="inspector__texto" key={n}>
              {l}
            </p>
          ))
        ) : (
          <p className="inspector__vacio">{fondo ? 'Un fondo no lleva texto.' : 'Sin texto: la pieza se anima sola.'}</p>
        )}
      </section>

      <section>
        <h4>Colores</h4>
        <ul className="inspector__colores">
          {pieza.col.map((c, n) => (
            <li key={n}>
              <i style={{ background: c }} />
              {c}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h4>Animación</h4>
        <Ajuste nombre="Empieza" valor={codigo(pieza.i)} />
        <Ajuste nombre="Dura" valor={segundos(pieza.d)} />
        <Ajuste nombre="Velocidad" valor={`× ${pieza.v.toLocaleString('es')}`} barra={pieza.v / 2} />
        <Ajuste nombre="Entrada" valor={entrada(pieza)} />
        <div className="inspector__avance" aria-hidden="true">
          {viva && <span style={{ left: `${avance * 100}%` }} />}
        </div>
      </section>
    </aside>
  )
}
