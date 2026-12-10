'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from '@/components/glifos'

type Props = {
  /** Lo que se copia; con `desde`, se baja primero de esa dirección. */
  texto?: string
  desde?: string
  etiquetas: { copiar: string; copiado: string; noCopiado: string }
  /** Qué se copia, para quien usa lector de pantalla. */
  que: string
  clase?: string
  children?: React.ReactNode
}

/** Un botón que copia y lo dice. Si el navegador no deja copiar, avisa para hacerlo a mano. */
export function Copiar({ texto, desde, etiquetas, que, clase = 'boton boton--fantasma boton--chico', children }: Props) {
  const [estado, setEstado] = useState<'listo' | 'copiado' | 'fallo'>('listo')
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(espera.current), [])

  const copiar = async () => {
    try {
      let contenido = texto ?? ''
      if (desde) {
        const respuesta = await fetch(desde)
        if (!respuesta.ok) throw new Error(`${desde}: ${respuesta.status}`)
        contenido = await respuesta.text()
      }
      await navigator.clipboard.writeText(contenido)
      setEstado('copiado')
    } catch (e) {
      console.warn('No se pudo copiar', e)
      setEstado('fallo')
    }
    clearTimeout(espera.current)
    espera.current = setTimeout(() => setEstado('listo'), 2500)
  }

  return (
    <button type="button" className={clase} onClick={copiar} aria-label={estado === 'listo' ? `${etiquetas.copiar}: ${que}` : undefined}>
      {estado === 'copiado' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite">{estado === 'listo' ? (children ?? etiquetas.copiar) : estado === 'copiado' ? etiquetas.copiado : etiquetas.noCopiado}</span>
    </button>
  )
}
