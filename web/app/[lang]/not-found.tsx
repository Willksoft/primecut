'use client'

import { usePathname } from 'next/navigation'
import { NoEncontrada } from '@/components/NoEncontrada'

/** not-found no recibe el idioma: se saca de la dirección (/en/… es inglés). */
export default function PaginaNoEncontrada() {
  const camino = usePathname()
  return <NoEncontrada lang={camino === '/en' || camino.startsWith('/en/') ? 'en' : 'es'} />
}
