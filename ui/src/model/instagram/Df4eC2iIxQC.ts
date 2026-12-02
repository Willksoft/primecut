/**
 * Recreación del video de referencia Df4eC2iIxQC (videos-instagram/Df4eC2iIxQC.mp4): presentación de una aplicación de
 * rutas en tiempo real. Hecha en capas propias con las herramientas de los agentes (proyecto guardado como JSON al lado).
 * La marca del original se cambió por «wayo»; los nombres de las personas, también; las fotos son de ejemplo.
 */
import data from './Df4eC2iIxQC.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-Df4eC2iIxQC',
  name: 'Conductores en tiempo real',
  note: '16:9, 34 s: icono y nombre, mapa que crece, tira de caras con letras, collage con cuadrícula, millones de conductores entre puntos y fotos, fichas de avisos, parabrisas, calle de noche con inflables y cierre azul, con su audio original',
  poster: 11.5,
  original: 'Conductores en tiempo real',
})
