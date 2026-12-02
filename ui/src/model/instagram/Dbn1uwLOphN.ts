/**
 * Recreación del video de referencia Dbn1uwLOphN (videos-instagram/Dbn1uwLOphN.mp4): un anuncio de 103 s sobre
 * agentes de IA en la empresa. Hecha en capas propias (formas, textos y capas de ajuste), escena por escena.
 * Ver ui/src/model/instagram/index.ts.
 */
import data from './Dbn1uwLOphN.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-Dbn1uwLOphN',
  name: 'Agentes bajo tus reglas (en capas)',
  note: 'Apaisado, 103 s: letras enormes, bolas y rejilla de puntos, ventanas de apps, onboarding, tarjetas de datos, anillo de integraciones, tablas de cristal, interruptores de identidad, chat con herramientas, bloqueo de subida, tabla de costes, panel con anillo y cierre con la marca, con su audio original. Los textos y las marcas son los del video; los paisajes son la foto de ejemplo del lago y las caras, de ejemplo',
  poster: 53.5,
  original: 'Agentes bajo tus reglas',
})
