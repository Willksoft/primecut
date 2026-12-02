/**
 * Recreación del reel Df0CJt9SN8Y (videos-instagram/Df0CJt9SN8Y.mp4), sin personas: los textos con su letra, fusión y entrada, las
 * escenas de fondo y las transiciones, en capas propias. Se genera con tools/instagram/Df0CJt9SN8Y.mjs.
 */
import data from './Df0CJt9SN8Y.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-Df0CJt9SN8Y',
  name: "Lanzar tu casa, no solo listarla",
  note: "9:16, 38 s: subtítulos cinéticos en blanco, rojo, naranja y azul con degradado, fuego, logotipo y cámara, tachado y transiciones de barrido, sin personas",
  poster: 5.2,
})
