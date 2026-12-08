import Link from 'next/link'
import { Windows } from './Logo'
import type { Idioma } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { sitio } from '@/lib/sitio'
import { portada } from '@/lib/textos/portada'

type Props = {
  lang: Idioma
  variante?: 'blanco' | 'holo' | 'borde'
  completa?: boolean
  chico?: boolean
  ancho?: boolean
  children?: React.ReactNode
}

/**
 * Botón de descarga: por defecto el instalador completo (lleva FFmpeg y funciona en cualquier equipo). Con el enlace puesto en Vercel descarga directamente; sin él, lleva a /descargar,
 * donde se explica que llega pronto.
 */
export function BotonDescarga({ lang, variante = 'holo', completa = true, chico = false, ancho = false, children }: Props) {
  const url = (completa ? sitio.descargaCompleta : sitio.descarga) || sitio.descarga || sitio.descargaCompleta
  const clases = ['boton', `boton--${variante}`, chico && 'boton--chico', ancho && 'boton--ancho'].filter(Boolean).join(' ')
  const contenido = (
    <>
      {!chico && <Windows />}
      {children ?? portada[lang].botonDescarga.descargarGratis}
    </>
  )
  if (url) {
    return (
      <a className={clases} href={url} download>
        {contenido}
      </a>
    )
  }
  return (
    <Link className={clases} href={ruta(lang, '/descargar')}>
      {contenido}
    </Link>
  )
}
