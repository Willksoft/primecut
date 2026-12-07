import type { ReactNode } from 'react'
import { activa, codigo, corto, efecto, letra, nombreCorto, pose, propiedad, tipo, type Capa } from '@/lib/demo'
import { X } from '@/components/glifos'
import { IconoCapa } from './IconoCapa'

const pct = (n: number) => `${Math.round(n * 100)} %`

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

/** El panel de la derecha de la aplicación: los ajustes de la capa elegida o, si no hay, de la que se está viendo. */
export function Inspector({ capa, fija, instante, soltar }: { capa?: Capa; fija: boolean; instante: number; soltar: () => void }) {
  if (!capa) {
    return (
      <aside className="inspector" aria-label="Ajustes de la capa">
        <p className="inspector__vacio">Pulsa una capa del timeline para ver sus ajustes.</p>
      </aside>
    )
  }
  const dentro = instante - capa.i
  const ahora = pose(capa, instante)
  return (
    <aside className="inspector" aria-label={`Ajustes de ${nombreCorto(capa)}`} aria-live="polite">
      <header className="inspector__cabeza">
        <IconoCapa capa={capa} className="glyph-holo" />
        <strong>{nombreCorto(capa)}</strong>
        <span>{tipo(capa)}</span>
        {fija ? (
          <button type="button" onClick={soltar} aria-label="Dejar de fijar la capa">
            <X />
          </button>
        ) : (
          <em>Sigue al cabezal</em>
        )}
      </header>

      <section>
        <h4>Contenido</h4>
        {capa.t ? <p className="inspector__texto">{capa.t}</p> : null}
        {capa.t ? <Ajuste nombre="Letra" valor={letra(capa)} /> : <Ajuste nombre="Figura" valor={tipo(capa)} />}
        <Ajuste nombre="Color" valor={<span className="inspector__color"><i style={{ background: capa.col }} />{capa.col}</span>} />
        <Ajuste nombre="Tamaño" valor={pct(capa.s)} barra={capa.s / 0.3} />
      </section>

      <section>
        <h4>Posición</h4>
        <Ajuste nombre="A los lados" valor={pct(ahora.x)} barra={ahora.x} />
        <Ajuste nombre="Arriba o abajo" valor={pct(ahora.y)} barra={ahora.y} />
        <Ajuste nombre="Escala" valor={pct(ahora.escala)} barra={ahora.escala / 1.5} />
      </section>

      <section>
        <h4>Animación</h4>
        <Ajuste nombre="Empieza" valor={codigo(capa.i)} />
        <Ajuste nombre="Dura" valor={corto(capa.d)} />
        <div className="inspector__claves" aria-label={`${capa.k.length} fotogramas clave`}>
          {capa.k.map((k, n) => (
            <i key={n} style={{ left: `${(k / capa.d) * 100}%` }} data-pasado={activa(capa, instante) && dentro >= k ? '' : undefined} />
          ))}
          {activa(capa, instante) && <span style={{ left: `${(dentro / capa.d) * 100}%` }} />}
        </div>
        {capa.c.length > 0 && (
          <ul className="inspector__chips" aria-label="Lo que se anima">
            {capa.c.map((k) => (
              <li key={k}>{propiedad(k)}</li>
            ))}
          </ul>
        )}
      </section>

      {(capa.fx?.length ?? 0) > 0 && (
        <section>
          <h4>Efectos</h4>
          <ul className="inspector__chips">
            {capa.fx?.map((k) => (
              <li key={k}>{efecto(k)}</li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  )
}
