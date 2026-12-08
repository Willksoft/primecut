import Link from 'next/link'
import type { Idioma } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { comun } from '@/lib/textos/comun'

export function NoEncontrada({ lang }: { lang: Idioma }) {
  const t = comun[lang]
  return (
    <section className="cabeza-pagina" style={{ textAlign: 'center' }}>
      <div className="luz luz--abajo" aria-hidden="true" />
      <div className="envoltura" style={{ position: 'relative', zIndex: 1 }}>
        <h1 style={{ marginInline: 'auto' }}>{t.noExisteTitulo}</h1>
        <p className="entrada entrada--centro">{t.noExisteTexto}</p>
        <div className="portada__acciones">
          <Link className="boton boton--blanco" href={ruta(lang, '/')}>
            {t.irAlInicio}
          </Link>
          <Link className="boton boton--borde" href={ruta(lang, '/funciones')}>
            {t.verFunciones}
          </Link>
        </div>
      </div>
    </section>
  )
}
