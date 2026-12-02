/**
 * Recreación del reel DdkOWmphatA (videos-instagram/DdkOWmphatA.mp4), sin personas: los textos con su letra, fusión y entrada, las
 * escenas de fondo y las transiciones, en capas propias. Se genera con tools/instagram/DdkOWmphatA.mjs.
 */
import data from './DdkOWmphatA.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-DdkOWmphatA',
  name: "Agencia de video: subtítulos con palabras clave",
  note: "9:16, 27 s: subtítulos de sans geométrica con palabras clave rojas, lima y plateadas, tachado, llamada de cristal, collage en blanco y negro y desenfoques, sin personas",
  poster: 13.2,
})
