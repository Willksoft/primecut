/**
 * Las capas con todas sus propiedades, descritas en palabras sencillas: formas, textos, fotos,
 * videos, sonidos, piezas y capas de ajuste, con fotogramas clave, propiedades y colores que cambian.
 * La misma descripción sirve para crear una capa y para cambiar solo lo que se diga de otra.
 *
 * Los segundos («en») son siempre los del video; «x» e «y» son el centro de la capa, de 0 a 1.
 *
 * El trabajo está repartido por temas: `layers-common.ts` (ayudas, validadores, campos, fotogramas
 * clave y propiedades), `layers-vocabulary.ts` (catálogo, formas, piezas y cámaras), `layers-parts.ts`
 * (máscaras, croma y color), `layers-text.ts` (texto y animaciones), `layers-dress.ts` (poner la
 * descripción en una capa y leerla), y `layers-apply.ts` (crear, cambiar y quitar en lote).
 */
export * from './layers-common.ts'
export * from './layers-vocabulary.ts'
export * from './layers-parts.ts'
export * from './layers-text.ts'
export * from './layers-dress.ts'
export * from './layers-apply.ts'
