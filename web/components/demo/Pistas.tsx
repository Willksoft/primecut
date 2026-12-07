import { memo, type RefObject } from 'react'
import { capas, corto, DURACION, PISTAS, type Capa } from '@/lib/demo'
import { IconoCapa } from './IconoCapa'

const pistas = Array.from({ length: PISTAS }, (_, n) => PISTAS - n)
const porPista = new Map<number, Capa[]>()
for (const c of capas) porPista.set(c.p, [...(porPista.get(c.p) ?? []), c])

/**
 * Las pistas con sus capas y sus fotogramas clave. No dependen del tiempo: el editor marca las capas vivas sobre
 * los botones directamente, así que esto solo se vuelve a pintar al elegir otra capa.
 */
export const Pistas = memo(function Pistas({
  elegida,
  elegir,
  botones,
}: {
  elegida: number | null
  elegir: (c: Capa) => void
  botones: RefObject<Map<number, HTMLButtonElement>>
}) {
  return pistas.map((p) => (
    <div className="editor__fila" key={p}>
      <span className="editor__pista">Pista {p}</span>
      <div className="editor__carril">
        {(porPista.get(p) ?? []).map((c) => {
          return (
            <button
              key={c.id}
              ref={(el) => {
                if (el) botones.current.set(c.id, el)
                else botones.current.delete(c.id)
              }}
              type="button"
              className={c.t ? 'capa capa--texto' : 'capa'}
              style={{ left: `${(c.i / DURACION) * 100}%`, width: `${(c.d / DURACION) * 100}%`, ['--color' as string]: c.col || '#9b7bff' }}
              aria-pressed={elegida === c.id}
              onClick={() => elegir(c)}
              title={`${c.n} · ${corto(c.d)}`}
            >
              <IconoCapa capa={c} aria-hidden="true" />
              <span>
                {c.n} · {corto(c.d)}
              </span>
              {c.k.map((k, n) => (
                <i key={n} style={{ left: `${(k / c.d) * 100}%` }} aria-hidden="true" />
              ))}
            </button>
          )
        })}
      </div>
    </div>
  ))
})
