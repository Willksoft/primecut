/**
 * Recreación del reel DfaHdixTWUY (videos-instagram/DfaHdixTWUY.mp4), sin personas: los textos con su letra, fusión y entrada, las
 * escenas de fondo y las transiciones, en capas propias. Se genera con tools/instagram/DfaHdixTWUY.mjs.
 */
import data from './DfaHdixTWUY.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-DfaHdixTWUY',
  name: "Casas de lujo con palabras enormes",
  note: "9:16, 38 s: palabras gigantes con fusión diferencia, cursivas finas, manuscrita lila, plateado, verde altísimo y «2023» lavanda, con barridos y destellos, sin personas",
  poster: 2.3,
})
