import type { Metadata } from 'next'
import Link from 'next/link'
import { BotonDescarga } from '@/components/BotonDescarga'
import { ConectarIA } from '@/components/ConectarIA'
import { Copiar } from '@/components/Copiar'
import { JsonLd } from '@/components/JsonLd'
import { migas } from '@/lib/esquemas'
import { ruta } from '@/lib/rutas'
import { idiomaDe, metadatosPagina, parametrosIdioma } from '@/lib/servidor'
import { sitio } from '@/lib/sitio'
import { comun } from '@/lib/textos/comun'
import { conectar } from '@/lib/textos/conectar'

/** La configuración para cualquier programa con MCP; la ruta lleva el usuario de Windows de cada uno. */
const MCP = (usuario: string) => {
  const app = `C:/Users/${usuario}/AppData/Local/Programs/Prime Cut Pro`
  return JSON.stringify({ mcpServers: { primecut: { command: `${app}/node/node.exe`, args: [`${app}/agent/primecut.mjs`, 'mcp'] } } }, null, 2)
}

export const generateStaticParams = parametrosIdioma

export async function generateMetadata({ params }: PageProps<'/[lang]/conectar'>): Promise<Metadata> {
  const lang = await idiomaDe(params)
  const x = conectar[lang]
  return metadatosPagina(lang, '/conectar', { title: x.metaTitulo, description: x.metaDescripcion })
}

export default async function Conectar({ params }: PageProps<'/[lang]/conectar'>) {
  const lang = await idiomaDe(params)
  const c = comun[lang]
  const x = conectar[lang]
  // Solo estos textos: los demás llevan funciones, que no pueden pasar a un componente del navegador.
  const etiquetas = { copiar: x.copiar, copiado: x.copiado, noCopiado: x.noCopiado }
  const cola = lang === 'en' ? '-en' : ''
  const skills = [
    { id: `primecut${cola}`, nombre: x.skillPrimecut },
    { id: `promo-primecut${cola}`, nombre: x.skillPromo },
  ]

  return (
    <>
      <section className="cabeza-pagina cabeza-pagina--corta" aria-labelledby="titulo">
        <div className="luz luz--abajo" aria-hidden="true" />
        <div className="envoltura" style={{ position: 'relative', zIndex: 1 }}>
          <nav className="migas" aria-label={c.migas}>
            <Link href={ruta(lang, '/')}>{c.inicio}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{x.miga}</span>
          </nav>
          <h1 id="titulo">{x.titulo}</h1>
          <p className="entrada">{x.entrada}</p>
          <div style={{ marginTop: 40 }}>
            <ConectarIA lang={lang} />
          </div>
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-labelledby="ideas">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="ideas" className="titulo-seccion">
              {x.ideas}
            </h2>
            <p className="entrada">{x.ideasTexto}</p>
          </div>
          <ul className="conectar-ideas">
            {x.listaIdeas.map((idea) => (
              <li key={idea} className="conectar__linea">
                <span>{idea}</span>
                <Copiar texto={idea} etiquetas={etiquetas} que={idea} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-labelledby="piezas">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="piezas" className="titulo-seccion">
              {x.piezas}
            </h2>
            <p className="entrada">{x.piezasTexto}</p>
          </div>
          <div className="apartados conectar-piezas">
            <article className="tarjeta">
              <h3>{x.programa}</h3>
              <p>{x.programaTexto}</p>
              <div className="conectar-piezas__acciones">
                <BotonDescarga lang={lang} chico />
              </div>
            </article>
            <article className="tarjeta">
              <h3>{x.mcp}</h3>
              <p>{x.mcpTexto}</p>
              <div className="conectar-piezas__acciones">
                <Copiar texto={MCP(x.tuUsuario)} etiquetas={etiquetas} que={x.mcp}>
                  {x.mcpCopiar}
                </Copiar>
                <Link className="enlace-suelto" href={ruta(lang, '/documentacion/guia-para-ia')}>
                  {x.mcpEnlace}
                </Link>
              </div>
            </article>
            <article className="tarjeta" id="extension">
              <h3>{x.extension}</h3>
              <p>{x.extensionTexto}</p>
              <div className="conectar-piezas__acciones">
                <a className="boton boton--fantasma boton--chico" href="/ia/prime-cut-pro.mcpb" download>
                  {x.extensionBoton}
                </a>
              </div>
            </article>
            <article className="tarjeta conectar-piezas__ancha" id="skills">
              <h3>{x.skills}</h3>
              <p>{x.skillsTexto}</p>
              {skills.map(({ id, nombre }) => (
                <div key={id} className="conectar-piezas__skill">
                  <span>{nombre}</span>
                  <div>
                    <Copiar desde={`/ia/${id}.md`} etiquetas={etiquetas} que={nombre} />
                    <a className="boton boton--fantasma boton--chico" href={`/ia/${id}.zip`} download aria-label={`${x.zip}: ${nombre}`}>
                      {x.zip}
                    </a>
                    <a className="enlace-suelto" href={`${sitio.repositorio}/tree/main/agent/skills/${id}`} aria-label={`${x.github}: ${nombre}`}>
                      GitHub
                    </a>
                  </div>
                </div>
              ))}
            </article>
          </div>
        </div>
      </section>

      <section className="seccion seccion--completa" aria-labelledby="antes">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="antes" className="titulo-seccion">
              {x.antes}
            </h2>
          </div>
          <dl className="conectar-antes">
            {x.listaAntes.map((a, i) => (
              <div key={a.titulo}>
                <dt>{a.titulo}</dt>
                <dd>
                  {a.texto}{' '}
                  {i === 0 && (
                    <a className="enlace-suelto" href="/conectar.ps1">
                      {x.leerOrden}
                    </a>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <JsonLd
        datos={[
          migas([
            { nombre: c.inicio, ruta: ruta(lang, '/') },
            { nombre: x.miga, ruta: ruta(lang, '/conectar') },
          ]),
        ]}
      />
    </>
  )
}
