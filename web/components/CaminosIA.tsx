import Link from 'next/link'
import type { Idioma } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { conectar } from '@/lib/textos/conectar'
import { portada } from '@/lib/textos/portada'

/** Las seis formas de manejar Prime Cut Pro con una IA (GUIA-PARA-IA.md), cada una con lo que hay que escribir o pulsar. */
export function CaminosIA({ lang }: { lang: Idioma }) {
  const x = portada[lang].portada.caminos
  return (
    <div className="caminos">
      <div className="caminos__cabeza">
        <h3>{x.titulo}</h3>
        <p>{x.texto}</p>
        <Link className="boton boton--blanco boton--chico" href={ruta(lang, '/conectar')}>
          {conectar[lang].enlace}
        </Link>
      </div>
      <ul className="caminos__lista">
        {x.lista.map((c) => (
          <li key={c.nombre} className="tarjeta caminos__tarjeta">
            <h4>
              {c.nombre}
              {c.recomendado && <span className="caminos__sello">{x.recomendado}</span>}
            </h4>
            <p>{c.texto}</p>
            <code className="caminos__uso">{c.uso}</code>
          </li>
        ))}
      </ul>
      <p className="caminos__nota">{x.nota}</p>
    </div>
  )
}
