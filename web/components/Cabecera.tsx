'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Menu, X } from '@/components/glifos'
import { Logo } from './Logo'
import { EtiquetaPro } from './EtiquetaPro'
import { funciones } from '@/lib/contenido'
import { iconoFuncion } from '@/lib/iconos'
import { sitio } from '@/lib/sitio'

export function Cabecera() {
  const [bajado, setBajado] = useState(false)
  const [abierto, setAbierto] = useState(false)
  const [movil, setMovil] = useState(false)
  const item = useRef<HTMLDivElement>(null)
  const ruta = usePathname()

  // Al cambiar de página dentro de la web se marca el documento: la intro de la portada solo sale al cargar o recargar.
  const rutaInicial = useRef(ruta)
  useEffect(() => {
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
      <div className="anuncio">
        <Link href="/funciones/agentes-de-ia">
          <span>
            Versión {sitio.version}<span className="anuncio__largo">: crea videos pidiéndoselo a tu agente de IA</span>
            <span className="anuncio__corto">: edita con tu agente de IA</span>
          </span>
          <u>Ver cómo</u>
        </Link>
      </div>
      <header className="cabecera" data-bajado={bajado}>
        <div className="envoltura cabecera__fila">
          <Link href="/" className="marca" aria-label={`${sitio.nombre}, inicio`}>
            <Logo />
            <span className="marca__texto">PrimeCut <EtiquetaPro /></span>
          </Link>

          <nav className="menu" aria-label="Principal">
            <div className="menu__item" ref={item}>
              <button className="menu__boton" aria-expanded={abierto} aria-controls="menu-funciones" onClick={() => setAbierto((a) => !a)}>
                Funciones <ChevronDown aria-hidden="true" />
              </button>
              <div id="menu-funciones" className="desplegable" data-abierto={abierto}>
                {funciones.map((f) => {
                  const Icono = iconoFuncion[f.slug]
                  return (
                    <Link key={f.slug} href={`/funciones/${f.slug}`} tabIndex={abierto ? 0 : -1}>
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
            <Link className="menu__enlace" href="/#demo">
              Pruébalo
            </Link>
            <Link className="menu__enlace" href="/descargar">
              Descargar
            </Link>
            <Link className="menu__enlace" href="/preguntas">
              Preguntas
            </Link>
          </nav>

          <div className="cabecera__derecha">
            <Link className="pildora-brillo" href="/funciones/agentes-de-ia">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M12 2l1.8 5.6L19.5 9l-5.7 1.5L12 16l-1.8-5.5L4.5 9l5.7-1.4L12 2zm7 11l.9 2.6 2.6.9-2.6.9L19 20l-.9-2.6-2.6-.9 2.6-.9L19 13z" />
              </svg>
              Crear con IA
            </Link>
            <Link className="boton boton--blanco boton--chico" href="/descargar">
              Descargar
            </Link>
            <button className="menu-movil-boton" aria-label="Abrir el menú" aria-expanded={movil} onClick={() => setMovil(true)}>
              <Menu aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {movil && (
        <div className="menu-movil" role="dialog" aria-modal="true" aria-label="Menú">
          <div className="menu-movil__fila">
            <Link href="/" className="marca">
              <Logo />
              <span className="marca__texto">PrimeCut <EtiquetaPro /></span>
            </Link>
            <button className="menu-movil-boton" style={{ display: 'inline-grid' }} aria-label="Cerrar el menú" onClick={() => setMovil(false)} autoFocus>
              <X aria-hidden="true" />
            </button>
          </div>
          <nav aria-label="Móvil">
            {funciones.map((f) => (
              <Link key={f.slug} href={`/funciones/${f.slug}`}>
                {f.nombre}
              </Link>
            ))}
            <Link href="/#demo">Pruébalo</Link>
            <Link href="/preguntas">Preguntas</Link>
          </nav>
          <Link className="boton boton--blanco" href="/descargar">
            Descargar gratis
          </Link>
        </div>
      )}
    </>
  )
}
