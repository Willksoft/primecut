'use client'

import Link from 'next/link'
import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { Check, Download, Monitor } from '@/components/glifos'

type Sistema = 'windows' | 'mac' | 'linux' | 'telefono'

/** Qué equipo visita la web. */
function detectar(): Sistema {
  const agente = navigator.userAgent
  if (/Android|iPhone|iPad|Mobile/.test(agente)) return 'telefono'
  // Un iPad se presenta como un Mac, pero con pantalla táctil.
  if (agente.includes('Macintosh')) return navigator.maxTouchPoints > 1 ? 'telefono' : 'mac'
  return agente.includes('Linux') ? 'linux' : 'windows'
}

/** El equipo no cambia mientras se mira la página: no hay nada a lo que suscribirse. */
const sinCambios = () => () => {}

type Telefono = { texto: string; copiado: string; titulo: string; enlace: string }

/** En el teléfono el instalador no sirve de nada: el botón manda el enlace al PC (compartir y, si no se puede, copiar). */
function BotonEnviar({ clases, texto, copiado, titulo, enlace }: Telefono & { clases: string }) {
  const [listo, setListo] = useState(false)

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(enlace)
      setListo(true)
      setTimeout(() => setListo(false), 2500)
    } catch {
      // Algunos navegadores dentro de otras aplicaciones no dejan copiar: queda mandárselo por correo.
      window.location.href = `mailto:?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(enlace)}`
    }
  }

  const enviar = async () => {
    if (!navigator.share) return copiar()
    try {
      await navigator.share({ title: titulo, url: enlace })
    } catch (error) {
      // Cerrar el menú de compartir sin elegir nada no es un fallo.
      if (error instanceof DOMException && error.name === 'AbortError') return
      await copiar()
    }
  }

  return (
    <button type="button" className={clases} onClick={enviar}>
      {listo ? <Check aria-hidden="true" width={18} height={18} /> : <Monitor aria-hidden="true" width={18} height={18} />}
      <span aria-live="polite">{listo ? copiado : texto}</span>
    </button>
  )
}

type Props = {
  clases: string
  telefono: Telefono
  /** Solo en los botones generales: en Mac y en Linux llevan a sus paquetes. */
  otros?: { destino: string; mac: string; linux: string }
  children: ReactNode
}

/**
 * El botón grande de descarga, según el equipo: en Windows baja el instalador, en el teléfono manda el enlace al PC
 * y en Mac y Linux lleva a sus paquetes. Mac no dice si es Apple Silicon o Intel, así que se elige allí.
 */
export function BotonSistema({ clases, telefono, otros, children }: Props) {
  const sistema = useSyncExternalStore<Sistema>(sinCambios, detectar, () => 'windows')
  if (sistema === 'telefono') return <BotonEnviar clases={clases} {...telefono} />
  if (sistema === 'windows' || !otros) return children
  return (
    <Link className={clases} href={otros.destino}>
      <Download aria-hidden="true" width={18} height={18} />
      {sistema === 'mac' ? otros.mac : otros.linux}
    </Link>
  )
}
