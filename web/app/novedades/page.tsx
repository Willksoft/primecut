import type { Metadata } from 'next'
import Link from 'next/link'
import { PaginaTexto } from '@/components/PaginaTexto'
import { fechaLegible, versiones } from '@/lib/novedades'
import { sitio } from '@/lib/sitio'

export const metadata: Metadata = {
  title: 'Novedades',
  description: `Historial de versiones de ${sitio.nombre}: lo nuevo y lo arreglado en cada actualización.`,
  alternates: { canonical: '/novedades' },
}

export default function Novedades() {
  return (
    <PaginaTexto
      titulo="Novedades"
      miga="Novedades"
      ruta="/novedades"
      entrada={
        <>
          Lo que cambia en cada versión de {sitio.nombre}. Para actualizar, descarga el instalador nuevo desde{' '}
          <Link href="/descargar">Descargar</Link> y ábrelo encima del que tienes: tus proyectos no se tocan.
        </>
      }
    >
      {versiones.map((v) => (
        <section key={v.numero} className="version" aria-labelledby={`v${v.numero}`}>
          <div className="version__cabeza">
            <h2 id={`v${v.numero}`}>Versión {v.numero}</h2>
            {v.fecha ? <time dateTime={v.fecha}>{fechaLegible(v.fecha)}</time> : <span className="insignia insignia--holo">En preparación</span>}
          </div>
          <ul>
            {v.cambios.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>
      ))}
    </PaginaTexto>
  )
}
