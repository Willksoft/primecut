'use client'

import Link from 'next/link'
import { useSyncExternalStore, type ReactNode } from 'react'
import { Download } from '@/components/glifos'

type Sistema = 'windows' | 'mac' | 'linux'

/** Qué equipo visita la web. En el teléfono o la tableta se deja el de Windows: ahí no hay versión. */
function detectar(): Sistema {
  const agente = navigator.userAgent
  if (/Android|iPhone|iPad|Mobile/.test(agente)) return 'windows'
  if (agente.includes('Macintosh')) return navigator.maxTouchPoints > 1 ? 'windows' : 'mac'
  return agente.includes('Linux') ? 'linux' : 'windows'
}

/** El equipo no cambia mientras se mira la página: no hay nada a lo que suscribirse. */
const sinCambios = () => () => {}

/**
 * En Mac y en Linux, el botón grande de descarga lleva a sus paquetes en vez de bajar el instalador de Windows.
 * Mac no dice si es Apple Silicon o Intel, así que se elige allí.
 */
export function BotonSistema({ clases, destino, mac, linux, children }: { clases: string; destino: string; mac: string; linux: string; children: ReactNode }) {
  const sistema = useSyncExternalStore<Sistema>(sinCambios, detectar, () => 'windows')
  if (sistema === 'windows') return children
  return (
    <Link className={clases} href={destino}>
      <Download aria-hidden="true" width={18} height={18} />
      {sistema === 'mac' ? mac : linux}
    </Link>
  )
}
