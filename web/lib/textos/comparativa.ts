import type { Idioma } from '../i18n'

/** Valor de una casilla: sí lo tiene, lo tiene a medias (o aparte) o no lo tiene. */
export type Casilla = 's' | 'p' | 'n'

/** Una fila de la comparativa: cinco celdas, en el orden de `programas` (Prime Cut Pro primero). */
export interface FilaComparativa {
  nombre: string
  /** Para las filas de texto (precio, sistemas…): lo que se escribe en cada celda. */
  textos?: [string, string, string, string, string]
  /** Para las filas de sí/no: la casilla de cada programa y, si hace falta, su matiz. */
  casillas?: [Casilla, Casilla, Casilla, Casilla, Casilla]
  notas?: [string?, string?, string?, string?, string?]
}

/**
 * Comparativa de la portada: Prime Cut Pro frente a After Effects, Premiere Pro, Final Cut Pro y DaVinci Resolve.
 * Los precios son de lista en EE. UU. (diciembre de 2026): se comprueban en la web de cada programa antes de cambiarlos.
 */
const es = {
  titulo: 'Lo mismo que los grandes, a 0',
  texto:
    'Prime Cut Pro junta en un solo programa lo que en otros se reparte entre varias aplicaciones y suscripciones. Estas son las diferencias.',
  programas: ['Prime Cut Pro', 'After Effects', 'Premiere Pro', 'Final Cut Pro', 'DaVinci Resolve'],
  etiquetaTabla: 'Comparativa de Prime Cut Pro con After Effects, Premiere Pro, Final Cut Pro y DaVinci Resolve',
  si: 'Sí',
  parcial: 'En parte',
  no: 'No',
  filas: [
    {
      nombre: 'Precio',
      textos: ['0 US$', '22,99 US$ al mes', '22,99 US$ al mes', '299,99 US$, un pago', 'Gratis · Studio 295 US$'],
    },
    {
      nombre: 'Lo que pagas en 3 años',
      textos: ['0 US$', '828 US$', '828 US$', '300 US$', '0 US$ (Studio: 295 US$)'],
    },
    {
      nombre: 'Funciona en',
      textos: ['Windows (Mac y Linux, en pruebas)', 'Windows y Mac', 'Windows y Mac', 'Solo Mac', 'Windows, Mac y Linux'],
    },
    { nombre: 'Sin suscripción ni cuenta', casillas: ['s', 'n', 'n', 's', 's'] },
    {
      nombre: 'Motion graphics por capas',
      casillas: ['s', 's', 'p', 'p', 's'],
      notas: [undefined, undefined, 'Títulos básicos', 'Motion se compra aparte', 'Con Fusion'],
    },
    { nombre: 'Fotogramas clave y curvas en cualquier propiedad', casillas: ['s', 's', 's', 's', 's'] },
    {
      nombre: 'Capas 3D y cámaras',
      casillas: ['s', 's', 'n', 'p', 's'],
      notas: [undefined, undefined, undefined, 'Solo en Motion', 'Con Fusion'],
    },
    {
      nombre: 'Animadores de texto, letra a letra',
      casillas: ['s', 's', 'p', 'p', 'p'],
    },
    {
      nombre: 'Efectos, transiciones y plantillas incluidos',
      casillas: ['s', 's', 's', 's', 's'],
      notas: ['48 efectos Pro y 1.610 animaciones de texto', undefined, undefined, undefined, undefined],
    },
    { nombre: 'Montaje de varios clips en pistas', casillas: ['s', 'n', 's', 's', 's'] },
    {
      nombre: 'Subtítulos automáticos en tu equipo',
      casillas: ['s', 'n', 's', 's', 'p'],
      notas: [undefined, undefined, undefined, undefined, 'Solo en Studio'],
    },
    {
      nombre: 'Quitar el fondo de una persona sin pantalla verde',
      casillas: ['s', 's', 'p', 's', 'p'],
      notas: [undefined, undefined, undefined, undefined, 'Solo en Studio'],
    },
    {
      nombre: 'Tapar una cara y que la siga',
      casillas: ['s', 's', 's', 's', 's'],
    },
    {
      nombre: 'Pegar un video a una pantalla que se mueve',
      casillas: ['s', 's', 'p', 'n', 's'],
      notas: [undefined, 'Con Mocha', 'Se hace en After Effects', 'Con complementos', 'Con Fusion'],
    },
    {
      nombre: 'Quitar el ruido de un video oscuro',
      casillas: ['s', 's', 'n', 's', 'p'],
      notas: [undefined, undefined, 'Con complementos', undefined, 'Solo en Studio'],
    },
    {
      nombre: 'Una IA monta el video por ti (MCP y consola)',
      casillas: ['s', 'n', 'n', 'n', 'n'],
      notas: ['Claude, Codex, Gemini y otras', undefined, undefined, undefined, undefined],
    },
  ] satisfies FilaComparativa[],
  nota:
    'Precios de lista en EE. UU. (diciembre de 2026); Adobe, en plan anual pagado cada mes. Cámbialos por los de tu país y mira siempre la web de cada programa.',
  honesto:
    'Lo que Prime Cut Pro no hace (todavía): no abre proyectos de After Effects (.aep), y el etalonaje de cine y la mezcla de audio profesional de DaVinci Resolve o Premiere van más lejos.',
  descargar: 'Descargar gratis',
}

