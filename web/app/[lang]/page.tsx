import { Fragment } from 'react'
import Link from 'next/link'
import { ArrowRight, CloudOff, Eye, Lock, MessageSquare, ShieldCheck, Undo2, UserX } from '@/components/glifos'
import { agentes } from '@/components/LogosAgentes'
import { PantallasAgente } from '@/components/PantallasAgente'
import { Animaciones } from '@/components/Animaciones'
import { Avanzado } from '@/components/Avanzado'
import { Modulos } from '@/components/Modulos'
import { Intro } from '@/components/Intro'
import { BotonDescarga } from '@/components/BotonDescarga'
import { PanelFuncion, Planes, Preguntas } from '@/components/Bloques'
import { Editor } from '@/components/demo/Editor'
import { JsonLd } from '@/components/JsonLd'
import { Pestanas } from '@/components/Pestanas'
import { VentanaApp } from '@/components/VentanaApp'
import { VideoPortada } from '@/components/VideoPortada'
import { contenido } from '@/lib/datos'
import { aplicacion, faq } from '@/lib/esquemas'
import { ruta } from '@/lib/rutas'
import { idiomaDe } from '@/lib/servidor'
import { portada } from '@/lib/textos/portada'
import { textosTutoriales } from '@/lib/textos/tutoriales'
import { tutorial, tutoriales } from '@/lib/tutoriales'
import { secciones } from '@/lib/textos/secciones'
import { Recorrido } from '@/components/Recorrido'
import { Usos } from '@/components/Usos'
import { CaminosIA } from '@/components/CaminosIA'
import { CarruselPlantillas } from '@/components/CarruselPlantillas'
import { BandaFinal } from '@/components/BandaFinal'
import { TarjetasTutoriales } from '@/components/tutoriales/Tarjetas'

/** Los iconos de las cuatro tarjetas del agente, en el orden de sus textos. */
const ICONOS_AGENTE = [Lock, Eye, MessageSquare, Undo2]

/** Funciones que se enseñan en las pestañas, en el orden de sus nombres. */
const PESTANAS = ['editor-de-video', 'motion-graphics', 'subtitulos-automaticos', 'exportar-video']

