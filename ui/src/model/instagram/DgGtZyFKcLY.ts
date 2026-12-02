/**
 * Recreación del video de referencia DgGtZyFKcLY (videos-instagram/DgGtZyFKcLY.mp4): un lanzamiento de producto
 * visto en un monitor, grabado a mano en un cuarto a oscuras. Hecha en capas propias (formas, textos y piezas);
 * la pantalla con perspectiva y todo lo que lleva dentro siguen el temblor de la cámara. Ver ui/src/model/instagram/index.ts.
 */
import data from './DgGtZyFKcLY.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-DgGtZyFKcLY',
  name: 'Lanzamiento en el monitor (en capas)',
  note: 'Vertical, 34 s: un lanzamiento de producto en un monitor grabado a mano, con texto que se escribe, resaltes verdes, ventanas, diagramas, rejilla, precios y barridos de píxeles, con su audio original. Las marcas y los textos son los del video; la foto del papel y del portátil están dibujados con formas',
  poster: 21.5,
  original: 'Lanzamiento en el monitor',
})
