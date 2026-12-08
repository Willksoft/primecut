/** Piezas de página, casi todas sin JavaScript (el panel de agentes usa el componente animado). */
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Check, Download, PackageOpen, Plus } from '@/components/glifos'
import { BotonDescarga } from './BotonDescarga'
import { OtrosSistemas } from './OtrosSistemas'
import { medioDe } from '@/lib/medios'
import { MedioFuncion } from './MedioFuncion'
import type { Funcion } from '@/lib/contenido'
import { contenido } from '@/lib/datos'
import { iconoFuncion } from '@/lib/iconos'
import type { Idioma } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { hayDescarga, sitio, sitioDe } from '@/lib/sitio'
import { paginas } from '@/lib/textos/paginas'
import { portada } from '@/lib/textos/portada'

/** `lang` no se usa (no tiene textos propios): se admite para que todas las piezas de la página se llamen igual. */
export function Checks({ lista, blanco = false }: { lista: string[]; blanco?: boolean; lang?: Idioma }) {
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

export function PanelFuncion({
  lang,
  funcion,
  titulo = 'h3',
  invertido = false,
}: {
  lang: Idioma
  funcion: Funcion
  titulo?: 'h2' | 'h3'
  invertido?: boolean
}) {
  const Titulo = titulo
  // «Más sobre …»: el nombre va en minúscula, salvo siglas como «AI agents» o «3D…».
  const nombre = /^[A-Z][A-Z0-9]/.test(funcion.nombre) ? funcion.nombre : funcion.nombre.charAt(0).toLowerCase() + funcion.nombre.slice(1)
  return (
    <div className={invertido ? 'panel-funcion panel-funcion--invertido' : 'panel-funcion'}>
      <div className={funcion.oscura ? 'panel-funcion__media panel-funcion__media--oscura' : 'panel-funcion__media'}>
        <MedioFuncion medio={medioDe(funcion.slug)} alt={funcion.alt} tope={480} />
      </div>
      <div>
        <Titulo>{funcion.titulo}</Titulo>
        <p>{funcion.resumen}</p>
        <Checks lista={funcion.puntos} />
        <div className="filas">
          <Link className="fila-enlace" href={ruta(lang, `/funciones/${funcion.slug}`)}>
            {portada[lang].bloques.masSobre(nombre)}
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  )
}

export function TarjetaFuncion({ lang, funcion }: { lang: Idioma; funcion: Funcion }) {
  const Icono = iconoFuncion[funcion.slug]
  return (
    <Link className="tarjeta-enlace" href={ruta(lang, `/funciones/${funcion.slug}`)}>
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

export function Preguntas({ lang, lista }: { lang: Idioma; lista?: { p: string; r: string }[] }) {
  const items = lista ?? contenido(lang).preguntas
  return (
    <div className="preguntas">
      {items.map(({ p, r }) => (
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
export function Planes({ lang }: { lang: Idioma }) {
  const x = portada[lang].bloques
  const web = sitioDe(lang)
  return (
    <>
      <div className="planes">
        <div className="tarjeta plan">
          <h3>
            <Download aria-hidden="true" /> {x.instalador}
          </h3>
          <p className="plan__descripcion">{x.instaladorTexto}</p>
          <p className="plan__precio">
            {x.gratis} <small>{x.paraSiempre}</small>
          </p>
          <BotonDescarga lang={lang} variante="borde" completa={false} ancho>
            {x.descargarInstalador}
          </BotonDescarga>
          <p className="plan__letra">{x.version(sitio.version)}</p>
          <div className="plan__division" />
          <p className="plan__subtitulo">{x.necesitas}</p>
          <Checks lista={[x.ffmpegInstalado, web.sistemas, x.webview]} />
        </div>

        <div className="tarjeta tarjeta--destacada plan">
          <span className="plan__insignia insignia insignia--solida">{x.recomendado}</span>
          <h3>
            <PackageOpen aria-hidden="true" /> {x.completo}
          </h3>
          <p className="plan__descripcion">{x.completoTexto}</p>
          <p className="plan__precio">
            {x.gratis} <small>{x.paraSiempre}</small>
          </p>
          <BotonDescarga lang={lang} variante="holo" completa ancho>
            {x.descargarCompleto(web.tamanoCompleto)}
          </BotonDescarga>
          <p className="plan__letra">{x.versionCompleto(sitio.version)}</p>
          <div className="plan__division" />
          <p className="plan__subtitulo">{x.necesitas}</p>
          <Checks lista={[web.sistemas, x.webview, x.nadaMas]} />
        </div>
      </div>
      {!hayDescarga && (
        <p className="aviso" role="status" style={{ maxWidth: 852, marginInline: 'auto' }}>
          {x.pronto}
        </p>
      )}
      <p className="planes__nota">
        {x.ffmpegNota} <a href="https://ffmpeg.org">ffmpeg.org</a>.
      </p>
      <p className="planes__nota">{paginas[lang].descargar.sinFirmar}</p>
      <OtrosSistemas lang={lang} />
    </>
  )
}
