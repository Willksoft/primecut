/** Lo que basta saber de un pintor WebGL para ver si su contexto sigue encendido. */
export interface ConContexto {
  readonly gl: { isContextLost(): boolean }
}

/**
 * El pintor guardado, o uno nuevo si el navegador apagó el suyo. Chromium deja unos 16 contextos WebGL a la vez y, al
 * pasarse (varias capas HTML con WebGL, por ejemplo), apaga el más antiguo: sin rehacerlo, todo lo que pasa por él
 * sale en negro hasta cerrar la aplicación.
 */
export function encendido<T extends ConContexto>(guardado: T | null | undefined, nuevo: () => T): T {
  return guardado && !guardado.gl.isContextLost() ? guardado : nuevo()
}
