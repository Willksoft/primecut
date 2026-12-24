import Link from 'next/link'
import { BotonSistema } from './BotonSistema'
import { Windows } from './Logo'
import type { Idioma } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { absoluta, sitio } from '@/lib/sitio'
import { portada } from '@/lib/textos/portada'

type Props = {
  lang: Idioma
  variante?: 'blanco' | 'holo' | 'borde'
  chico?: boolean
  ancho?: boolean
  children?: React.ReactNode
}

/**
 * Botón de descarga: baja el instalador que firma Microsoft; en el teléfono manda el enlace al PC.
 */
export function BotonDescarga({ lang, variante = 'holo', chico = false, ancho = false, children }: Props) {
  const url = sitio.descarga
  const clases = ['boton', `boton--${variante}`, chico && 'boton--chico', ancho && 'boton--ancho'].filter(Boolean).join(' ')
  const contenido = (
    <>
      {!chico && <Windows />}
      {children ?? portada[lang].botonDescarga.descargarGratis}
    </>
  )
  if (url) {
    const boton = (
      <a className={clases} href={url} download>
        {contenido}
      </a>
    )
    const x = portada[lang].botonDescarga
    const telefono = { texto: x.enviar, copiado: x.copiado, titulo: sitio.nombre, enlace: absoluta(ruta(lang, '/descargar')) }
    // Los botones con su propio texto (los instaladores) son de Windows a propósito: en Mac y Linux no se cambian.
    const otros = children ? undefined : { destino: ruta(lang, '/descargar#mac-y-linux'), mac: x.paraMac, linux: x.paraLinux }
    return (
      <BotonSistema clases={clases} telefono={telefono} otros={otros}>
        {boton}
      </BotonSistema>
    )
  }
  return (
    <Link className={clases} href={ruta(lang, '/descargar')}>
      {contenido}
    </Link>
  )
}
