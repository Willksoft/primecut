/**
 * Recreación del video de referencia DfZiBU0o2Cp (videos-instagram/DfZiBU0o2Cp.mp4): anuncio de una entrevistadora de
 * IA para contratar: avisos que se acumulan, esfera de colores, formulario, preguntas sugeridas, invitaciones, agenda,
 * entrevista en video con transcripción, candidatos ordenados, panel con notas de IA, entrenamiento, cribado y cierre.
 * Marca genérica («Ava», «ava.io») y nombres de personas inventados en lugar de los originales. Su audio es el del
 * original (aparte, en Documentos\Prime Cut Pro\Sonidos\Audio original).
 */
import data from './DfZiBU0o2Cp.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-DfZiBU0o2Cp',
  name: 'Tu entrevistadora de IA',
  note: '16:9, 48 s: «Hiring is tough», esfera de colores, formulario, preguntas, invitaciones, agenda, entrevista con transcripción, candidatos ordenados, notas de IA, entrenamiento, cribado y cierre; marca genérica («Ava», «ava.io») y nombres de personas inventados en lugar de los originales; con su audio original',
  poster: 26.5,
  original: 'Tu entrevistadora de IA',
})
