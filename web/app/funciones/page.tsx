import type { Metadata } from 'next'
import Link from 'next/link'
import { PanelFuncion } from '@/components/Bloques'
import { JsonLd } from '@/components/JsonLd'
import { funciones } from '@/lib/contenido'
import { migas } from '@/lib/esquemas'

export const metadata: Metadata = {
  title: 'Funciones del editor de video',
  description:
    'Corte rápido, motion graphics, subtítulos automáticos, color y efectos, agentes de IA y exportación hasta 4K. Todo lo que trae Prime Cut Pro, gratis para Windows.',
  alternates: { canonical: '/funciones' },
}

export default function Funciones() {
  return (
    <>
      <section className="cabeza-pagina" aria-labelledby="titulo">
        <div className="luz luz--abajo" aria-hidden="true" />
        <div className="envoltura" style={{ position: 'relative', zIndex: 1 }}>
          <nav className="migas" aria-label="Migas de pan">
            <Link href="/">Inicio</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Funciones</span>
          </nav>
          <h1 id="titulo">Todo lo que necesitas para editar, en un programa</h1>
          <p className="entrada">Siete áreas, una sola aplicación. Elige una para ver los detalles.</p>
        </div>
      </section>
      {funciones.map((f, i) => (
        <section key={f.slug} className="seccion seccion--sin-abajo" aria-label={f.nombre}>
          <div className="envoltura">
            <PanelFuncion funcion={f} titulo="h2" invertido={i % 2 === 1} />
          </div>
        </section>
      ))}
      <div style={{ height: 'clamp(80px, 10vw, 128px)' }} />
      <JsonLd
        datos={migas([
          { nombre: 'Inicio', ruta: '/' },
          { nombre: 'Funciones', ruta: '/funciones' },
        ])}
      />
    </>
  )
}
