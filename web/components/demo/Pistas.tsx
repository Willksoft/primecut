import { memo, type RefObject } from 'react'
import type { Idioma } from '@/lib/i18n'
import { portada } from '@/lib/textos/portada'
import { esFondo, miniaturas, segundos, type Pieza, type Plantilla } from '@/lib/demo'

/** Píxeles por segundo del timeline. */
export const PX_S = 34
/** Número de pista y su nombre en el diccionario: arriba las escenas, abajo los fondos. */
const PISTAS = [
  [2, 'escenas'],
  [1, 'fondos'],
] as const

type Props = {
  lang: Idioma
  plantilla: Plantilla
  elegida: number | null
  elegir: (p: Pieza) => void
  botones: RefObject<Map<number, HTMLButtonElement>>
}

/**
 * Las dos pistas de la plantilla, como en la aplicación: arriba las escenas (cada una, una pieza animada con su
 * miniatura) y abajo los fondos, con sus colores. No cambia con el cabezal: lo que se ve en cada instante se marca desde
 * fuera, sin volver a pintar.
 */
export const Pistas = memo(function Pistas({ lang, plantilla, elegida, elegir, botones }: Props) {
  const x = portada[lang].demo
  const tira = miniaturas(plantilla)
  const total = plantilla.piezas.filter((p) => !esFondo(p)).length
  return PISTAS.map(([pista, clave]) => (
    <div className="editor__fila" key={pista} data-pista={pista}>
      <span className="editor__pista">
        {x.pista} {pista}
        <small>{x[clave]}</small>
      </span>
      <div className="editor__carril">
        {plantilla.piezas
          .filter((p) => p.p === pista)
          .map((p) => {
            const fondo = esFondo(p)
            return (
              <button
                key={p.id}
                type="button"
                className={fondo ? 'pieza pieza--fondo' : 'pieza'}
                style={{
                  left: p.i * PX_S,
                  width: Math.max(4, p.d * PX_S - 2),
                  ['--fondo' as string]: fondo ? `linear-gradient(110deg, ${p.col.join(', ')})` : undefined,
                }}
                aria-pressed={elegida === p.id}
                aria-label={`${p.n}, ${segundos(p.d, lang)}`}
                onClick={() => elegir(p)}
                ref={(b) => {
                  if (b) botones.current.set(p.id, b)
                  else botones.current.delete(p.id)
                }}
              >
                {!fondo && (
                  <span
                    className="pieza__mini"
                    style={{ backgroundImage: `url(${tira})`, ['--m' as string]: p.m, ['--total' as string]: total }}
                    aria-hidden="true"
                  />
                )}
                <span className="pieza__nombre">{p.n}</span>
              </button>
            )
          })}
      </div>
    </div>
  ))
})
