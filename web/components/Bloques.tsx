/** Piezas de página, casi todas sin JavaScript (el panel de agentes usa el componente animado). */
import Image, { getImageProps } from 'next/image'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Check, Download, PackageOpen, Plus } from '@/components/glifos'
import { Agente } from './Agente'
import { BotonDescarga } from './BotonDescarga'
import { capturas } from '@/lib/capturas'
import { incluye, preguntas as todas, type Funcion } from '@/lib/contenido'
import { iconoFuncion } from '@/lib/iconos'
import { hayDescarga, sitio } from '@/lib/sitio'

export function Checks({ lista, blanco = false }: { lista: string[]; blanco?: boolean }) {
  return (
    <ul className={blanco ? 'checks checks--blanco' : 'checks'}>
      {lista.map((t) => (
        <li key={t}>
          <Check className="glyph-holo" />
          {t}
        </li>
      ))}
    </ul>
  )
}

/** Captura de la portada: en móvil se usa el recorte del visor y el timeline. */
export function CapturaPortada() {
  const alt = 'Prime Cut Pro con un proyecto abierto: el catálogo de gráficos, una pieza animada en el visor y el timeline con sus pistas.'
  const comun = { alt, sizes: '(min-width: 1280px) 1200px, 100vw', quality: 85 }
  const {
    props: { srcSet: movil },
  } = getImageProps({ ...comun, src: capturas.interfazMovil, sizes: '100vw' })
  const { props } = getImageProps({ ...comun, src: capturas.interfaz, loading: 'eager', fetchPriority: 'high' })
  return (
    <picture>
      <source media="(max-width: 640px)" srcSet={movil} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- el alt llega en props */}
      <img {...props} />
    </picture>
  )
}

export function PanelFuncion({
  funcion,
  titulo = 'h3',
  invertido = false,
}: {
  funcion: Funcion
  titulo?: 'h2' | 'h3'
  invertido?: boolean
}) {
  const Titulo = titulo
  return (
    <div className={invertido ? 'panel-funcion panel-funcion--invertido' : 'panel-funcion'}>
      {funcion.slug === 'agentes-de-ia' ? (
        <Agente />
      ) : (
        <div className={funcion.oscura ? 'panel-funcion__media panel-funcion__media--oscura' : 'panel-funcion__media'}>
          <Image src={capturas[funcion.captura]} alt={funcion.alt} sizes="(min-width: 900px) 680px, 92vw" placeholder="blur" />
        </div>
      )}
      <div>
        <Titulo>{funcion.titulo}</Titulo>
        <p>{funcion.resumen}</p>
        <Checks lista={funcion.puntos} />
        <div className="filas">
          <Link className="fila-enlace" href={`/funciones/${funcion.slug}`}>
            Más sobre {funcion.nombre.toLowerCase()}
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  )
}

export function TarjetaFuncion({ funcion }: { funcion: Funcion }) {
  const Icono = iconoFuncion[funcion.slug]
  return (
    <Link className="tarjeta-enlace" href={`/funciones/${funcion.slug}`}>
      <span className="tarjeta-enlace__arriba">
        <span className="icono-caja" aria-hidden="true">
          <Icono className="glyph-holo" />
        </span>
        <ArrowUpRight aria-hidden="true" />
      </span>
      <h3>{funcion.nombre}</h3>
      <p>{funcion.seoDescripcion}</p>
    </Link>
  )
}

export function Preguntas({ lista = todas }: { lista?: typeof todas }) {
  return (
    <div className="preguntas">
      {lista.map(({ p, r }) => (
        <details key={p}>
          <summary>
            {p}
            <Plus aria-hidden="true" />
          </summary>
          <p>{r}</p>
        </details>
      ))}
    </div>
  )
}

/** Las dos maneras de instalar, como tarjetas de plan. */
export function Planes() {
  return (
    <>
      <div className="planes">
        <div className="tarjeta plan">
          <h3>
            <Download aria-hidden="true" /> Instalador
          </h3>
          <p className="plan__descripcion">Para equipos que ya tienen FFmpeg instalado. Descarga ligera.</p>
          <p className="plan__precio">
            Gratis <small>para siempre</small>
          </p>
          <BotonDescarga variante="borde" ancho>
            Descargar instalador
          </BotonDescarga>
          <p className="plan__letra">Versión {sitio.version}. Sin cuenta ni suscripción. Instala solo para tu usuario, sin permisos de administrador.</p>
          <div className="plan__division" />
          <p className="plan__subtitulo">Incluye:</p>
          <Checks lista={incluye} blanco />
          <div className="plan__division" />
          <p className="plan__subtitulo">Necesitas:</p>
          <Checks lista={['FFmpeg instalado', sitio.sistemas, 'WebView2 (viene con Windows 11)']} />
        </div>

        <div className="tarjeta tarjeta--destacada plan">
          <span className="plan__insignia insignia insignia--solida">Recomendado</span>
          <h3>
            <PackageOpen aria-hidden="true" /> Instalador completo
          </h3>
          <p className="plan__descripcion">Lleva FFmpeg dentro. Para cualquier equipo, sin instalar nada más.</p>
          <p className="plan__precio">
            Gratis <small>para siempre</small>
          </p>
          <BotonDescarga variante="holo" completa ancho>
            Descargar completo ({sitio.tamanoCompleto})
          </BotonDescarga>
          <p className="plan__letra">Versión {sitio.version}. Mismo programa, con FFmpeg dentro. Ocupa unos {sitio.tamanoCompleto}.</p>
          <div className="plan__division" />
          <p className="plan__subtitulo">Incluye:</p>
          <Checks lista={incluye} blanco />
          <div className="plan__division" />
          <p className="plan__subtitulo">Necesitas:</p>
          <Checks lista={[sitio.sistemas, 'WebView2 (viene con Windows 11)', 'Nada más']} />
        </div>
      </div>
      {!hayDescarga && (
        <p className="aviso" role="status" style={{ maxWidth: 852, marginInline: 'auto' }}>
          Los enlaces de descarga estarán aquí muy pronto.
        </p>
      )}
      <p className="planes__nota">
        FFmpeg es software libre con licencia GPL. Más información en <a href="https://ffmpeg.org">ffmpeg.org</a>.
      </p>
    </>
  )
}
