import type { Metadata } from 'next'
import Link from 'next/link'
import { PaginaTexto } from '@/components/PaginaTexto'
import { ruta } from '@/lib/rutas'
import { sitio } from '@/lib/sitio'

export const metadatos: Metadata = {
  title: 'Contact',
  description: `How to contact ${sitio.titular}, the publisher of ${sitio.nombre}: support, privacy, press and collaborations.`,
}

export default function Contact() {
  return (
    <PaginaTexto
      lang="en"
      titulo="Contact"
      miga="Contact"
      ruta="/contacto"
      entrada={`${sitio.nombre} is an app by ${sitio.titular}. For anything, write to us by email.`}
    >
      <h2>Email</h2>
      <p>
        <a href={`mailto:${sitio.correo}`}>{sitio.correo}</a>
      </p>

      <h2>Depending on what you need</h2>
      <ul>
        <li>
          <strong>A problem with the app:</strong> first take a look at{' '}
          <Link href={ruta('en', '/soporte')}>Support</Link>, which has the most common fixes and what is useful to tell
          us.
        </li>
        <li>
          <strong>Your data or privacy:</strong> what the app does with your data is in the{' '}
          <Link href={ruta('en', '/privacidad')}>privacy policy</Link>. For any request, write with the subject
          “Privacy.”
        </li>
        <li>
          <strong>Press, collaborations or businesses:</strong> write with the subject “Collaboration” and tell us what you
          have in mind.
        </li>
        <li>
          <strong>Copyright or trademark:</strong> if you believe something in {sitio.nombre} uses your material without
          permission, write with the subject “Rights,” tell us what it is and where it appears, and we will review it.
        </li>
      </ul>
    </PaginaTexto>
  )
}