export default async function Inicio({ params }: PageProps<'/[lang]'>) {
  const lang = await idiomaDe(params)
  const { porSlug, preguntas } = contenido(lang)
  const x = portada[lang].portada
  const xt = textosTutoriales[lang]
  const f = (slug: string) => porSlug(slug)!
  const xs = secciones[lang]
  const pasos = xs.recorrido.pasos.flatMap(({ slug, titulo }) => {
    const t = tutorial(slug)
    return t ? [{ titulo, tutorial: t }] : []
  })

  return (
    <>
      <Intro />
      <section className="portada" aria-labelledby="titulo">
        <div className="luz luz--abajo" aria-hidden="true" />
        <div className="envoltura portada__contenido">
          <p className="portada__etiqueta">
            <span className="insignia insignia--holo">{x.insignia}</span>
          </p>
          <h1 id="titulo" className="titular">
            {x.titular.map((p, i) => (
              <Fragment key={p}>
                {i > 0 && ' '}
                <span className="palabra" style={{ '--i': i } as React.CSSProperties}>
                  {p}
                </span>
              </Fragment>
            ))}
          </h1>
          <p className="portada__entrada">
            {x.entradaInicio} <strong>{x.entradaCifras}</strong> {x.entradaFin}
          </p>
          <div className="portada__acciones">
            <BotonDescarga lang={lang} />
            <a className="boton boton--borde" href="/demo">
              {x.probar}
            </a>
          </div>
          <p className="portada__otros">
            <a href="#mac-y-linux">{portada[lang].botonDescarga.otros}</a>
          </p>
          <div className="garantias">
            <span>
              <UserX className="glyph-holo" /> {x.sinCuenta}
            </span>
            <span>
              <CloudOff className="glyph-holo" /> {x.sinNube}
            </span>
            <span>
              <ShieldCheck className="glyph-holo" /> {x.originales}
            </span>
          </div>
        </div>
        <VentanaApp>
          <VideoPortada lang={lang} />
        </VentanaApp>
      </section>

      {pasos.length > 0 && (
        <section id="como-se-hace" className="seccion" aria-labelledby="como-se-hace-titulo">
          <div className="envoltura">
            <div className="seccion__cabeza">
              <h2 id="como-se-hace-titulo" className="titulo-seccion titulo-seccion--centro">
                {xs.recorrido.titulo}
              </h2>
              <p className="entrada entrada--centro">{xs.recorrido.texto}</p>
            </div>
            <Recorrido lang={lang} pasos={pasos} />
          </div>
        </section>
      )}

      <section id="modulos" className="seccion" aria-labelledby="modulos-titulo">
        <div className="luz luz--arriba" aria-hidden="true" />
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="modulos-titulo" className="titulo-seccion titulo-seccion--centro">
              {x.modulosTitulo}
            </h2>
            <p className="entrada entrada--centro">
              {x.modulosTexto}
            </p>
          </div>
          <Modulos lang={lang} />
        </div>
      </section>

      <section id="animaciones" className="seccion" aria-labelledby="animaciones-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="animaciones-titulo" className="titulo-seccion titulo-seccion--centro">
              {x.animacionesTitulo}
            </h2>
            <p className="entrada entrada--centro">
              {x.animacionesTexto}
            </p>
          </div>
          <Animaciones lang={lang} />
        </div>
      </section>

      <section id="usos" className="seccion" aria-labelledby="usos-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="usos-titulo" className="titulo-seccion titulo-seccion--centro">
              {xs.usos.titulo}
            </h2>
            <p className="entrada entrada--centro">{xs.usos.texto}</p>
          </div>
          <Usos lang={lang} />
        </div>
      </section>

      <section id="plantillas" className="seccion" aria-labelledby="plantillas-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="plantillas-titulo" className="titulo-seccion titulo-seccion--centro">
              {xs.plantillas.titulo}
            </h2>
            <p className="entrada entrada--centro">{xs.plantillas.texto}</p>
          </div>
        </div>
        <CarruselPlantillas lang={lang} />
        <div className="carrusel-acciones">
          <Link className="boton boton--blanco" href={ruta(lang, '/funciones/plantillas')}>
            {xs.plantillas.ver}
          </Link>
          <a className="boton boton--borde" href="/demo">
            {xs.plantillas.probar}
          </a>
        </div>
      </section>

      <section id="demo" className="seccion" aria-labelledby="demo-titulo">
        <div className="luz luz--arriba" aria-hidden="true" />
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="demo-titulo" className="titulo-seccion titulo-seccion--centro">
              {x.demoTitulo}
            </h2>
            <p className="entrada entrada--centro">
              {x.demoTexto}
            </p>
          </div>
          <Editor lang={lang} />
          <div className="demo-completa">
            <a className="boton boton--borde" href="/demo">
              {x.abrirDemo}
            </a>
            <p>{x.abrirDemoTexto}</p>
          </div>
        </div>
      </section>

      <section id="funciones" className="seccion" aria-labelledby="funciones-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="funciones-titulo" className="titulo-seccion titulo-seccion--centro">
              {x.funcionesTitulo}
            </h2>
            <p className="entrada entrada--centro">{x.funcionesTexto}</p>
          </div>
          <Pestanas
            lang={lang}
            pestanas={PESTANAS.map((slug, i) => ({
              nombre: x.pestanas[i],
              panel: <PanelFuncion lang={lang} funcion={f(slug)} />,
            }))}
          />
        </div>
      </section>

      <section id="avanzado" className="seccion" aria-labelledby="avanzado-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="avanzado-titulo" className="titulo-seccion titulo-seccion--centro">
              {x.avanzadoTitulo}
            </h2>
            <p className="entrada entrada--centro">
              {x.avanzadoTexto}
            </p>
          </div>
          <Avanzado lang={lang} />
        </div>
      </section>

      <section id="agentes" className="seccion seccion--completa" aria-labelledby="agentes-titulo">
        <div className="luz luz--abajo" aria-hidden="true" />
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="agentes-titulo" className="titulo-seccion titulo-seccion--centro">
              {x.agentesTitulo}
            </h2>
            <p className="entrada entrada--centro">
              {x.agentesTexto}
            </p>
          </div>
          <PantallasAgente lang={lang} />
          <div className="agente-puntos">
            {x.puntosAgente.map(({ titulo, texto }, i) => {
              const Icono = ICONOS_AGENTE[i]
              return (
              <article key={titulo} className="tarjeta">
                <Icono className="glyph-holo" aria-hidden="true" />
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </article>
              )
            })}
          </div>
          <CaminosIA lang={lang} />
          <div className="agente-otros">
            <div>
              <h3>{x.otroAgente}</h3>
              <p>{x.otroAgenteTexto}</p>
            </div>
            <div className="filas filas--agentes">
              {agentes.map(({ nombre, Logo }) => (
                <Link key={nombre} className="fila-enlace" href={ruta(lang, '/funciones/agentes-de-ia')}>
                  <span className="fila-enlace__marca">
                    <Logo className="logo-agente" aria-hidden="true" />
                    {nombre}
                  </span>
                  <ArrowRight aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="descargar" className="seccion" aria-labelledby="descargar-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="descargar-titulo" className="titulo-seccion titulo-seccion--centro">
              {x.descargarTitulo}
            </h2>
            <p className="entrada entrada--centro">{x.descargarTexto}</p>
          </div>
          <Planes lang={lang} />
        </div>
      </section>

      {tutoriales.length > 0 && (
        <section id="tutoriales" className="seccion" aria-labelledby="tutoriales-titulo">
          <div className="envoltura">
            <div className="seccion__cabeza">
              <h2 id="tutoriales-titulo" className="titulo-seccion titulo-seccion--centro">
                {xt.portadaTitulo}
              </h2>
              <p className="entrada entrada--centro">{xt.portadaTexto}</p>
            </div>
            <TarjetasTutoriales lang={lang} lista={tutoriales.slice(0, 3)} />
            <p className="planes__nota">
              <Link href={ruta(lang, '/tutoriales')}>{xt.verTodos}</Link>
            </p>
          </div>
        </section>
      )}

      <section className="seccion seccion--completa" aria-labelledby="preguntas-titulo">
        <div className="envoltura preguntas-dos">
          <div className="preguntas-dos__cabeza">
            <h2 id="preguntas-titulo" className="titulo-seccion">
              {x.preguntasTitulo}
            </h2>
            <p>
              <Link href={ruta(lang, '/preguntas')}>{x.verPreguntas}</Link>
            </p>
          </div>
          <Preguntas lang={lang} lista={preguntas.slice(0, 6)} />
        </div>
      </section>

      <BandaFinal lang={lang} />


      <JsonLd datos={[aplicacion(lang), faq(preguntas.slice(0, 6))]} />
    </>
  )
}
