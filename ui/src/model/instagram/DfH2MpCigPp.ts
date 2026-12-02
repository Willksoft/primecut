/**
 * Recreación del reel DfH2MpCigPp (videos-instagram/DfH2MpCigPp.mp4), sin personas: los textos con su letra, fusión y entrada, las
 * escenas de fondo y las transiciones, en capas propias. Se genera con tools/instagram/DfH2MpCigPp.mjs.
 */
import data from './DfH2MpCigPp.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-DfH2MpCigPp',
  name: "Marketing con vídeo: subtítulos de moda",
  note: "9:16, 46 s: subtítulos finos y gruesos en rosa, morado, carmesí y verde con degradado, mayúsculas pequeñas separadas, tarjetas inclinadas y transiciones de zoom, barrido y sol, sin personas",
  poster: 2.4,
})
