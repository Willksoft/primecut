/**
 * Recreación del video de referencia Deq1nUPMqtr (videos-instagram/Deq1nUPMqtr.mp4): presentación de un agente de
 * marketing con luz de colores. Hecha en capas propias con las herramientas de los agentes (proyecto guardado como
 * JSON al lado). La marca del original se cambió por «lumi»; las fotos y los carteles son de ejemplo.
 */
import data from './Deq1nUPMqtr.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-Deq1nUPMqtr',
  name: 'Tu director de marketing',
  note: '16:9, 45 s: letras y manchas de luz de colores, teléfono con iconos, tarjetas de fotos, esfera con ciudades, astronauta con mochila, lista de tareas con tarjetas, interruptor y mosaico de carteles, cifra que sube y cierre, con su audio original',
  poster: 3.6,
  original: 'Tu director de marketing',
})
