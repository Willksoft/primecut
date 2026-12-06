import type { CSSProperties } from 'react'

const COLUMNAS = 11
const FILAS = 5

/** Píxeles de la capa de encima: cada uno trae su tono y su retraso para encenderse a su ritmo. */
const cuadritos = Array.from({ length: COLUMNAS * FILAS }, (_, i) => {
  const columna = i % COLUMNAS
  const fila = Math.floor(i / COLUMNAS)
  // Orden pseudoaleatorio estable (igual en servidor y cliente).
  const orden = (columna * 7 + fila * 13 + ((columna * fila) % 5)) % 17
  return {
    tono: columna * 26 + fila * 18,
    entrada: -(orden / 17) * 2.6,
  }
})

/** Etiqueta «PRO» del logo: fondo holográfico con una capa de píxeles animados encima. */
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
                '--entrada': `${c.entrada.toFixed(2)}s`,
              } as CSSProperties
            }
          />
        ))}
      </span>
      <span className="etiqueta-pro__texto">Pro</span>
    </span>
  )
}
