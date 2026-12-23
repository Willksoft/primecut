/**
 * Cuando Windows o Chromium apagan la gráfica un momento (mucha carga, un controlador que se reinicia), los lienzos
 * vuelven vacíos y las imágenes guardadas también: sin olvidarlas, lo que se vuelve a pintar con ellas sale en negro.
 * Quien guarda dibujos hechos se apunta aquí y los olvida al volver.
 */
const olvidos = new Set<() => void>()
let cambios = 0

/** Sube cada vez que la gráfica se va o vuelve: si cambió mientras se hacía una imagen, esa imagen no es de fiar. */
export const cambiosDeGrafica = (): number => cambios

/** `olvidar` se llama cuando la gráfica ha vuelto. Devuelve cómo dejar de escuchar. */
export function alVolverGrafica(olvidar: () => void): () => void {
  olvidos.add(olvidar)
  return () => {
    olvidos.delete(olvidar)
  }
}

/** Se quiso pintar y la gráfica no estaba. No es un fallo del dibujo: se espera y se repite. */
export class SinGrafica extends Error {
  constructor() {
    super('La gráfica del equipo no responde. Cierra otros programas y vuelve a intentarlo.')
  }
}

/** Lo que falló a medias por quedarse sin gráfica: lo guardado no vale y lo que se estaba haciendo tampoco. */
export function darPorApagada(): void {
  cambios++
  for (const olvidar of olvidos) olvidar()
}

/** El error que toca cuando un sombreador no se monta: suyo, o de que la gráfica se fue mientras tanto. */
export const falloDeDibujo = (gl: { isContextLost(): boolean }, mensaje: string): Error => (gl.isContextLost() ? new SinGrafica() : new Error(mensaje))

/** Escucha a la gráfica a través de un lienzo 2D que esté en uso. Devuelve cómo dejar de escuchar. */
export function vigilarGrafica(lienzo: EventTarget): () => void {
  const seFue = () => {
    cambios++
  }
  const volvio = () => {
    cambios++
    for (const olvidar of olvidos) olvidar()
  }
  lienzo.addEventListener('contextlost', seFue)
  lienzo.addEventListener('contextrestored', volvio)
  return () => {
    lienzo.removeEventListener('contextlost', seFue)
    lienzo.removeEventListener('contextrestored', volvio)
  }
}
