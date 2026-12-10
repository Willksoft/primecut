import Link from 'next/link'
import { Logo } from './Logo'
import { EtiquetaPro } from './EtiquetaPro'
import { contenido } from '@/lib/datos'
import type { Idioma } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { sitio } from '@/lib/sitio'
import { comun } from '@/lib/textos/comun'

export function Pie({ lang }: { lang: Idioma }) {
  const t = comun[lang]
  const a = (interna: string) => ruta(lang, interna)
  const { funciones } = contenido(lang)
  return (
    <footer className="pie">
      <div className="envoltura">
        <div className="pie__columnas">
          <div>
            <Link href={a('/')} className="marca">
              <Logo />
              <span className="marca__texto">PrimeCut <EtiquetaPro /></span>
            </Link>
            <p className="pie__lema">{t.pieLema}</p>
          </div>
          <div>
            <h3>{t.funciones}</h3>
            <ul>
              {funciones
                .filter((f) => !f.tema)
                .map((f) => (
                  <li key={f.slug}>
                    <Link href={a(`/funciones/${f.slug}`)}>{f.nombre}</Link>
                  </li>
                ))}
            </ul>
            <h3 style={{ marginTop: 24 }}>{t.paraQue}</h3>
            <ul>
              {funciones
                .filter((f) => f.tema)
                .map((f) => (
                  <li key={f.slug}>
                    <Link href={a(`/funciones/${f.slug}`)}>{f.nombre}</Link>
                  </li>
                ))}
            </ul>
          </div>
          <div>
            <h3>{t.producto}</h3>
            <ul>
              <li>
                <Link href={a('/descargar')}>{t.descargar}</Link>
              </li>
              <li>
                <Link href={a('/conectar')}>{t.crearConIa}</Link>
              </li>
              <li>
                {/* La demo es la interfaz real servida aparte (public/demo): un enlace normal, no una ruta de Next. */}
                <a href="/demo">{t.pruebaloNavegador}</a>
              </li>
              <li>
                <Link href={a('/#animaciones')}>{t.verAnimaciones}</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3>{t.ayuda}</h3>
            <ul>
              <li>
                <Link href={a('/preguntas')}>{t.preguntasFrecuentes}</Link>
              </li>
              <li>
                <Link href={a('/tutoriales')}>{t.tutoriales}</Link>
              </li>
              <li>
                <Link href={a('/documentacion')}>{t.documentacion}</Link>
              </li>
              <li>
                <Link href={a('/soporte')}>{t.soporte}</Link>
              </li>
              <li>
                <Link href={a('/novedades')}>{t.novedades}</Link>
              </li>
              <li>
                <Link href={a('/contacto')}>{t.contacto}</Link>
              </li>
              <li>
                <a href={sitio.repositorio}>{t.codigoAbierto}</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="pie__base">
          <span>
            © 2026 {sitio.titular}. {sitio.nombre} {sitio.version}. {t.licencia}
          </span>
          <nav className="pie__legal" aria-label={t.legal}>
            <Link href={a('/privacidad')}>{t.privacidad}</Link>
            <Link href={a('/terminos')}>{t.terminos}</Link>
          </nav>
        </div>
      </div>
      <p className="pie__gigante" aria-hidden="true">
        PrimeCut
      </p>
    </footer>
  )
}
