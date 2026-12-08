import Link from 'next/link'
import type { ReactNode } from 'react'
import { JsonLd } from './JsonLd'
import { migas } from '@/lib/esquemas'

/**
 * Las páginas de texto largo (privacidad, términos, soporte, contacto, novedades): la cabecera de siempre con migas y
 * título, y debajo el texto en una columna de lectura.
 */
export function PaginaTexto({
  titulo,
  miga,
  ruta,
  entrada,
  actualizado,
  padre,
  aparte,
  children,
}: {
  titulo: string
  miga: string
  ruta: string
  entrada: ReactNode
  /** Fecha de la última revisión, ya escrita para leer («8 de diciembre de 2026»). */
  actualizado?: string
  /** La página de la que cuelga en las migas (Documentación → esta). */
  padre?: { nombre: string; ruta: string }
  /** Una columna al lado del texto (el índice de una guía). */
  aparte?: ReactNode
  children: ReactNode
}) {
  return (
    <>
      <section className="cabeza-pagina" aria-labelledby="titulo">
        <div className="luz luz--abajo" aria-hidden="true" />
        <div className="envoltura" style={{ position: 'relative', zIndex: 1 }}>
          <nav className="migas" aria-label="Migas de pan">
            <Link href="/">Inicio</Link>
            <span aria-hidden="true">/</span>
            {padre ? (
              <>
                <Link href={padre.ruta}>{padre.nombre}</Link>
                <span aria-hidden="true">/</span>
              </>
            ) : null}
            <span aria-current="page">{miga}</span>
          </nav>
          <h1 id="titulo">{titulo}</h1>
          <p className="entrada">{entrada}</p>
          {actualizado ? <p className="prosa__fecha">Última actualización: {actualizado}.</p> : null}
        </div>
      </section>
      <section className="seccion seccion--completa" aria-label={miga}>
        <div className="envoltura">
          {aparte ? (
            <div className="con-indice">
              <aside className="indice" aria-label="En esta página">{aparte}</aside>
              <div className="prosa">{children}</div>
            </div>
          ) : (
            <div className="prosa">{children}</div>
          )}
        </div>
      </section>
      <JsonLd
        datos={migas([
          { nombre: 'Inicio', ruta: '/' },
          ...(padre ? [padre] : []),
          { nombre: miga, ruta },
        ])}
      />
    </>
  )
}
