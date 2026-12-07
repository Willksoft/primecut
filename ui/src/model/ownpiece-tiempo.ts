/**
 * Valores en el tiempo para las piezas propias: «segundo:valor» separados por espacios (por ejemplo «0:0.3 1.5:1
 * 2:0.8»), con más columnas si hacen falta («segundo:radio:desenfoque»). Con un `ajusteTexto` y `enTiempo`, la persona
 * cambia una animación entera desde el inspector y cada pieza no repite su propio lector (antes cada una traía el suyo).
 */

export type CurvaTiempo = 'lineal' | 'mantener' | 'suave'
export const CURVAS_TIEMPO: readonly CurvaTiempo[] = ['lineal', 'mantener', 'suave']

const finito = (v: number) => Number.isFinite(v)

/** Las claves de un texto «s:v[:v2…]», en orden de tiempo: listas de números con el segundo primero. Lo que no se entiende se salta. */
export function clavesDeTexto(texto: string): number[][] {
  const claves: number[][] = []
  for (const trozo of texto.split(/[\s;]+/)) {
    // También vale «0:1, 2:3»: la coma de detrás de cada clave sobra.
    const limpio = trozo.replace(/,+$/, '')
    if (!limpio.includes(':')) continue
    const numeros = limpio.split(':').map((v) => (v.trim() === '' ? Number.NaN : Number(v)))
    if (numeros.length >= 2 && finito(numeros[0]) && numeros.slice(1).some(finito)) claves.push(numeros)
  }
  // Ordenar es estable: dos claves en el mismo segundo quedan como venían (un salto).
  return claves.sort((a, b) => a[0] - b[0])
}

/**
 * El valor de la columna `columna` (1, el primero después del segundo) en el segundo `t`. Antes de la primera clave, el
 * de la primera; después de la última, el de la última. Entre dos: en línea recta («lineal»), quieto hasta la siguiente
 * («mantener», para animaciones a pocos cuadros por segundo) o con entrada y salida suaves («suave»). Sin claves con esa
 * columna, `defecto`.
 */
export function valorEnTiempo(claves: readonly (readonly number[])[], t: number, columna = 1, defecto = 0, curva: CurvaTiempo = 'lineal'): number {
  const usa = claves.filter((c) => c.length > columna && finito(c[0]) && finito(c[columna]))
  if (!usa.length) return defecto
  if (t <= usa[0][0]) return usa[0][columna]
  for (let i = 1; i < usa.length; i++) {
    const b = usa[i]
    if (t >= b[0]) continue
    const a = usa[i - 1]
    if (curva === 'mantener') return a[columna]
    const tramo = b[0] - a[0]
    const k = tramo > 0 ? (t - a[0]) / tramo : 1
    return a[columna] + (b[columna] - a[columna]) * (curva === 'suave' ? k * k * (3 - 2 * k) : k)
  }
  return usa[usa.length - 1][columna]
}
