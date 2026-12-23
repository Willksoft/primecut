/** Textos sueltos de las páginas de descargar, funciones, preguntas y novedades. */
import type { Idioma } from '../i18n'

const es = {
  descargar: {
    miga: 'Descargar',
    titulo: 'Descarga Prime Cut Pro gratis',
    metaTitulo: 'Descargar gratis para Windows',
    metaDescripcion: (nombre: string, version: string) =>
      `Descarga ${nombre} ${version} gratis para Windows 10 y 11 de 64 bits. Un solo instalador, con FFmpeg dentro, sin cuenta y sin permisos de administrador. También para Mac y Linux, en pruebas.`,
    entrada: (version: string, sistemas: string) => `Versión ${version} para ${sistemas}. También para Mac y Linux, en pruebas.`,
    instaladores: 'Instaladores',
    comoSeInstala: 'Cómo se instala',
    actualizar:
      'Desde la 1.9.2, la aplicación se actualiza sola: baja la versión nueva mientras trabajas y la instala al cerrarla. Se puede apagar en Configuración → General. Para quitarla, ve a Aplicaciones en la configuración de Windows.',
    sinFirmar:
      'El instalador aún no está firmado. Si Windows muestra «Windows protegió su PC», pulsa «Más información» y después «Ejecutar de todas formas», o instálalo desde la Microsoft Store.',
    otros: 'Mac y Linux',
    otrosEntrada:
      'En pruebas: es la misma aplicación en su propia ventana, todavía sin probar en equipos de verdad. Si algo falla, cuéntanoslo en Soporte.',
    mac: 'Mac',
    macTexto: 'Para Apple Silicon (M1 y posteriores) e Intel. Necesita FFmpeg de Homebrew: brew install ffmpeg.',
    macArm: 'Apple Silicon (.dmg)',
    macIntel: 'Intel (.dmg)',
    macLetra: 'Sin firmar: la primera vez se abre con clic derecho → Abrir.',
    linux: 'Linux',
    linuxTexto: 'AppImage para casi cualquier distribución y .deb para Ubuntu, Debian, Mint o Pop!_OS.',
    appImage: 'AppImage x64',
    appImageArm: 'AppImage ARM64',
    deb: '.deb x64',
    debArm: '.deb ARM64',
    linuxLetra: 'El .deb instala FFmpeg y lo demás; con el AppImage hacen falta ffmpeg y zenity.',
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
    asiQuedaTexto:
      'La misma toma con el fondo quitado y un texto detrás, y con un rótulo que la sigue. Recorte y seguimiento hechos con Prime Cut Pro.',
    piezas: 'Algunas piezas, tal como salen',
    piezasTexto: 'Grabadas cuadro a cuadro del visor de la aplicación. Cambias textos, colores, fotos y logo.',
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
    metaDescripcion: (nombre: string) => `Historial de versiones de ${nombre}: lo nuevo y lo arreglado en cada actualización.`,
    entradaAntes: (nombre: string) =>
      `Lo que cambia en cada versión de ${nombre}. Desde la 1.9.2, la aplicación baja sola la versión nueva y la instala al cerrarla; también puedes bajar el instalador nuevo desde`,
    entradaDespues: ' y abrirlo encima del que tienes: tus proyectos no se tocan.',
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
      `Download ${nombre} ${version} free for 64-bit Windows 10 and 11. A single installer with FFmpeg included. No account and no administrator permissions. Also for Mac and Linux, in testing.`,
    entrada: (version, sistemas) => `Version ${version} for ${sistemas}. Also for Mac and Linux, in testing.`,
    instaladores: 'Installers',
    comoSeInstala: 'How to install',
    actualizar:
      'From 1.9.2 on, the app updates itself: it downloads the new version while you work and installs it when you close it. You can turn this off in Settings → General. To remove it, go to Apps in Windows Settings.',
    sinFirmar:
      'The installer is not signed yet. If Windows shows "Windows protected your PC", click "More info" and then "Run anyway", or install it from the Microsoft Store.',
    otros: 'Mac and Linux',
    otrosEntrada:
      'In testing: it is the same app in its own window, not yet tried on real machines. If something fails, tell us through Support.',
    mac: 'Mac',
    macTexto: 'For Apple Silicon (M1 and later) and Intel. It needs FFmpeg from Homebrew: brew install ffmpeg.',
    macArm: 'Apple Silicon (.dmg)',
    macIntel: 'Intel (.dmg)',
    macLetra: 'Not signed: the first time, open it with right-click → Open.',
    linux: 'Linux',
    linuxTexto: 'AppImage for almost any distribution and .deb for Ubuntu, Debian, Mint or Pop!_OS.',
    appImage: 'AppImage x64',
    appImageArm: 'AppImage ARM64',
    deb: '.deb x64',
    debArm: '.deb ARM64',
    linuxLetra: 'The .deb installs FFmpeg and the rest; with the AppImage you need ffmpeg and zenity.',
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
    asiQuedaTexto:
      'The same shot with the background removed and text behind it, and with a label that follows it. Cutout and tracking done with Prime Cut Pro.',
    piezas: 'A few pieces, just as they come out',
    piezasTexto: 'Recorded frame by frame from the app’s viewer. You change the text, colors, photos, and logo.',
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
    metaDescripcion: (nombre) => `${nombre} version history: what’s new and what’s fixed in every update.`,
    entradaAntes: (nombre) =>
      `What changes in each version of ${nombre}. The app tells you by itself and updates when you close it; you can also get the new installer from`,
    entradaDespues: ' and open it on top of the one you have. Your projects are not touched.',
    enlace: 'Download',
    version: 'Version',
    enPreparacion: 'Coming soon',
  },
}

export const paginas: Record<Idioma, typeof es> = { es, en }
