/**
 * Recreación del reel DgEM1_9pbi1 (videos-instagram/DgEM1_9pbi1.mp4), sin personas: los textos con su letra, fusión y entrada, las
 * escenas de fondo y las transiciones, en capas propias. Se genera con tools/instagram/DgEM1_9pbi1.mjs.
 */
import data from './DgEM1_9pbi1.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-DgEM1_9pbi1',
  name: "Lima, dúplex frente al golf",
  note: "9:16, 64 s: textos finos y en negrita con didona, fusión sobre la imagen, entradas con desenfoque y transiciones de destello, sin personas",
  poster: 14.4,
})
