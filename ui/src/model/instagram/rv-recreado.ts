/**
 * Recreación en capas de «RealtorVideo/video de ejemplo.mp4»: una agente inmobiliaria que habla a cámara con
 * textos cinéticos (serif cursiva rosa, sans blanca), cápsulas y tarjetas de cristal con foto, paneles de fotos,
 * una tarjeta de Instagram sobre el móvil y cambios de plano con desenfoque de movimiento. Hecha con las herramientas
 * de los agentes (generador en `RealtorVideo/generador/`) y guardada como JSON junto a este archivo. Aquí solo van las
 * capas propias: la toma de la persona no viaja con la aplicación (el fondo es negro) y el audio original va aparte.
 * Los textos que en el ejemplo pasan por detrás de la persona se llaman «Detrás: …».
 */
import data from './rv-recreado.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'rv-recreado',
  name: 'Agente inmobiliaria',
  note: '9:16, 41 s: textos que cambian palabra a palabra, cápsula y tarjetas de cristal con fotos, paneles, tarjeta de Instagram sobre el móvil y cambios de plano con desenfoque, en capas con su audio original',
  poster: 6.9,
  original: 'Agente inmobiliaria',
})
