'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown, Menu, X } from '@/components/glifos'
import { Logo } from './Logo'
import { EtiquetaPro } from './EtiquetaPro'
import { SelectorIdioma } from './SelectorIdioma'
import { iconoFuncion } from '@/lib/iconos'
import type { Idioma } from '@/lib/i18n'
import { ruta as rutaEn } from '@/lib/rutas'
import { sitio } from '@/lib/sitio'
import { comun } from '@/lib/textos/comun'

/** Lo justo de cada función para el menú; la lista entera de contenido no viaja al navegador. */
export type FuncionMenu = { slug: string; nombre: string; seoTitulo: string }

export function Cabecera({ lang, funciones }: { lang: Idioma; funciones: FuncionMenu[] }) {
  const t = comun[lang]
  const a = (interna: string) => rutaEn(lang, interna)
  const [bajado, setBajado] = useState(false)
  const [abierto, setAbierto] = useState(false)
  const [movil, setMovil] = useState(false)
  const item = useRef<HTMLDivElement>(null)
  const ruta = usePathname()

  // Al cambiar de página dentro de la web se marca el documento: la intro de la portada solo sale al cargar o recargar.
  const rutaInicial = useRef(ruta)
  useLayoutEffect(() => {
    if (ruta !== rutaInicial.current) document.documentElement.dataset.navegado = 'si'
  }, [ruta])

  useEffect(() => {
    const marcar = () => setBajado(window.scrollY > 8)
    marcar()
    window.addEventListener('scroll', marcar, { passive: true })
    return () => window.removeEventListener('scroll', marcar)
  }, [])

  // Al cambiar de página se cierran los menús (se ajusta al pintar, sin efecto).
  const [rutaVista, setRutaVista] = useState(ruta)
  if (rutaVista !== ruta) {
    setRutaVista(ruta)
    setAbierto(false)
    setMovil(false)
  }

  useEffect(() => {
    if (!abierto) return
    const fuera = (e: PointerEvent) => {
      if (!item.current?.contains(e.target as Node)) setAbierto(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false)
    }
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      document.removeEventListener('keydown', escape)
    }
  }, [abierto])

  useEffect(() => {
    document.body.style.overflow = movil ? 'hidden' : ''
    if (!movil) return
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMovil(false)
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [movil])

  return (
    <>
      <header className="cabecera" data-bajado={bajado}>
        <div className="envoltura cabecera__fila">
          <Link href={a('/')} className="marca" aria-label={t.marcaInicio(sitio.nombre)}>
            <Logo />
            <span className="marca__texto">PrimeCut <EtiquetaPro /></span>
          </Link>

          <nav className="menu" aria-label={t.principal}>
            <div className="menu__item" ref={item}>
              <button className="menu__boton" aria-expanded={abierto} aria-controls="menu-funciones" onClick={() => setAbierto((a) => !a)}>
                {t.funciones} <ChevronDown aria-hidden="true" />
              </button>
              <div id="menu-funciones" className="desplegable" data-abierto={abierto}>
                {funciones.map((f) => {
                  const Icono = iconoFuncion[f.slug]
                  return (
                    <Link key={f.slug} href={a(`/funciones/${f.slug}`)} tabIndex={abierto ? 0 : -1}>
                      <span className="icono-caja" aria-hidden="true">
                        <Icono className="glyph-holo" />
                      </span>
                      <span>
                        <strong>{f.nombre}</strong>
                        <span>{f.seoTitulo}</span>
                      </span>
                    </Link>
                  )
                })}
              </div>
            </div>
            {/* La demo es la interfaz real servida aparte (public/demo): un enlace normal, no una ruta de Next. */}
            <a className="menu__enlace" href="/demo">
              {t.pruebalo}
            </a>
            <Link className="menu__enlace" href={a('/preguntas')}>
              {t.preguntas}
            </Link>
            <Link className="menu__enlace" href={a('/documentacion')}>
              {t.documentacion}
            </Link>
            <Link className="menu__enlace" href={a('/tutoriales')}>
              {t.tutoriales}
            </Link>
          </nav>

          <div className="cabecera__derecha">
            <SelectorIdioma lang={lang} />
            <Link className="pildora-brillo" href={a('/conectar')}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M12 2l1.8 5.6L19.5 9l-5.7 1.5L12 16l-1.8-5.5L4.5 9l5.7-1.4L12 2zm7 11l.9 2.6 2.6.9-2.6.9L19 20l-.9-2.6-2.6-.9 2.6-.9L19 13z" />
              </svg>
              {t.crearConIa}
            </Link>
            <Link className="boton boton--blanco boton--chico" href={a('/descargar')}>
              {t.descargar}
            </Link>
            <button className="menu-movil-boton" aria-label={t.abrirMenu} aria-expanded={movil} onClick={() => setMovil(true)}>
              <Menu aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {movil && (
        <div className="menu-movil" role="dialog" aria-modal="true" aria-label={t.menu}>
          <div className="menu-movil__fila">
            <Link href={a('/')} className="marca">
              <Logo />
              <span className="marca__texto">PrimeCut <EtiquetaPro /></span>
            </Link>
            <button className="menu-movil-boton" style={{ display: 'inline-grid' }} aria-label={t.cerrarMenu} onClick={() => setMovil(false)} autoFocus>
              <X aria-hidden="true" />
            </button>
          </div>
          <nav aria-label={t.movil}>
            {funciones.map((f) => (
              <Link key={f.slug} href={a(`/funciones/${f.slug}`)}>
                {f.nombre}
              </Link>
            ))}
            <Link href={a('/conectar')}>{t.crearConIa}</Link>
            <a href="/demo">{t.pruebalo}</a>
            <Link href={a('/preguntas')}>{t.preguntas}</Link>
            <Link href={a('/documentacion')}>{t.documentacion}</Link>
            <Link href={a('/tutoriales')}>{t.tutoriales}</Link>
            <SelectorIdioma lang={lang} className="selector-idioma selector-idioma--movil" />
          </nav>
          <Link className="boton boton--blanco" href={a('/descargar')}>
            {t.descargarGratis}
          </Link>
        </div>
      )}
    </>
  )
}
