import type { ReactNode } from 'react'
import { Blend, Sparkles, X } from '@/components/glifos'
import { locales, type Idioma } from '@/lib/i18n'
import { portada } from '@/lib/textos/portada'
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
export function Inspector({
  lang,
  pieza,
  fija,
  instante,
  soltar,
}: {
  lang: Idioma
  pieza?: Pieza
  fija: boolean
  instante: number
  soltar: () => void
}) {
  const x = portada[lang].demo
  if (!pieza) {
    return (
      <aside className="inspector" aria-label={x.ajustesPieza}>
        <p className="inspector__vacio">{x.pulsaPieza}</p>
      </aside>
    )
  }
  const fondo = esFondo(pieza)
  const lineas = textos(pieza)
  const viva = activa(pieza, instante)
  const avance = (instante - pieza.i) / pieza.d
  const Icono = fondo ? Blend : Sparkles
  return (
    <aside className="inspector" aria-label={x.ajustesDe(pieza.n)}>
      <header className="inspector__cabeza">
        <Icono className="glyph-holo" />
        <span className="inspector__titulo">
          <strong>{pieza.n}</strong>
          <span>{fondo ? x.fondo : x.piezaAnimada(pieza.g)}</span>
        </span>
        {fija ? (
          <button type="button" onClick={soltar} aria-label={x.soltar}>
            <X />
          </button>
        ) : (
          <em>{x.sigue}</em>
        )}
      </header>

      <section>
        <h4>{x.texto}</h4>
        {lineas.length ? (
          lineas.map((l, n) => (
            <p className="inspector__texto" key={n}>
              {l}
            </p>
          ))
        ) : (
          <p className="inspector__vacio">{fondo ? x.sinTextoFondo : x.sinTexto}</p>
        )}
      </section>

      <section>
        <h4>{x.colores}</h4>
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
        <h4>{x.animacion}</h4>
        <Ajuste nombre={x.empieza} valor={codigo(pieza.i)} />
        <Ajuste nombre={x.dura} valor={segundos(pieza.d, lang)} />
        <Ajuste nombre={x.velocidad} valor={`× ${pieza.v.toLocaleString(locales[lang].html)}`} barra={pieza.v / 2} />
        <Ajuste nombre={x.entrada} valor={entrada(pieza, lang)} />
        <div className="inspector__avance" aria-hidden="true">
          {viva && <span style={{ left: `${avance * 100}%` }} />}
        </div>
      </section>
    </aside>
  )
}
