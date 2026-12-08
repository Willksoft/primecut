/**
 * Recreación en capas del reel DeZoePdMpYc (videos-instagram/DeZoePdMpYc.mp4): textos con su letra y su entrada, tarjetas,
 * fondos, cámara y transiciones, todo editable. Se genera con tools/instagram/DeZoePdMpYc.mjs.
 */
import data from './DeZoePdMpYc.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-DeZoePdMpYc',
  name: "ElevenAgents Architect",
  note: "Anuncio de producto con tinta fluida, logotipo que se escribe, caja de chat con zoom, paneles de interfaz y cierre con la marca.",
  poster: 6,
  original: "ElevenAgents Architect",
  measured: true,
})
