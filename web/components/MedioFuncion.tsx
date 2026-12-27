import type { CSSProperties } from 'react'
import type { Medio } from '@/lib/medios'
import { ClipVisible } from './ClipVisible'

/**
 * El clip de una función, con el tamaño de su imagen reservado para que la página no salte al cargarlo.
 * Los clips más altos que anchos (paneles de la aplicación) no se estiran: van centrados y con tope de alto.
 */
export function MedioFuncion({ medio, alt, tope = 720, primero }: { medio: Medio; alt: string; tope?: number; primero?: boolean }) {
  const proporcion = medio.ancho / medio.alto
  const estrecho = medio.alto > medio.ancho
  return (
    <div
      className={estrecho ? 'medio-video medio-video--estrecho' : 'medio-video'}
      style={{ '--proporcion': proporcion.toFixed(4), '--tope': `${tope}px` } as CSSProperties}
    >
      <ClipVisible src={medio.src} poster={medio.poster} alt={alt} className="medio-video__clip" primero={primero} />
    </div>
  )
}
