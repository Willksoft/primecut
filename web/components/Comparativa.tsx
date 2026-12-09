import { Check, Minus, X } from '@/components/glifos'
import type { Idioma } from '@/lib/i18n'
import { comparativa, type Casilla } from '@/lib/textos/comparativa'

const ICONO = { s: Check, p: Minus, n: X } as const

/** Tabla de la portada: Prime Cut Pro (la primera columna, resaltada) frente a los programas conocidos. */
export function Comparativa({ lang }: { lang: Idioma }) {
  const x = comparativa[lang]
  const nombreDe = (c: Casilla) => (c === 's' ? x.si : c === 'p' ? x.parcial : x.no)

  return (
    <div className="comparativa">
      <div className="comparativa__tabla" tabIndex={0} role="region" aria-label={x.etiquetaTabla}>
        <table>
          <thead>
            <tr>
              <td />
              {x.programas.map((p, i) => (
                <th key={p} scope="col" className={i === 0 ? 'comparativa__nuestro' : undefined}>
                  {p}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {x.filas.map((fila, f) => (
              <tr key={fila.nombre}>
                <th scope="row">{fila.nombre}</th>
                {x.programas.map((p, i) => {
                  const clase = i === 0 ? 'comparativa__nuestro' : undefined
                  if (fila.textos) {
                    return (
                      <td key={p} className={clase}>
                        <span className={i === 0 && f < 2 ? 'comparativa__cifra' : undefined}>{fila.textos[i]}</span>
                      </td>
                    )
                  }
                  const c = fila.casillas?.[i] ?? 'n'
                  const Icono = ICONO[c]
                  const nota = fila.notas?.[i]
                  return (
                    <td key={p} className={clase}>
                      <span className={`comparativa__marca comparativa__marca--${c}`}>
                        <Icono aria-hidden="true" />
                        <span className="solo-lectores">{nombreDe(c)}</span>
                      </span>
                      {nota && <small>{nota}</small>}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="comparativa__honesto">{x.honesto}</p>
      <p className="planes__nota">{x.nota}</p>
    </div>
  )
}
