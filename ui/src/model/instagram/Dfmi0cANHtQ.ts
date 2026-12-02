/**
 * Recreación del video de referencia Dfmi0cANHtQ (videos-instagram/Dfmi0cANHtQ.mp4): «Meet …», una mascota-nube que
 * ayuda en el escritorio, un texto largo que se aleja, el anillo de puntos, «Create your own …», tarjetas de cristal
 * sobre el cielo y las frases con interfaz que flota. Marca genérica («heynubi», «Nubi») en lugar de la original y
 * «Nova Studio» en lugar del nombre de persona. Su audio es el del original (aparte, en Audio original).
 */
import data from './Dfmi0cANHtQ.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-Dfmi0cANHtQ',
  name: 'Tu compañero de IA',
  note: '16:9, 35 s: saludo sobre el cielo, mascota que ayuda en el escritorio, texto largo que se aleja, anillo de puntos, «Create your own», tarjetas de cristal y cierre; marca genérica («heynubi») y nombre «Nova Studio» en lugar de los originales; con su audio original',
  poster: 4.2,
  original: 'Tu compañero de IA',
})
