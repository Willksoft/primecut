import Link from 'next/link'
import type { Idioma } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { APROBADA, firma, PERSONA } from '@/lib/textos/firma'
import './firma.css'

/** La política de firma de código: quién firma los instaladores y con qué certificado (la pide SignPath Foundation). */
export function PoliticaFirma({ lang, id = 'firma' }: { lang: Idioma; id?: string }) {
  const x = firma[lang]
  return (
    <section id={id} className="firma" aria-labelledby={`${id}-titulo`}>
      <h3 id={`${id}-titulo`}>
        {x.titulo}
        {lang === 'es' && <span lang="en"> ({x.enIngles})</span>}
      </h3>
      <p>{APROBADA ? x.estadoActivo : x.estadoPendiente}</p>
      <p className="firma__frase" lang="en">
        Free code signing provided by <a href="https://signpath.io">SignPath.io</a>, certificate by{' '}
        <a href="https://signpath.org">SignPath Foundation</a>
      </p>
      <dl className="firma__datos">
        <div>
          <dt>{x.autores}</dt>
          <dd>
            <a href={PERSONA.enlace} rel="noopener">
              {PERSONA.nombre}
            </a>
          </dd>
        </div>
        <div>
          <dt>{x.privacidad}</dt>
          <dd>
            <Link href={ruta(lang, '/privacidad')}>{x.privacidadTexto}</Link>
          </dd>
        </div>
      </dl>
    </section>
  )
}
