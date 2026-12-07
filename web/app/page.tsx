import { Fragment } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, CloudOff, Eye, Lock, MessageSquare, ShieldCheck, Undo2, UserX } from '@/components/glifos'
import { agentes } from '@/components/LogosAgentes'
import { PantallasAgente } from '@/components/PantallasAgente'
import { Animaciones } from '@/components/Animaciones'
import { Avanzado } from '@/components/Avanzado'
import { Modulos } from '@/components/Modulos'
import { Intro } from '@/components/Intro'
import { BotonDescarga } from '@/components/BotonDescarga'
import { PanelFuncion, Planes, Preguntas, TarjetaFuncion } from '@/components/Bloques'
import { Carrusel } from '@/components/Carrusel'
import { Cifras } from '@/components/Cifras'
import { Editor } from '@/components/demo/Editor'
import { JsonLd } from '@/components/JsonLd'
import { Pestanas } from '@/components/Pestanas'
import { VentanaApp } from '@/components/VentanaApp'
import { VideoPortada } from '@/components/VideoPortada'
import { capturas } from '@/lib/capturas'
import { funciones, pasos, porSlug, preguntas } from '@/lib/contenido'
import { aplicacion, faq } from '@/lib/esquemas'

/** Lo que hace el agente de la aplicación (agent/harness), contado en cuatro tarjetas. */
const PUNTOS_AGENTE = [
  {
    titulo: 'Tu modelo, tu clave',
    texto: 'Anthropic, OpenAI, Google, DeepSeek, OpenRouter, Groq, Mistral, xAI u OpenCode, o un modelo en tu equipo como Ollama. La clave se guarda cifrada en tu equipo.',
    Icono: Lock,
  },
  {
    titulo: 'Mira y revisa antes de entregar',
    texto: 'Solo lo da por terminado si, después del último cambio, miró los cuadros y pasó la revisión. Con un video de referencia, además lo compara.',
    Icono: Eye,
  },
  {
    titulo: 'Corrígelo mientras trabaja',
    texto: 'Lo que escribes mientras monta le llega como corrección. Si lo paras, entrega lo que lleva hecho.',
    Icono: MessageSquare,
  },
  {
    titulo: 'Tu proyecto, a salvo',
    texto: 'Trabaja en su propia carpeta o en una copia de tu proyecto. Lo suyo entra como un solo paso: «Deshacer lo del agente» o Ctrl+Z.',
    Icono: Undo2,
  },
]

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
            <strong>921 piezas y 58 plantillas</strong> para personalizar con tus textos, colores y logo.
          </p>
          <div className="portada__acciones">
            <BotonDescarga />
            <Link className="boton boton--borde" href="#demo">
              Pruébalo aquí
            </Link>
          </div>
          <div className="garantias">
            <span>
              <UserX className="glyph-holo" /> Sin cuenta
            </span>
            <span>
              <CloudOff className="glyph-holo" /> Sin nube
            </span>
            <span>
              <ShieldCheck className="glyph-holo" /> Tus originales nunca se tocan
            </span>
          </div>
        </div>
        <VentanaApp>
          <VideoPortada />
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

      <section id="modulos" className="seccion" aria-labelledby="modulos-titulo">
        <div className="luz luz--arriba" aria-hidden="true" />
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="modulos-titulo" className="titulo-seccion titulo-seccion--centro">
              Todo está en la barra de arriba
            </h2>
            <p className="entrada entrada--centro">
              Cada módulo es un panel con miles de piezas listas para usar. Así se ven, grabados de la aplicación.
            </p>
          </div>
          <Modulos />
        </div>
      </section>

      <section id="animaciones" className="seccion" aria-labelledby="animaciones-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="animaciones-titulo" className="titulo-seccion titulo-seccion--centro">
              Ponlas en tu video con un clic
            </h2>
            <p className="entrada entrada--centro">
              Algunas de las 921 piezas de Gráficos, sacadas cuadro a cuadro del visor. Cambias textos, colores, fotos y
              logo, y ya son tuyas.
            </p>
          </div>
          <Animaciones />
        </div>
      </section>

      <section id="demo" className="seccion" aria-labelledby="demo-titulo">
        <div className="luz luz--arriba" aria-hidden="true" />
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="demo-titulo" className="titulo-seccion titulo-seccion--centro">
              Mueve el cabezal y mira cómo cambia
            </h2>
            <p className="entrada entrada--centro">
              Dos plantillas de voz tal como están en la aplicación: cada escena es una pieza animada del catálogo, con sus
              textos, colores y velocidad. Pulsa una y mira sus ajustes.
            </p>
          </div>
          <Editor />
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
              { nombre: 'En 3D', panel: <PanelFuncion funcion={f('animacion-3d')} /> },
              { nombre: 'Subtitula', panel: <PanelFuncion funcion={f('subtitulos-automaticos')} /> },
              { nombre: 'Quita el fondo', panel: <PanelFuncion funcion={f('quitar-fondo')} /> },
              { nombre: 'Publica', panel: <PanelFuncion funcion={f('exportar-video')} /> },
            ]}
          />
        </div>
      </section>

      <section id="avanzado" className="seccion" aria-labelledby="avanzado-titulo">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="avanzado-titulo" className="titulo-seccion titulo-seccion--centro">
              Lo avanzado, en tu equipo
            </h2>
            <p className="entrada entrada--centro">
              Quitar el fondo, seguir lo que se mueve, 3D con cámaras, máscaras y animadores de texto. Todo funciona sin internet
              y sin suscripción.
            </p>
          </div>
          <Avanzado />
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
          <PantallasAgente />
          <div className="agente-puntos">
            {PUNTOS_AGENTE.map(({ titulo, texto, Icono }) => (
              <article key={titulo} className="tarjeta">
                <Icono className="glyph-holo" aria-hidden="true" />
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </article>
            ))}
          </div>
          <div className="agente-otros">
            <div>
              <h3>¿Ya usas otro agente?</h3>
              <p>
                Claude Code, Codex, Gemini, Cursor y los demás manejan Prime Cut Pro por MCP o por la consola que trae, con
                las mismas herramientas que la pantalla Agente. Se encienden y se apagan desde «Otros programas».
              </p>
            </div>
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

      <JsonLd datos={[aplicacion, faq(preguntas.slice(0, 6))]} />
    </>
  )
}
