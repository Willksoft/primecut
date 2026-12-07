/**
 * La marca en la interfaz, la misma de la web: el isotipo de seis pétalos (ui/src/marca.ts), el nombre con su
 * etiqueta «Pro» y los degradados holográficos de los iconos. Los estilos van en styles/31-marca.css.
 */
import type { CSSProperties } from 'react'
import { EN_FICHA, TONOS_ICONO, TRAZO_LOGO, VISTA_LOGO } from '../marca'

/**
 * El isotipo, del color del texto (como en la cabecera de la web); `size` es su alto. Con `ficha`, en blanco sobre
 * su ficha negra, como el icono de la aplicación.
 */
export function Logo({ size, ficha = false, className }: { size: number; ficha?: boolean; className?: string }) {
  if (ficha)
    return (
      <svg className={className} width={size} height={size} viewBox="0 0 260 260" aria-hidden>
        <rect x="3" y="3" width="254" height="254" rx={EN_FICHA.radio} fill="#000" stroke="#fff" strokeOpacity="0.16" strokeWidth="6" />
        <path transform={`translate(${EN_FICHA.x} ${EN_FICHA.y}) scale(${EN_FICHA.escala})`} fill="#fff" d={TRAZO_LOGO} />
      </svg>
    )
  return (
    <svg
      className={['logo', className].filter(Boolean).join(' ')}
      width={Math.round(((size * VISTA_LOGO.ancho) / VISTA_LOGO.alto) * 10) / 10}
      height={size}
      viewBox={`0 0 ${VISTA_LOGO.ancho} ${VISTA_LOGO.alto}`}
      aria-hidden
    >
      <path fill="currentColor" d={TRAZO_LOGO} />
    </svg>
  )
}

/** Los cuadritos de la etiqueta: el retraso crece en diagonal para que el brillo pase como un barrido. */
const CUADRITOS = Array.from({ length: 11 * 5 }, (_, i) => {
  const columna = i % 11
  const fila = Math.floor(i / 11)
  return { '--tono': 200 + columna * 16 + fila * 22, '--retraso': `${(columna * 0.06 + (4 - fila) * 0.035).toFixed(3)}s` } as CSSProperties
})

/** La etiqueta «Pro» del logo: fondo holográfico con un barrido de píxeles brillantes encima. */
export function EtiquetaPro() {
  return (
    <span className="etiqueta-pro">
      <span className="etiqueta-pro-pixeles" aria-hidden>
        {CUADRITOS.map((estilo, i) => (
          <i key={i} style={estilo} />
        ))}
      </span>
      <span className="etiqueta-pro-texto">Pro</span>
    </span>
  )
}

/** El logo con su nombre, como en la cabecera de la web: el isotipo, «PrimeCut» y la etiqueta «Pro». */
export function Marca({ size = 22 }: { size?: number }) {
  return (
    <span className="marca">
      <Logo size={size} />
      <span className="marca-texto">
        PrimeCut <EtiquetaPro />
      </span>
    </span>
  )
}

/**
 * Los degradados de la marca, una sola vez para toda la aplicación (App.tsx). `holo-trazo` va en la rejilla de 24
 * de los iconos, así que cada icono lo pinta entero aunque sea una sola raya; `holo-relleno` va sobre la caja de lo
 * que lo usa (el isotipo grande). Los `-vivo` giran despacio y solo se usan sin movimiento reducido. Cada tono
 * cambia con el tema: más hondo en claro para que se lea sobre blanco.
 */
export function DegradadoHolo() {
  const paradas = TONOS_ICONO.map(([claro, oscuro], i) => (
    <stop key={claro} offset={i / (TONOS_ICONO.length - 1)} style={{ stopColor: `light-dark(${claro}, ${oscuro})` }} />
  ))
  return (
    <svg className="degradado-holo" width="0" height="0" aria-hidden focusable="false">
      <defs>
        <linearGradient id="holo-trazo" gradientUnits="userSpaceOnUse" x1="3" y1="3" x2="21" y2="21">
          {paradas}
        </linearGradient>
        <linearGradient id="holo-trazo-vivo" gradientUnits="userSpaceOnUse" x1="3" y1="3" x2="21" y2="21">
          {paradas}
          <animateTransform attributeName="gradientTransform" type="rotate" from="0 12 12" to="360 12 12" dur="6s" repeatCount="indefinite" />
        </linearGradient>
        <linearGradient id="holo-relleno" x1="0" y1="0" x2="1" y2="1">
          {paradas}
        </linearGradient>
        <linearGradient id="holo-relleno-vivo" x1="0" y1="0" x2="1" y2="1">
          {paradas}
          <animateTransform attributeName="gradientTransform" type="rotate" from="0 0.5 0.5" to="360 0.5 0.5" dur="9s" repeatCount="indefinite" />
        </linearGradient>
      </defs>
    </svg>
  )
}
