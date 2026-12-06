/**
 * Recreación en capas del reel DfRvOf2BdO5 (videos-instagram/DfRvOf2BdO5.mp4): textos con su letra y su entrada, tarjetas,
 * fondos, cámara y transiciones, todo editable. Se genera con tools/instagram/DfRvOf2BdO5.mjs.
 */
import data from './DfRvOf2BdO5.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-DfRvOf2BdO5',
  name: "Que el trabajo fluya",
  note: "Anuncio de interfaz: tarjetas que vuelan con la cámara, mensajes que se escriben, agentes que se asignan y cierre con el logo.",
  poster: 13,
  original: "Que el trabajo fluya",
})
