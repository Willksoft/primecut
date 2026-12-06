import type { Metadata } from 'next'
import Link from 'next/link'
import { Planes } from '@/components/Bloques'
import { JsonLd } from '@/components/JsonLd'
import { pasos } from '@/lib/contenido'
import { aplicacion, migas } from '@/lib/esquemas'
import { sitio } from '@/lib/sitio'

export const metadata: Metadata = {
  title: 'Descargar gratis para Windows',
  description: `Descarga ${sitio.nombre} ${sitio.version} gratis para Windows 10 y 11 de 64 bits. Instalador normal o completo con FFmpeg, sin cuenta y sin permisos de administrador.`,
  alternates: { canonical: '/descargar' },
}

const REQUISITOS = [
  { titulo: 'Sistema', texto: 'Windows 10 u 11 de 64 bits.' },
  { titulo: 'WebView2', texto: 'Viene con Windows 11. En Windows 10 suele estar instalado.' },
  { titulo: 'FFmpeg', texto: 'Solo con el instalador normal. El completo ya lo lleva dentro.' },
]

export default function Descargar() {
  return (
    <>
      <section className="cabeza-pagina" aria-labelledby="titulo">
        <div className="luz luz--abajo" aria-hidden="true" />
        <div className="envoltura" style={{ position: 'relative', zIndex: 1 }}>
          <nav className="migas" aria-label="Migas de pan">
            <Link href="/">Inicio</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Descargar</span>
          </nav>
          <h1 id="titulo">Descarga Prime Cut Pro gratis</h1>
          <p className="entrada">
            Versión {sitio.version} para {sitio.sistemas}. Se instala para tu usuario, sin permisos de administrador, y crea los
            accesos en Inicio y en el escritorio.
          </p>
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-label="Instaladores">
        <div className="envoltura">
          <Planes />
        </div>
      </section>

      <section id="requisitos" className="seccion seccion--sin-abajo" aria-labelledby="requisitos-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="requisitos-titulo" className="titulo-seccion">
              Requisitos
            </h2>
          </div>
          <div className="requisitos">
            {REQUISITOS.map((r) => (
              <div key={r.titulo} className="tarjeta">
                <strong>{r.titulo}</strong>
                <span>{r.texto}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="seccion seccion--completa" aria-labelledby="instalar-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="instalar-titulo" className="titulo-seccion">
              Cómo se instala
            </h2>
            <p className="entrada">
              Para actualizar, abre el instalador nuevo encima del que tienes. Para quitarlo, ve a Aplicaciones en la
              configuración de Windows.
            </p>
          </div>
          <ol className="pasos">
            {pasos.map((p) => (
              <li key={p.titulo} className="tarjeta paso">
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <JsonLd
        datos={[
          aplicacion,
          migas([
            { nombre: 'Inicio', ruta: '/' },
            { nombre: 'Descargar', ruta: '/descargar' },
          ]),
        ]}
      />
    </>
  )
}
