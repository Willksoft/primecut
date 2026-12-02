/**
 * Recreación del reel DfPekOWy-NO (videos-instagram/DfPekOWy-NO.mp4), sin personas: los textos con su letra, fusión y entrada, las
 * escenas de fondo y las transiciones, en capas propias. Se genera con tools/instagram/DfPekOWy-NO.mjs.
 */
import data from './DfPekOWy-NO.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-DfPekOWy-NO',
  name: "Compra de casa: mayúsculas con degradado",
  note: "9:16, 44 s: mayúsculas gruesas con degradado granate a morado y naranja, rojo oscuro, blanco con didona, verde fosforito, cápsulas de cristal, desenfoques totales y cierre con marco dorado, sin personas",
  poster: 12.3,
})
