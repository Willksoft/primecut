/**
 * Recreación del video de referencia Dd6m4prRhD8 (videos-instagram/Dd6m4prRhD8.mp4): anuncio apaisado de una herramienta
 * que crea aplicaciones a partir de una frase («Forja44» aquí; la marca original se cambió por una genérica). Hecha con las
 * herramientas de los agentes (capas propias) y guardada como JSON junto a este archivo. El audio original va aparte.
 */
import data from './Dd6m4prRhD8.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-Dd6m4prRhD8',
  name: 'De una idea a Forja44',
  note: 'Apaisado, 50 s: «From an idea», tarjetas de interfaz, cuadros de escribir, aplicaciones que se construyen (piano, armario, brazo robótico, envíos) y cierre naranja, en capas con su audio original',
  poster: 11.5,
  original: 'De una idea a Forja44',
})
