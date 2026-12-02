/**
 * Recreación del video de referencia Dcn6EINyzaa (videos-instagram/Dcn6EINyzaa.mp4): «too many signals/tabs/thoughts»,
 * el mundo de líneas con nodos, la marca que se escribe, la caja de petición, la ruleta de pósteres, el editor de código,
 * el campo de etiquetas con su árbol y el cierre «One place to Imagine / Build / Discover.». Marca genérica «Nimbus»
 * en lugar de la original. Su audio es el del original (aparte, en Documentos\Prime Cut Pro\Sonidos\Audio original).
 */
import data from './Dcn6EINyzaa.json' with { type: 'json' }
import { fromPrimecut } from './index.ts'

export const recreation = fromPrimecut(data, {
  id: 'ig-Dcn6EINyzaa',
  name: 'Un solo lugar',
  note: '16:9, 31 s: «too many tabs», líneas que nacen de un punto, anillos, marca que se escribe, caja de petición con zoom, ruleta de pósteres, editor de código, mapa de etiquetas con árbol y cierre en el cielo; marca genérica «Nimbus» en lugar de la original; con su audio original',
  poster: 14,
  original: 'Un solo lugar',
})
