/**
 * Recreación del video de referencia DgV3c2DsyZD (videos-instagram/DgV3c2DsyZD.mp4): un monitor filmado en un escritorio
 * con una app de chat («Nova») que hace fotos y escribe la leyenda. Hecha con las herramientas de los agentes (capas
 * propias: formas, textos y capas de ajuste) y guardada como JSON junto a este archivo. El audio original va aparte.
 */
import data from './DgV3c2DsyZD.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-DgV3c2DsyZD',
  name: 'Nova en el escritorio',
  note: '9:16, 28 s: escritorio filmado con monitor, la app Nova que escribe, genera fotos y la leyenda, y el cierre de marca, en capas con su audio original',
  poster: 10.5,
  original: 'Nova en el escritorio',
})
