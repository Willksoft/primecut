import type { Idioma } from '@/lib/i18n'
import { secciones } from '@/lib/textos/secciones'
import { BotonDescarga } from './BotonDescarga'
import { BotonTienda } from './BotonTienda'
import { Logo } from './Logo'
import './secciones.css'

/** Cierre de la portada: la marca, una frase y las dos maneras de empezar. */
export function BandaFinal({ lang }: { lang: Idioma }) {
  const x = secciones[lang].final
  return (
    <section className="banda-final" aria-labelledby="final-titulo">
      <div className="banda-final__brillo" aria-hidden="true" />
      <div className="envoltura banda-final__contenido">
        <span className="banda-final__marca" aria-hidden="true">
          <Logo />
        </span>
        <h2 id="final-titulo">{x.titulo}</h2>
        <p>{x.texto}</p>
        <div className="banda-final__acciones">
          <BotonDescarga lang={lang} />
          <BotonTienda lang={lang} />
          <a className="boton boton--borde" href="/demo">
            {x.probar}
          </a>
        </div>
      </div>
    </section>
  )
}
