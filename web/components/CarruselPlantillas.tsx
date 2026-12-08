import type { Idioma } from '@/lib/i18n'
import { clip, plantillas, portada, titulo, type PlantillaClip } from '@/lib/plantillas'
import { secciones } from '@/lib/textos/secciones'
import { ClipVisible } from './ClipVisible'
import './secciones.css'

/** Píxeles por segundo con los que corre una fila: lo bastante despacio para ver cada plantilla. */
const VELOCIDAD = 38
/** Ancho aproximado de una tarjeta más su hueco, para calcular cuánto tarda en dar la vuelta. */
const ANCHO_MEDIO = 250

function Fila({ lang, lista, inversa }: { lang: Idioma; lista: PlantillaClip[]; inversa?: boolean }) {
  const x = secciones[lang].plantillas
  const duracion = Math.round((lista.length * ANCHO_MEDIO) / VELOCIDAD)
  // La lista va dos veces seguidas: al llegar a la mitad vuelve al principio sin que se note el salto.
  return (
    <div className={inversa ? 'carrusel__fila carrusel__fila--inversa' : 'carrusel__fila'} style={{ '--duracion': `${duracion}s` } as React.CSSProperties}>
      {[false, true].map((copia) => (
        <ul key={String(copia)} className="carrusel__pista" aria-hidden={copia || undefined}>
          {lista.map((p) => (
            <li key={p.slug} className="carrusel__tarjeta" style={{ '--proporcion': p.ancho / p.alto } as React.CSSProperties}>
              <ClipVisible src={clip(p)} poster={portada(p)} alt={copia ? '' : x.video(titulo(p))} className="carrusel__video" />
              <span className="carrusel__nombre">{titulo(p)}</span>
              <small className="carrusel__datos">
                {p.formato} · {x.piezas(p.piezas)}
              </small>
            </li>
          ))}
        </ul>
      ))}
    </div>
  )
}

/**
 * Las plantillas de la aplicación pasando en bucle, en dos filas que van en sentidos contrarios. Cada tarjeta es un
 * clip de la plantilla de verdad; solo se descargan y se reproducen los que están a la vista.
 */
export function CarruselPlantillas({ lang }: { lang: Idioma }) {
  const x = secciones[lang].plantillas
  const arriba = plantillas.filter((_, i) => i % 2 === 0)
  const abajo = plantillas.filter((_, i) => i % 2 === 1)
  return (
    <div className="carrusel" role="group" aria-label={x.region(plantillas.length)}>
      <Fila lang={lang} lista={arriba} />
      <Fila lang={lang} lista={abajo} inversa />
    </div>
  )
}
