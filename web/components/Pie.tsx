import Link from 'next/link'
import { Logo } from './Logo'
import { EtiquetaPro } from './EtiquetaPro'
import { funciones } from '@/lib/contenido'
import { sitio } from '@/lib/sitio'

export function Pie() {
  return (
    <footer className="pie">
      <div className="envoltura">
        <div className="pie__columnas">
          <div>
            <Link href="/" className="marca">
              <Logo />
              <span className="marca__texto">PrimeCut <EtiquetaPro /></span>
            </Link>
            <p className="pie__lema">Editor de video gratis para Windows. Corta rápido y crea videos animados, todo en tu equipo.</p>
          </div>
          <div>
            <h3>Funciones</h3>
            <ul>
              {funciones.map((f) => (
                <li key={f.slug}>
                  <Link href={`/funciones/${f.slug}`}>{f.nombre}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Producto</h3>
            <ul>
              <li>
                <Link href="/descargar">Descargar</Link>
              </li>
              <li>
                <a href="/demo">Pruébalo en el navegador</a>
              </li>
              <li>
                <Link href="/#animaciones">Ver animaciones</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3>Ayuda</h3>
            <ul>
              <li>
                <Link href="/docs">Documentación</Link>
              </li>
              <li>
                <Link href="/preguntas">Preguntas frecuentes</Link>
              </li>
              <li>
                <Link href="/soporte">Soporte</Link>
              </li>
              <li>
                <Link href="/novedades">Novedades</Link>
              </li>
              <li>
                <Link href="/contacto">Contacto</Link>
              </li>
              <li>
                <a href={sitio.repositorio}>Código abierto (GitHub)</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="pie__base">
          <span>
            © 2026 {sitio.titular}. {sitio.nombre} {sitio.version}. Código abierto con licencia MIT.
          </span>
          <nav className="pie__legal" aria-label="Legal">
            <Link href="/privacidad">Privacidad</Link>
            <Link href="/terminos">Términos</Link>
          </nav>
        </div>
      </div>
    </footer>
  )
}
