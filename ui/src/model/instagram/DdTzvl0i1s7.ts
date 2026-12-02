/**
 * Recreación del reel DdTzvl0i1s7 (videos-instagram/DdTzvl0i1s7.mp4), sin personas: los textos con su letra, fusión y entrada, las
 * escenas de fondo y las transiciones, en capas propias. Se genera con tools/instagram/DdTzvl0i1s7.mjs.
 */
import data from './DdTzvl0i1s7.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-DdTzvl0i1s7',
  name: "Calendarios y mastermind: subtítulos en cursiva",
  note: "9:16, 27 s: leyenda estrecha con cuenta atrás, cursivas gruesas con didona, palabras de lado, calendario de cristal morado y teléfono, y zoom desenfocado, sin personas",
  poster: 18.4,
})
