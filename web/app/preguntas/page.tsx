import type { Metadata } from 'next'
import Link from 'next/link'
import { Preguntas } from '@/components/Bloques'
import { JsonLd } from '@/components/JsonLd'
import { faq, migas } from '@/lib/esquemas'

export const metadata: Metadata = {
  title: 'Preguntas frecuentes',
  description: 'Respuestas sobre Prime Cut Pro: precio, privacidad, requisitos, FFmpeg, subtítulos automáticos, agentes de IA, formatos y actualizaciones.',
  alternates: { canonical: '/preguntas' },
}

export default function PaginaPreguntas() {
  return (
    <>
      <section className="cabeza-pagina" aria-labelledby="titulo">
        <div className="luz luz--abajo" aria-hidden="true" />
        <div className="envoltura" style={{ position: 'relative', zIndex: 1 }}>
          <nav className="migas" aria-label="Migas de pan">
            <Link href="/">Inicio</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Preguntas</span>
          </nav>
          <h1 id="titulo">Preguntas frecuentes</h1>
          <p className="entrada">Lo que más se pregunta sobre Prime Cut Pro. Si falta algo, la ayuda de la aplicación tiene guías con buscador.</p>
        </div>
      </section>
      <section className="seccion seccion--completa" aria-label="Preguntas">
        <div className="envoltura">
          <Preguntas />
        </div>
      </section>
      <JsonLd
        datos={[
          faq(),
          migas([
            { nombre: 'Inicio', ruta: '/' },
            { nombre: 'Preguntas', ruta: '/preguntas' },
          ]),
        ]}
      />
    </>
  )
}
