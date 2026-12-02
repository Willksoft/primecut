/**
 * Recreación del video de referencia DfF4DrSRBXy (videos-instagram/DfF4DrSRBXy.mp4): un monitor con After Effects filmado
 * en un escritorio con luz naranja, donde pasan escenas de interfaz de agentes de voz. Hecha con las herramientas de los
 * agentes (capas propias) y guardada como JSON junto a este archivo. El audio original va aparte.
 */
import data from './DfF4DrSRBXy.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-DfF4DrSRBXy',
  name: 'Animar para grandes empresas',
  note: '9:16, 36 s: monitor filmado en un escritorio con ladrillo y luz naranja; esfera, red de nodos, contador, conversación entre agentes, teléfono y cierre de marca, en capas con su audio original',
  poster: 12,
  original: 'Animar para grandes empresas',
})
