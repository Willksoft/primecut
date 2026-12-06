import { Fragment } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, CloudOff, ShieldCheck, UserX } from 'lucide-react'
import { agentes } from '@/components/LogosAgentes'
import { Agente } from '@/components/Agente'
import { Intro } from '@/components/Intro'
import { BotonDescarga } from '@/components/BotonDescarga'
import { CapturaPortada, PanelFuncion, Planes, Preguntas, TarjetaFuncion } from '@/components/Bloques'
import { Carrusel } from '@/components/Carrusel'
import { Cifras } from '@/components/Cifras'
import { DemoTimeline } from '@/components/DemoTimeline'
import { JsonLd } from '@/components/JsonLd'
import { Pestanas } from '@/components/Pestanas'
import { Promo } from '@/components/Promo'
import { VentanaApp } from '@/components/VentanaApp'
import { capturas } from '@/lib/capturas'
import { funciones, galeria, pasos, porSlug, preguntas } from '@/lib/contenido'
import { aplicacion, faq, videoPromo } from '@/lib/esquemas'

const FORMATOS = ['MP4', 'MOV', 'MKV', 'WebM', 'ProRes', 'HEVC', 'AV1', 'GIF', '4K']

export default function Inicio() {
  const f = (slug: string) => porSlug(slug)!

  return (
    <>
      <Intro />
      <section className="portada" aria-labelledby="titulo">
        <div className="luz luz--abajo" aria-hidden="true" />
        <div className="envoltura portada__contenido">
          <p className="portada__etiqueta">
            <span className="insignia insignia--holo">Gratis para Windows 10 y 11</span>
          </p>
          <h1 id="titulo" className="titular">
            {['Dale', 'vida', 'a', 'tus', 'ideas'].map((p, i) => (
              <Fragment key={p}>
                {i > 0 && ' '}
                <span className="palabra" style={{ '--i': i } as React.CSSProperties}>
                  {p}
                </span>
              </Fragment>
            ))}
          </h1>
          <p className="portada__entrada">
            Editor de video para cortar rápido y crear videos animados con piezas ya hechas.{' '}
            <strong>846 piezas y 26 plantillas</strong> para personalizar con tus textos, colores y logo.
          </p>
          <div className="portada__acciones">
            <BotonDescarga />
            <Link className="boton boton--borde" href="#demo">
              Pruébalo aquí
            </Link>
          </div>
          <div className="garantias">
            <span>
              <UserX aria-hidden="true" /> Sin cuenta
            </span>
            <span>
              <CloudOff aria-hidden="true" /> Sin nube
            </span>
            <span>
              <ShieldCheck aria-hidden="true" /> Tus originales nunca se tocan
            </span>
          </div>
        </div>
        <VentanaApp>
          <CapturaPortada />
        </VentanaApp>
      </section>

      <section className="franja" aria-label="Formatos de exportación">
        <div className="envoltura">
          <p className="franja__nota">Exporta en todos los formatos que necesitas</p>
          <div className="franja__fila">
            {FORMATOS.map((x) => (
              <span key={x}>{x}</span>
            ))}
          </div>
        </div>
      </section>

      <section id="demo" className="seccion" aria-labelledby="demo-titulo">
        <div className="luz luz--arriba" aria-hidden="true" />
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="demo-titulo" className="titulo-seccion titulo-seccion--centro">
              Mueve el cabezal y mira cómo cambia
            </h2>
            <p className="entrada entrada--centro">Escenas reales del visor de Prime Cut Pro, montadas en su timeline.</p>
          </div>
          <DemoTimeline />
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-label="Cifras">
        <div className="envoltura">
          <Cifras />
        </div>
      </section>

      <section id="funciones" className="seccion" aria-labelledby="funciones-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="funciones-titulo" className="titulo-seccion titulo-seccion--centro">
              Herramientas para cada video
            </h2>
            <p className="entrada entrada--centro">Lo común está a un clic y en español. Lo avanzado, cuando lo necesites.</p>
          </div>
          <Pestanas
            pestanas={[
              { nombre: 'Corta', panel: <PanelFuncion funcion={f('editor-de-video')} /> },
              { nombre: 'Anima', panel: <PanelFuncion funcion={f('motion-graphics')} /> },
              { nombre: 'Subtitula', panel: <PanelFuncion funcion={f('subtitulos-automaticos')} /> },
              { nombre: 'Publica', panel: <PanelFuncion funcion={f('exportar-video')} /> },
            ]}
          />
        </div>
      </section>

      <section id="agentes" className="seccion seccion--completa" aria-labelledby="agentes-titulo">
        <div className="luz luz--abajo" aria-hidden="true" />
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="agentes-titulo" className="titulo-seccion titulo-seccion--centro">
              Pon a la IA a editar para ti
            </h2>
            <p className="entrada entrada--centro">
              Abre la pantalla Agente, escribe el video que quieres y la IA lo monta con capas, textos y sonido. Lo revisa
              antes de entregarlo y tú lo retocas en el timeline.
            </p>
          </div>
          <div className="agente">
            <Agente />
            <div>
              <div className="filas filas--agentes">
                {agentes.map(({ nombre, Logo }) => (
                  <Link key={nombre} className="fila-enlace" href="/funciones/agentes-de-ia">
                    <span className="fila-enlace__marca">
                      <Logo className="logo-agente" aria-hidden="true" />
                      {nombre}
                    </span>
                    <ArrowRight aria-hidden="true" />
                  </Link>
                ))}
              </div>
              <p className="entrada" style={{ fontSize: 14 }}>
                Usa tu clave de Anthropic, OpenAI, Google y otros, o un modelo en tu equipo. Estos programas también se conectan por MCP. Todo se deshace con Ctrl+Z.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-labelledby="mas-titulo">
        <div className="envoltura">
          <Carrusel
            titulo={
              <h2 id="mas-titulo" className="titulo-seccion">
                Todo lo que trae
              </h2>
            }
          >
            {funciones.map((fn) => (
              <TarjetaFuncion key={fn.slug} funcion={fn} />
            ))}
          </Carrusel>
        </div>
      </section>

      <section id="promo" className="seccion" aria-labelledby="promo-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="promo-titulo" className="titulo-seccion titulo-seccion--centro">
              Prime Cut Pro en un minuto
            </h2>
            <p className="entrada entrada--centro">Esta promo está hecha entera en Prime Cut Pro, al ritmo de la música. Salta a la parte que te interese.</p>
          </div>
          <Promo />
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-labelledby="galeria-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="galeria-titulo" className="titulo-seccion titulo-seccion--centro">
              Descubre lo que puedes crear
            </h2>
            <p className="entrada entrada--centro">Cada escena sale tal cual del visor de la aplicación.</p>
          </div>
          <div className="galeria">
            {galeria.slice(0, 5).map((g) => (
              <figure key={g.captura}>
                <Image src={capturas[g.captura]} alt={g.alt} sizes="(min-width: 760px) 50vw, 100vw" placeholder="blur" />
                <figcaption className="insignia insignia--oscura">{g.nombre}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section id="descargar" className="seccion" aria-labelledby="descargar-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="descargar-titulo" className="titulo-seccion titulo-seccion--centro">
              Empieza hoy, gratis
            </h2>
            <p className="entrada entrada--centro">Todas las funciones, sin cuenta y sin suscripción. Elige el instalador que te va mejor.</p>
          </div>
          <Planes />
          <div className="banda" style={{ marginTop: 56 }}>
            <div>
              <strong>¿No sabes cuál elegir?</strong>
              <span>Si no sabes si tienes FFmpeg, el instalador completo lo trae todo.</span>
            </div>
            <Link className="boton boton--blanco" href="/descargar">
              Ver requisitos
            </Link>
          </div>
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-labelledby="pasos-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="pasos-titulo" className="titulo-seccion">
              De cero a tu primer video
            </h2>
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

      <section className="seccion seccion--completa" aria-labelledby="preguntas-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="preguntas-titulo" className="titulo-seccion titulo-seccion--centro">
              Preguntas frecuentes
            </h2>
          </div>
          <Preguntas lista={preguntas.slice(0, 6)} />
          <p className="planes__nota">
            <Link href="/preguntas">Ver todas las preguntas</Link>
          </p>
        </div>
      </section>

      <section className="seccion seccion--completa" aria-labelledby="cierre-titulo" style={{ background: 'var(--carbon)' }}>
        <div className="luz luz--abajo" aria-hidden="true" style={{ height: '60%' }} />
        <div className="envoltura cierre">
          <div>
            <p className="texto-holo" style={{ fontWeight: 600 }}>
              Versión 1.3.0
            </p>
            <h2 id="cierre-titulo" style={{ marginTop: 12 }}>
              Tu idea, en video. Hoy mismo.
            </h2>
            <p>Descarga, abre una plantilla y cambia los textos. O pídeselo al agente.</p>
            <BotonDescarga />
          </div>
          <div className="cierre__media">
            <Image src={capturas.escenaFormatos} alt="Escena con una foto de amigos y los formatos 16:9, 9:16, 1:1 y 4:5." sizes="(min-width: 900px) 640px, 92vw" placeholder="blur" />
            <div className="peticion" aria-hidden="true">
              <span className="peticion__texto">Pásalo a vertical para Reels</span>
              <span className="peticion__enviar">
                <ArrowRight />
              </span>
            </div>
          </div>
        </div>
      </section>

      <JsonLd datos={[aplicacion, videoPromo, faq(preguntas.slice(0, 6))]} />
    </>
  )
}
