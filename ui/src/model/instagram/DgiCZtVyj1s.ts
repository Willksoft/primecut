/**
 * Recreación en capas del reel DgiCZtVyj1s (videos-instagram/DgiCZtVyj1s.mp4): textos con su letra y su entrada, tarjetas,
 * fondos, cámara y transiciones, todo editable. Se genera con tools/instagram/DgiCZtVyj1s.mjs.
 */
import data from './DgiCZtVyj1s.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-DgiCZtVyj1s',
  name: "Atención",
  note: "Ensayo de motion editorial: palabras que se enfocan, índice que se monta, subasta de la atención, web de anuncios, contador y cita final.",
  poster: 3.6,
  original: "Atención",
  measured: true,
})
