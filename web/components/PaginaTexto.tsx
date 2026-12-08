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
  children,
}: {
  titulo: string
  miga: string
  ruta: string
  entrada: ReactNode
  /** Fecha de la última revisión, ya escrita para leer («8 de diciembre de 2026»). */
  actualizado?: string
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
            <span aria-current="page">{miga}</span>
          </nav>
          <h1 id="titulo">{titulo}</h1>
          <p className="entrada">{entrada}</p>
          {actualizado ? <p className="prosa__fecha">Última actualización: {actualizado}.</p> : null}
        </div>
      </section>
      <section className="seccion seccion--completa" aria-label={miga}>
        <div className="envoltura">
          <div className="prosa">{children}</div>
        </div>
      </section>
      <JsonLd
        datos={migas([
          { nombre: 'Inicio', ruta: '/' },
          { nombre: miga, ruta },
        ])}
      />
    </>
  )
}
