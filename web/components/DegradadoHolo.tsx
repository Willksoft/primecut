/**
 * El degradado holográfico de los iconos, definido una vez para toda la página. Va en el espacio de la rejilla
 * de 24 de los iconos, así que cada icono lo pinta entero aunque sea una sola raya. `holo-trazo-vivo` gira
 * despacio; con movimiento reducido se usa el quieto.
 */
/** Los tonos de `--holo`, más saturados: en un trazo de dos píxeles los pasteles se pierden. */
const COLORES = ['#a98bff', '#5fd3ff', '#6effc8', '#ffd76a', '#ff86d6', '#9d7bff']

function Paradas() {
  return COLORES.map((c, i) => <stop key={c} offset={i / (COLORES.length - 1)} stopColor={c} />)
}

export function DegradadoHolo() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}>
      <defs>
        <linearGradient id="holo-trazo" gradientUnits="userSpaceOnUse" x1="3" y1="3" x2="21" y2="21">
          <Paradas />
        </linearGradient>
        <linearGradient id="holo-trazo-vivo" gradientUnits="userSpaceOnUse" x1="3" y1="3" x2="21" y2="21">
          <Paradas />
          <animateTransform attributeName="gradientTransform" type="rotate" from="0 12 12" to="360 12 12" dur="6s" repeatCount="indefinite" />
        </linearGradient>
      </defs>
    </svg>
  )
}
