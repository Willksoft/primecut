import type { Metadata } from 'next'
import Link from 'next/link'
import { NoEncontrada } from '@/components/NoEncontrada'
import './globals.css'

export const metadata: Metadata = {
  title: 'Página no encontrada · Page not found',
}

/** Direcciones que no existen en ningún idioma: no pasan por app/[lang], así que llevan su propio html. */
export default function GlobalNotFound() {
  return (
    <html lang="es">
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
