import type { CSSProperties } from 'react'

const COLUMNAS = 11
const FILAS = 5

/** Cuadritos del fondo: cada uno trae su tono y su retraso para que el fondo se arme como un mosaico. */
const cuadritos = Array.from({ length: COLUMNAS * FILAS }, (_, i) => {
  const columna = i % COLUMNAS
  const fila = Math.floor(i / COLUMNAS)
  // Orden pseudoaleatorio estable (igual en servidor y cliente).
  const orden = (columna * 7 + fila * 13 + ((columna * fila) % 5)) % 17
  return {
    tono: columna * 26 + fila * 18,
    entrada: 0.25 + (orden / 17) * 0.7,
    ola: 2.2 + (columna + fila) * 0.045,
  }
})

/** Etiqueta «PRO» del logo: fondo holográfico formado por cuadritos. */
export function EtiquetaPro() {
  return (
    <span className="etiqueta-pro">
      <span className="etiqueta-pro__fondo" aria-hidden="true">
        {cuadritos.map((c, i) => (
          <i
            key={i}
            style={
              {
                '--tono': c.tono,
                '--entrada': `${c.entrada.toFixed(2)}s`,
                '--ola': `${c.ola.toFixed(2)}s`,
              } as CSSProperties
            }
          />
        ))}
      </span>
      <span className="etiqueta-pro__texto">Pro</span>
    </span>
  )
}
