/**
 * Recreación del reel Dgintl4hzzg, solo sus textos y sus formas (sin la persona): paneles de pared y metraje, píldoras,
 * rótulos con halo, carrusel de casas, cámara y móvil dibujados, perfil que cuenta y comentario. Hecha con las
 * herramientas de los agentes (capas y piezas propias) y guardada como JSON junto a este archivo. El audio original va aparte.
 */
import data from './Dgintl4hzzg.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-Dgintl4hzzg',
  name: 'Reel inmobiliario: paneles y rótulos',
  note: '9:16, 26 s: panel cálido y metraje original, rótulos con halo, carrusel de casas, cámara y móvil dibujados, píldoras de funciones, perfil que cuenta y comentario, sin personas',
  poster: 21.6,
  original: 'Reel inmobiliario',
})
