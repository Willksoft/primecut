/**
 * Recreación del video de referencia Dfo5LINtWGH (videos-instagram/Dfo5LINtWGH.mp4): lanzamiento de una plataforma
 * hipotecaria con inteligencia artificial, sobre negro. Hecha en capas propias con las herramientas de los agentes
 * (proyecto guardado como JSON al lado). La marca del original se cambió por «EarnAI by Origen»; las fotos son de ejemplo.
 */
import data from './Dfo5LINtWGH.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-Dfo5LINtWGH',
  name: 'Hipotecas con IA',
  note: '16:9, 74 s: moneda, mano y casa, documentos en marco, frases que se escriben, lista de ingresos con ramas verdes, cifras, calculadora, gráficas, globo, casa con chip, pila de capas «AI» y cierre con marca, con su audio original',
  poster: 29.3,
  original: 'Hipotecas con IA',
})
