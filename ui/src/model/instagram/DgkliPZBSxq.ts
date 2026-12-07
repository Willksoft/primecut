/**
 * Recreación en capas del reel DgkliPZBSxq (videos-instagram/DgkliPZBSxq.mp4): textos con su letra y su entrada, tarjetas,
 * fondos, cámara y transiciones, todo editable. Se genera con tools/instagram/DgkliPZBSxq.mjs.
 */
import data from './DgkliPZBSxq.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-DgkliPZBSxq',
  name: "Having an idea",
  note: "Frase que sube palabra a palabra, flor negra que se abre en un túnel de flores de luz, signo de cristal, texto que se escribe y logotipo.",
  poster: 1,
  original: "Having an idea",
  measured: true,
})
