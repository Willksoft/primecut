/**
 * Recreación del video de referencia DgVlxTMvquf (videos-instagram/DgVlxTMvquf.mp4): promo apaisada y limpia de un
 * asistente personal («waya» aquí; la marca original se cambió por una genérica). Hecha con las herramientas de los agentes
 * (capas propias) y guardada como JSON junto a este archivo. El audio original va aparte.
 */
import data from './DgVlxTMvquf.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-DgVlxTMvquf',
  name: 'Un asistente para cada uno',
  note: 'Apaisado, 51 s: teléfono con mensajes, buzón, frases, chat, calendario, mapa, tarjetas de lugares, «y muchos más» y cierre de marca, en capas con su audio original',
  poster: 35.5,
  original: 'Un asistente para cada uno',
})
