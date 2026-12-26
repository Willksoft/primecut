import type { Metadata } from 'next'
import Link from 'next/link'
import { NoEncontrada } from '@/components/NoEncontrada'
import { letras } from '@/vistas/letras'
import './globals.css'

export const metadata: Metadata = {
  title: 'Página no encontrada · Page not found',
}

/** Direcciones que no existen, en los dos idiomas. Al publicar la web es 404.html. */
export default function GlobalNotFound() {
  return (
    <html lang="es" className={letras}>
      <body>
        <main id="contenido">
          <NoEncontrada lang="es" />
          <p className="entrada entrada--centro" lang="en" style={{ paddingBottom: 64 }}>
            This page doesn’t exist. <Link href="/en">Go to the English home page</Link>.
          </p>
        </main>
      </body>
    </html>
  )
}
