/** La lista entera de funciones, por temas: el nombre de cada una y qué hace, en una frase. */
import { todasDe } from '@/lib/datos'
import type { Idioma } from '@/lib/i18n'
import { publicada } from '@/lib/novedades'
import { paginas } from '@/lib/textos/paginas'
import './todas.css'

export function TodasLasFunciones({ lang }: { lang: Idioma }) {
  const { grupos } = todasDe(lang)
  const x = paginas[lang].funciones
  const ultima = publicada()
  return (
    <div className="todas">
      {grupos.map((g) => (
        <section key={g.id} className="todas__grupo" aria-labelledby={`todas-${g.id}`}>
          <div className="todas__cabeza">
            <h3 id={`todas-${g.id}`}>{g.titulo}</h3>
            <p>{g.texto}</p>
          </div>
          <dl className="todas__lista">
            {g.funciones.map((f) => (
              <div key={f.nombre}>
                <dt>
                  {f.nombre}
                  {f.desde && f.desde.localeCompare(ultima, 'en', { numeric: true }) > 0 && <small>{x.pronto(f.desde.replace(/\.0$/, ''))}</small>}
                </dt>
                <dd>{f.texto}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  )
}
