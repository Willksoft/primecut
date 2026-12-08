/** Textos sueltos de las páginas de descargar, funciones, preguntas y novedades. */
import type { Idioma } from '../i18n'

const es = {
  descargar: {
    miga: 'Descargar',
    titulo: 'Descarga Prime Cut Pro gratis',
    metaTitulo: 'Descargar gratis para Windows',
    metaDescripcion: (nombre: string, version: string) =>
      `Descarga ${nombre} ${version} gratis para Windows 10 y 11 de 64 bits. Instalador normal o completo con FFmpeg, sin cuenta y sin permisos de administrador.`,
    entrada: (version: string, sistemas: string) => `Versión ${version} para ${sistemas}.`,
    instaladores: 'Instaladores',
    comoSeInstala: 'Cómo se instala',
    actualizar:
      'Para actualizar, abre el instalador nuevo encima del que tienes. Para quitarlo, ve a Aplicaciones en la configuración de Windows.',
  },
  funciones: {
    miga: 'Funciones',
    metaTitulo: 'Funciones del editor de video',
    metaDescripcion:
      'Corte rápido, motion graphics, subtítulos automáticos, color y efectos, agentes de IA y exportación hasta 4K. Todo lo que trae Prime Cut Pro, gratis para Windows.',
    titulo: 'Todo lo que necesitas para editar, en un programa',
    entrada: 'Nueve áreas, una sola aplicación. Elige una para ver los detalles.',
  },
  funcion: {
    pruebalo: 'Pruébalo aquí',
    vista: 'Vista',
    asiQueda: 'Así queda',
    asiQuedaTexto:
      'La misma toma con el fondo quitado y un texto detrás, y con un rótulo que la sigue. Recorte y seguimiento hechos con Prime Cut Pro.',
    piezas: 'Algunas piezas, tal como salen',
    piezasTexto: 'Grabadas cuadro a cuadro del visor de la aplicación. Cambias textos, colores, fotos y logo.',
    tambien: 'También en Prime Cut Pro',
    bandaTitulo: 'Gratis para Windows 10 y 11',
    bandaTexto: 'Sin cuenta, sin nube y con todas las funciones.',
    ogSubtitulo: (nombre: string) => `${nombre} en Prime Cut Pro, gratis para Windows.`,
    ogGenerico: 'Editor de video gratis para Windows.',
  },
  preguntas: {
    miga: 'Preguntas',
    titulo: 'Preguntas frecuentes',
    metaDescripcion:
      'Respuestas sobre Prime Cut Pro: precio, privacidad, requisitos, FFmpeg, subtítulos automáticos, agentes de IA, formatos y actualizaciones.',
    entrada: 'Lo que más se pregunta sobre Prime Cut Pro. Si falta algo, la ayuda de la aplicación tiene guías con buscador.',
  },
  novedades: {
    titulo: 'Novedades',
    metaDescripcion: (nombre: string) => `Historial de versiones de ${nombre}: lo nuevo y lo arreglado en cada actualización.`,
    entradaAntes: (nombre: string) => `Lo que cambia en cada versión de ${nombre}. Para actualizar, descarga el instalador nuevo desde`,
    entradaDespues: ' y ábrelo encima del que tienes: tus proyectos no se tocan.',
    enlace: 'Descargar',
    version: 'Versión',
    enPreparacion: 'En preparación',
  },
}

const en: typeof es = {
  descargar: {
    miga: 'Download',
    titulo: 'Download Prime Cut Pro free',
    metaTitulo: 'Download Prime Cut Pro free for Windows',
    metaDescripcion: (nombre, version) =>
      `Download ${nombre} ${version} free for 64-bit Windows 10 and 11. Standard installer or the full one with FFmpeg included. No account and no administrator permissions.`,
    entrada: (version, sistemas) => `Version ${version} for ${sistemas}.`,
    instaladores: 'Installers',
    comoSeInstala: 'How to install',
    actualizar:
      'To update, open the new installer on top of the one you have. To remove it, go to Apps in Windows Settings.',
  },
  funciones: {
    miga: 'Features',
    metaTitulo: 'Video editor features',
    metaDescripcion:
      'Fast cutting, motion graphics, automatic subtitles, color and effects, AI agents, and export up to 4K. Everything in Prime Cut Pro, free for Windows.',
    titulo: 'Everything you need to edit, in one program',
    entrada: 'Nine areas, one app. Pick one to see the details.',
  },
  funcion: {
    pruebalo: 'Try it here',
    vista: 'Preview',
    asiQueda: 'See the result',
    asiQuedaTexto:
      'The same shot with the background removed and text behind it, and with a label that follows it. Cutout and tracking done with Prime Cut Pro.',
    piezas: 'A few pieces, just as they come out',
    piezasTexto: 'Recorded frame by frame from the app’s viewer. You change the text, colors, photos, and logo.',
    tambien: 'Also in Prime Cut Pro',
    bandaTitulo: 'Free for Windows 10 and 11',
    bandaTexto: 'No account, no cloud, and every feature included.',
    ogSubtitulo: (nombre) => `${nombre} in Prime Cut Pro, free for Windows.`,
    ogGenerico: 'Free video editor for Windows.',
  },
  preguntas: {
    miga: 'FAQ',
    titulo: 'Frequently asked questions',
    metaDescripcion:
      'Answers about Prime Cut Pro: price, privacy, requirements, FFmpeg, automatic subtitles, AI agents, formats, and updates.',
    entrada: 'The questions people ask most about Prime Cut Pro. If something is missing, the in-app help has searchable guides.',
  },
  novedades: {
    titulo: 'What’s new',
    metaDescripcion: (nombre) => `${nombre} version history: what’s new and what’s fixed in every update.`,
    entradaAntes: (nombre) => `What changes in each version of ${nombre}. To update, download the new installer from`,
    entradaDespues: ' and open it on top of the one you have. Your projects are not touched.',
    enlace: 'Download',
    version: 'Version',
    enPreparacion: 'Coming soon',
  },
}

export const paginas: Record<Idioma, typeof es> = { es, en }
