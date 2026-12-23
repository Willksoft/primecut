/**
 * Qué cuadros ya guardados de una exportación hay que volver a pintar. El aviso de que la gráfica se apagó llega un poco
 * después de apagarse: lo guardado justo antes puede haber salido negro aunque entonces pareciera bien.
 */

/** Cuántos cuadros anteriores al aviso se repiten. */
export const ANTES_DEL_AVISO = 12
/** Un tramo negro más largo que esto (medio segundo a 60 por segundo) es del montaje, no un parpadeo. */
const PARPADEO = 30

/**
 * Los tramos negros cortos con imagen a los dos lados. `pesos`: lo que ocupa cada cuadro; `negro`: lo que ocupa uno
 * negro del todo. Si el negro era del montaje, repetirlo da lo mismo.
 */
export function parpadeos(pesos: readonly number[], negro: number): number[] {
  const hechos: number[] = []
  for (let i = 0; i < pesos.length; i++) {
    if (pesos[i] > negro) continue
    let fin = i
    while (fin < pesos.length && pesos[fin] <= negro) fin++
    if (i > 0 && fin < pesos.length && fin - i <= PARPADEO) for (let k = i; k < fin; k++) hechos.push(k)
    i = fin
  }
  return hechos
}
