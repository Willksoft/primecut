/**
 * Recreación del video de referencia DejQ3hpNW-S (videos-instagram/DejQ3hpNW-S.mp4): el anuncio de un asistente de
 * IA que crea documentos, audio, video y gráficas. Marca y logo del original cambiados por «Acme» y una marca genérica.
 */
import data from './DejQ3hpNW_S.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, { id: 'ig-DejQ3hpNW-S', name: 'Artefactos con IA (en capas)', note: '16:9, 33 s: flor de marca, caja de pedir, peticiones que se alejan, portátil con aplicaciones, onda de audio, video, gráficas que cambian, tarjeta de preguntas y cierre con marca, con su audio original', poster: 9.6, original: 'Artifacts' })