const en: typeof es = {
  titulo: 'The same as the big ones, for 0',
  texto:
    'Prime Cut Pro brings together in one program what others spread over several applications and subscriptions. Here are the differences.',
  programas: ['Prime Cut Pro', 'After Effects', 'Premiere Pro', 'Final Cut Pro', 'DaVinci Resolve'],
  etiquetaTabla: 'Comparison of Prime Cut Pro with After Effects, Premiere Pro, Final Cut Pro and DaVinci Resolve',
  si: 'Yes',
  parcial: 'Partly',
  no: 'No',
  filas: [
    {
      nombre: 'Price',
      textos: ['US$0', 'US$22.99 a month', 'US$22.99 a month', 'US$299.99, one payment', 'Free · Studio US$295'],
    },
    {
      nombre: 'What you pay over 3 years',
      textos: ['US$0', 'US$828', 'US$828', 'US$300', 'US$0 (Studio: US$295)'],
    },
    {
      nombre: 'Runs on',
      textos: ['Windows (Mac and Linux, in testing)', 'Windows and Mac', 'Windows and Mac', 'Mac only', 'Windows, Mac and Linux'],
    },
    { nombre: 'No subscription or account', casillas: ['s', 'n', 'n', 's', 's'] },
    {
      nombre: 'Layer-based motion graphics',
      casillas: ['s', 's', 'p', 'p', 's'],
      notas: [undefined, undefined, 'Basic titles', 'Motion is sold separately', 'With Fusion'],
    },
    { nombre: 'Keyframes and curves on any property', casillas: ['s', 's', 's', 's', 's'] },
    {
      nombre: '3D layers and cameras',
      casillas: ['s', 's', 'n', 'p', 's'],
      notas: [undefined, undefined, undefined, 'Only in Motion', 'With Fusion'],
    },
    {
      nombre: 'Text animators, letter by letter',
      casillas: ['s', 's', 'p', 'p', 'p'],
    },
    {
      nombre: 'Effects, transitions and templates included',
      casillas: ['s', 's', 's', 's', 's'],
      notas: ['48 Pro effects and 1,610 text animations', undefined, undefined, undefined, undefined],
    },
    { nombre: 'Editing several clips on tracks', casillas: ['s', 'n', 's', 's', 's'] },
    {
      nombre: 'Automatic subtitles on your computer',
      casillas: ['s', 'n', 's', 's', 'p'],
      notas: [undefined, undefined, undefined, undefined, 'Studio only'],
    },
    {
      nombre: 'Remove a person’s background without a green screen',
      casillas: ['s', 's', 'p', 's', 'p'],
      notas: [undefined, undefined, undefined, undefined, 'Studio only'],
    },
    {
      nombre: 'Cover a face and have it follow',
      casillas: ['s', 's', 's', 's', 's'],
    },
    {
      nombre: 'Pin a video to a moving screen',
      casillas: ['s', 's', 'p', 'n', 's'],
      notas: [undefined, 'With Mocha', 'Done in After Effects', 'With plug-ins', 'With Fusion'],
    },
    {
      nombre: 'Remove noise from a dark video',
      casillas: ['s', 's', 'n', 's', 'p'],
      notas: [undefined, undefined, 'With plug-ins', undefined, 'Studio only'],
    },
    {
      nombre: 'An AI builds the video for you (MCP and console)',
      casillas: ['s', 'n', 'n', 'n', 'n'],
      notas: ['Claude, Codex, Gemini and others', undefined, undefined, undefined, undefined],
    },
  ] satisfies FilaComparativa[],
  nota:
    'US list prices (December 2026); Adobe on its annual plan paid monthly. Convert them to your country’s prices and always check each program’s own website.',
  honesto:
    'What Prime Cut Pro does not do (yet): it does not open After Effects projects (.aep), and the cinema-grade color grading and professional audio mixing of DaVinci Resolve or Premiere go further.',
  descargar: 'Download free',
}

export const comparativa: Record<Idioma, typeof es> = { es, en }
