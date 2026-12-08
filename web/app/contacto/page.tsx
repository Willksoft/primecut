import type { Metadata } from 'next'
import Link from 'next/link'
import { PaginaTexto } from '@/components/PaginaTexto'
import { sitio } from '@/lib/sitio'

export const metadata: Metadata = {
  title: 'Contacto',
  description: `Cómo contactar con ${sitio.titular}, responsable de ${sitio.nombre}: soporte, privacidad, prensa y colaboraciones.`,
  alternates: { canonical: '/contacto' },
}

export default function Contacto() {
  return (
    <PaginaTexto
      titulo="Contacto"
      miga="Contacto"
      ruta="/contacto"
      entrada={`${sitio.nombre} es una aplicación de ${sitio.titular}. Para cualquier cosa, escríbenos por correo.`}
    >
      <h2>Correo</h2>
      <p>
        <a href={`mailto:${sitio.correo}`}>{sitio.correo}</a>
      </p>

      <h2>Según lo que necesites</h2>
      <ul>
        <li>
          <strong>Un problema con la aplicación:</strong> mira antes <Link href="/soporte">Soporte</Link>, donde están las
          soluciones más comunes y lo que conviene contarnos.
        </li>
        <li>
          <strong>Tus datos o la privacidad:</strong> lo que hace la aplicación con tus datos está en la{' '}
          <Link href="/privacidad">política de privacidad</Link>. Para cualquier petición, escribe con el asunto
          «Privacidad».
        </li>
        <li>
          <strong>Prensa, colaboraciones o empresas:</strong> escribe con el asunto «Colaboración» y cuéntanos qué tienes
          en mente.
        </li>
        <li>
          <strong>Derechos de autor o de marca:</strong> si crees que algo de {sitio.nombre} usa material tuyo sin permiso,
          escribe con el asunto «Derechos», di qué es y dónde aparece, y lo revisamos.
        </li>
      </ul>
    </PaginaTexto>
  )
}
