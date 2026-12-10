/**
 * Al exportar se dibujan muchos lienzos del tamaño del video y cada uno vive un solo cuadro. Su memoria es de la tarjeta
 * gráfica y Chromium no la cuenta al decidir cuándo limpiar: se acumulaban varios GB (más en 4K) y, en un equipo con
 * poca memoria, la ventana se caía a mitad. La aplicación arranca la ventana con «--expose-gc» y aquí se limpia cada poco.
 */
type Collect = (options?: { execution: 'async' }) => unknown

const EVERY = 500
let last = 0

/** Suelta ya un lienzo de paso que nadie va a volver a mirar (`kept`: el que salió de él, por si es el mismo). */
export function drop(canvas: OffscreenCanvas, kept?: OffscreenCanvas): void {
  if (canvas === kept) return
  canvas.width = 0
  canvas.height = 0
}

/** Suelta lo que ya no se usa, como mucho dos veces por segundo. Donde no se puede (un navegador normal), no hace nada. */
export async function tidy(): Promise<void> {
  const collect = (globalThis as { gc?: Collect }).gc
  if (!collect || performance.now() - last < EVERY) return
  await collect({ execution: 'async' })
  last = performance.now()
}