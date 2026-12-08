import Link from 'next/link'
import type { ReactNode } from 'react'
import { JsonLd } from './JsonLd'
import { migas } from '@/lib/esquemas'
import type { Idioma } from '@/lib/i18n'
import { ruta as rutaEn } from '@/lib/rutas'
import { comun } from '@/lib/textos/comun'

/**
 * Las páginas de texto largo (privacidad, términos, soporte, contacto, novedades): la cabecera de siempre con migas y
 * título, y debajo el texto en una columna de lectura.
 */
export function PaginaTexto({
  lang,
  titulo,
  miga,
  ruta,
  entrada,
  actualizado,
  children,
}: {
  lang: Idioma
  titulo: string
  miga: string
  /** Ruta interna en español ('/privacidad'): se traduce sola. */
  ruta: string
  entrada: ReactNode
  /** Fecha de la última revisión, ya escrita para leer («8 de diciembre de 2026»). */
  actualizado?: string
  children: ReactNode
}) {
  const t = comun[lang]
  return (
    <>
      <section className="cabeza-pagina" aria-labelledby="titulo">
        <div className="luz luz--abajo" aria-hidden="true" />
        <div className="envoltura" style={{ position: 'relative', zIndex: 1 }}>
          <nav className="migas" aria-label={t.migas}>
            <Link href={rutaEn(lang, '/')}>{t.inicio}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{miga}</span>
          </nav>
          <h1 id="titulo">{titulo}</h1>
          <p className="entrada">{entrada}</p>
          {actualizado ? (
            <p className="prosa__fecha">
              {t.actualizado}: {actualizado}.
            </p>
          ) : null}
        </div>
      </section>
      <section className="seccion seccion--completa" aria-label={miga}>
        <div className="envoltura">
          <div className="prosa">{children}</div>
        </div>
      </section>
      <JsonLd
        datos={migas([
          { nombre: t.inicio, ruta: rutaEn(lang, '/') },
          { nombre: miga, ruta: rutaEn(lang, ruta) },
        ])}
      />
    </>
  )
}
