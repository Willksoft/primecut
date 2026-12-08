import type { Metadata } from 'next'
import Link from 'next/link'
import { Planes } from '@/components/Bloques'
import { Download, Monitor } from '@/components/glifos'
import { JsonLd } from '@/components/JsonLd'
import { contenido } from '@/lib/datos'
import { aplicacion, migas } from '@/lib/esquemas'
import { ruta } from '@/lib/rutas'
import { idiomaDe, metadatosPagina, parametrosIdioma } from '@/lib/servidor'
import { sitio, sitioDe } from '@/lib/sitio'
import { comun } from '@/lib/textos/comun'
import { paginas } from '@/lib/textos/paginas'

export const generateStaticParams = parametrosIdioma

export async function generateMetadata({ params }: PageProps<'/[lang]/descargar'>): Promise<Metadata> {
  const lang = await idiomaDe(params)
  const x = paginas[lang].descargar
  return metadatosPagina(lang, '/descargar', { title: x.metaTitulo, description: x.metaDescripcion(sitio.nombre, sitio.version) })
}

export default async function Descargar({ params }: PageProps<'/[lang]/descargar'>) {
  const lang = await idiomaDe(params)
  const c = comun[lang]
  const x = paginas[lang].descargar
  const s = sitioDe(lang)
  const { pasos } = contenido(lang)

  return (
    <>
      <section className="cabeza-pagina" aria-labelledby="titulo">
        <div className="luz luz--abajo" aria-hidden="true" />
        <div className="envoltura" style={{ position: 'relative', zIndex: 1 }}>
          <nav className="migas" aria-label={c.migas}>
            <Link href={ruta(lang, '/')}>{c.inicio}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{x.miga}</span>
          </nav>
          <h1 id="titulo">{x.titulo}</h1>
          <p className="entrada">{x.entrada(s.version, s.sistemas)}</p>
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-label={x.instaladores}>
        <div className="envoltura">
          <Planes lang={lang} />
          <p className="planes__nota">{x.sinFirmar}</p>
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-labelledby="otros-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="otros-titulo" className="titulo-seccion">
              {x.otros}
            </h2>
            <p className="entrada">{x.otrosEntrada}</p>
          </div>
          <div className="planes">
            <Paquetes
              icono={<Monitor aria-hidden="true" />}
              titulo={x.mac}
              texto={x.macTexto}
              letra={x.macLetra}
              enlaces={[
                [x.macArm, sitio.paquetes.macArm],
                [x.macIntel, sitio.paquetes.macIntel],
              ]}
            />
            <Paquetes
              icono={<Download aria-hidden="true" />}
              titulo={x.linux}
              texto={x.linuxTexto}
              letra={x.linuxLetra}
              enlaces={[
                [x.appImage, sitio.paquetes.appImage],
                [x.appImageArm, sitio.paquetes.appImageArm],
                [x.deb, sitio.paquetes.deb],
                [x.debArm, sitio.paquetes.debArm],
              ]}
            />
          </div>
        </div>
      </section>

      <section className="seccion seccion--completa" aria-labelledby="instalar-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="instalar-titulo" className="titulo-seccion">
              {x.comoSeInstala}
            </h2>
            <p className="entrada">{x.actualizar}</p>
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
          aplicacion(lang),
          migas([
            { nombre: c.inicio, ruta: ruta(lang, '/') },
            { nombre: x.miga, ruta: ruta(lang, '/descargar') },
          ]),
        ]}
      />
    </>
  )
}

/** Una tarjeta de Mac o de Linux: qué es, un botón por paquete y la letra pequeña. */
function Paquetes({ icono, titulo, texto, letra, enlaces }: { icono: React.ReactNode; titulo: string; texto: string; letra: string; enlaces: [string, string][] }) {
  return (
    <div className="tarjeta plan">
      <h3>
        {icono} {titulo}
      </h3>
      <p className="plan__descripcion">{texto}</p>
      <div style={{ display: 'grid', gap: 8, marginTop: 16 }}>
        {enlaces.map(([nombre, url]) => (
          <a key={url} className="boton boton--fantasma boton--chico boton--ancho" href={url} download>
            {nombre}
          </a>
        ))}
      </div>
      <p className="plan__letra">{letra}</p>
    </div>
  )
}
