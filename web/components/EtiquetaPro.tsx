import type { CSSProperties } from 'react'

const COLUMNAS = 11
const FILAS = 5

/** Píxeles de la capa de encima: el retraso crece en diagonal para que el brillo pase como un barrido. */
const cuadritos = Array.from({ length: COLUMNAS * FILAS }, (_, i) => {
  const columna = i % COLUMNAS
  const fila = Math.floor(i / COLUMNAS)
  return {
    tono: 200 + columna * 16 + fila * 22,
    retraso: columna * 0.06 + (FILAS - 1 - fila) * 0.035,
  }
})

/** Etiqueta «PRO» del logo: fondo holográfico con un barrido de píxeles brillantes encima. */
export function EtiquetaPro() {
  return (
    <span className="etiqueta-pro">
      <span className="etiqueta-pro__pixeles" aria-hidden="true">
        {cuadritos.map((c, i) => (
          <i
            key={i}
            style={
              {
                '--tono': c.tono,
                '--retraso': `${c.retraso.toFixed(3)}s`,
              } as CSSProperties
            }
          />
        ))}
      </span>
      <span className="etiqueta-pro__texto">Pro</span>
    </span>
  )
}
