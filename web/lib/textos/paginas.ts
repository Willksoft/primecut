/** Textos sueltos de las páginas de descargar, funciones, preguntas y novedades. */
import type { Idioma } from '../i18n'

const es = {
  descargar: {
    miga: 'Descargar',
    titulo: 'Descarga Prime Cut Pro gratis',
    metaTitulo: 'Descargar gratis para Windows',
    metaDescripcion: (nombre: string, version: string) =>
      `Descarga ${nombre} ${version} gratis para Windows 10 y 11, sin cuenta y con todas las funciones. También para Mac y Linux, en beta.`,
    entrada: (version: string, sistemas: string) => `Versión ${version} para ${sistemas}. También para Mac y Linux, en beta.`,
    instaladores: 'Instaladores',
    comoSeInstala: 'Cómo se instala',
    actualizar: 'Lista en tres pasos.',
    otros: 'Mac y Linux',
    otrosEntrada: 'Versión beta.',
    mac: 'Mac',
    macTexto: 'Para Apple Silicon (M1 y posteriores) e Intel. Necesita FFmpeg de Homebrew: brew install ffmpeg.',
    macArm: 'Apple Silicon (.dmg)',
    macIntel: 'Intel (.dmg)',
    macLetra: 'La primera vez se abre con clic derecho → Abrir.',
    linux: 'Linux',
    linuxTexto: 'AppImage para casi cualquier distribución y .deb para Ubuntu, Debian, Mint o Pop!_OS.',
    appImage: 'AppImage x64',
    appImageArm: 'AppImage ARM64',
    deb: '.deb x64',
    debArm: '.deb ARM64',
    linuxLetra: 'El AppImage necesita ffmpeg y zenity.',
  },
  funciones: {
    miga: 'Funciones',
    metaTitulo: 'Funciones de Prime Cut Pro',
    metaDescripcion:
      'Motion graphics, plantillas, 3D y cámaras, texto animado, transiciones y plugins, subtítulos, agentes de IA y exportación hasta 4K. Todo lo que trae Prime Cut Pro, gratis para Windows.',
    titulo: 'Todo para tus motion graphics, en un programa',
    entrada: 'Una sola aplicación, varias áreas. Elige una para ver los detalles.',
    todas: 'Todas las funciones',
    todasTexto: 'Lo que puedes hacer con Prime Cut Pro, por temas.',
    pronto: (version: string) => `Llega con la ${version}`,
  },
  funcion: {
    pruebalo: 'Pruébalo aquí',
    vista: 'Vista',
    asiQueda: 'Así queda',
    asiQuedaTexto: 'El fondo fuera, un texto detrás y un rótulo que sigue a la persona.',
    piezas: 'Algunas piezas',
    piezasTexto: 'Cambia textos, colores, fotos y logo.',
    tambien: 'También en Prime Cut Pro',
    bandaTitulo: 'Gratis para Windows 10 y 11',
    bandaTexto: 'Sin cuenta, sin nube y con todas las funciones.',
    ogSubtitulo: (nombre: string) => `${nombre} en Prime Cut Pro, gratis para Windows.`,
    ogGenerico: 'Motion graphics gratis para Windows.',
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
    metaDescripcion: (nombre: string) => `Historial de versiones de ${nombre}: lo nuevo en cada actualización.`,
    entradaAntes: (nombre: string) =>
      `Lo nuevo en cada versión de ${nombre}.`,
    enlace: 'Descargar la última',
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
      `Download ${nombre} ${version} free for Windows 10 and 11, with no account and every feature. Also for Mac and Linux, in beta.`,
    entrada: (version, sistemas) => `Version ${version} for ${sistemas}. Also for Mac and Linux, in beta.`,
    instaladores: 'Installers',
    comoSeInstala: 'How to install',
    actualizar: 'Ready in three steps.',
    otros: 'Mac and Linux',
    otrosEntrada: 'Beta version.',
    mac: 'Mac',
    macTexto: 'For Apple Silicon (M1 and later) and Intel. It needs FFmpeg from Homebrew: brew install ffmpeg.',
    macArm: 'Apple Silicon (.dmg)',
    macIntel: 'Intel (.dmg)',
    macLetra: 'The first time, open it with right-click → Open.',
    linux: 'Linux',
    linuxTexto: 'AppImage for almost any distribution and .deb for Ubuntu, Debian, Mint or Pop!_OS.',
    appImage: 'AppImage x64',
    appImageArm: 'AppImage ARM64',
    deb: '.deb x64',
    debArm: '.deb ARM64',
    linuxLetra: 'The AppImage needs ffmpeg and zenity.',
  },
  funciones: {
    miga: 'Features',
    metaTitulo: 'Prime Cut Pro features',
    metaDescripcion:
      'Motion graphics, templates, 3D and cameras, animated text, transitions and plugins, subtitles, AI agents, and export up to 4K. Everything in Prime Cut Pro, free for Windows.',
    titulo: 'Everything for your motion graphics, in one program',
    entrada: 'One app, several areas. Pick one to see the details.',
    todas: 'Every feature',
    todasTexto: 'What you can do with Prime Cut Pro, by topic.',
    pronto: (version) => `Coming in ${version}`,
  },
  funcion: {
    pruebalo: 'Try it here',
    vista: 'Preview',
    asiQueda: 'See the result',
    asiQuedaTexto: 'Background gone, text behind, and a label that follows the person.',
    piezas: 'A few pieces',
    piezasTexto: 'Change the text, colors, photos, and logo.',
    tambien: 'Also in Prime Cut Pro',
    bandaTitulo: 'Free for Windows 10 and 11',
    bandaTexto: 'No account, no cloud, and every feature included.',
    ogSubtitulo: (nombre) => `${nombre} in Prime Cut Pro, free for Windows.`,
    ogGenerico: 'Free motion graphics for Windows.',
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
    metaDescripcion: (nombre) => `${nombre} version history: what’s new in every update.`,
    entradaAntes: (nombre) =>
      `What’s new in each version of ${nombre}.`,
    enlace: 'Download the latest',
    version: 'Version',
    enPreparacion: 'Coming soon',
  },
}

export const paginas: Record<Idioma, typeof es> = { es, en }
