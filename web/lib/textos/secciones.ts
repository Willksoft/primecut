import type { Idioma } from '../i18n'

/** Textos de las secciones de la portada «Así se hace un video», «Para lo que hagas» y la banda final. */
const es = {
  recorrido: {
    titulo: 'Así se hace un video',
    texto: 'De tus clips al video vertical para Reels, paso a paso. Cada paso es un tutorial grabado en la interfaz de verdad.',
    pasos: [
      { slug: 'primer-video', titulo: 'Importa tus clips' },
      { slug: 'usar-una-plantilla', titulo: 'Empieza con una plantilla' },
      { slug: 'piezas-animadas', titulo: 'Añade piezas animadas' },
      { slug: 'cortar-y-recortar', titulo: 'Ajusta el ritmo' },
      { slug: 'color-y-luts', titulo: 'Dale color' },
      { slug: 'formato-vertical', titulo: 'Pásalo a vertical' },
    ],
    verTutorial: 'Ver el tutorial',
    video: (titulo: string) => `Tutorial en video: ${titulo}`,
  },
  usos: {
    titulo: 'Para lo que hagas',
    texto: 'Gráficos animados para un reel, el anuncio de tu negocio, la intro de tu canal o una clase de una hora.',
    filas: [
      {
        id: 'redes',
        titulo: 'Reels, TikTok y Shorts',
        texto:
          'Pon el proyecto en 9:16, deja que los subtítulos salgan solos de la voz y elige su estilo. Todo se queda en tu equipo: los subtítulos se hacen sin subir nada.',
        video: '/media/modulos/subtitulos.mp4',
        portada: '/media/modulos/subtitulos.jpg',
        vertical: true,
        enlace: '/funciones/subtitulos-automaticos',
        boton: 'Ver los subtítulos automáticos',
      },
      {
        id: 'negocio',
        titulo: 'El anuncio de tu negocio',
        texto:
          'Ofertas, precios y logos que entran con movimiento. Empieza con una plantilla, cambia los textos y los colores y tienes el anuncio listo.',
        video: '/media/animaciones/oferta.mp4',
        portada: '/media/animaciones/oferta.jpg',
        vertical: false,
        enlace: '/funciones/plantillas',
        boton: 'Ver las plantillas',
      },
      {
        id: 'avisos',
        titulo: 'Mensajes y avisos animados',
        texto:
          'Chats, notificaciones y encuestas que parecen de verdad. Elige la pieza, escribe tu texto y cambia de app en un clic.',
        video: '/media/animaciones/mensajes.mp4',
        portada: '/media/animaciones/mensajes.jpg',
        vertical: false,
        enlace: '/funciones/motion-graphics',
        boton: 'Ver las piezas animadas',
      },
      {
        id: 'youtube',
        titulo: 'YouTube y clases',
        texto:
          'Títulos animados, gráficos y capítulos para tus videos y tus clases, y un timeline completo para montarlos y exportarlos en 1080p o 4K.',
        video: '/media/hero.mp4',
        portada: '/media/hero.jpg',
        vertical: false,
        enlace: '/funciones/editor-de-video',
        boton: 'Ver el editor',
      },
    ],
  },
  plantillas: {
    titulo: 'Plantillas para empezar sin partir de cero',
    texto: 'Cada una es un proyecto de verdad, con sus textos, colores y movimiento en capas sueltas: cámbialos por lo tuyo.',
    region: (n: number) => `${n} plantillas de Prime Cut Pro en movimiento`,
    video: (nombre: string) => `Plantilla «${nombre}» en movimiento`,
    piezas: (n: number) => `${n} piezas`,
    ver: 'Ver las plantillas',
    probar: 'Abrirlas en la demo',
  },
  final: {
    titulo: 'Prime Cut Pro para Windows',
    texto: 'Gratis, sin cuenta y sin nube. Descárgalo y empieza con tus propios clips.',
    probar: 'Pruébalo en el navegador',
  },
}

const en: typeof es = {
  recorrido: {
    titulo: 'How a video gets made',
    texto: 'From your clips to a vertical video for Reels, step by step. Each step is a tutorial recorded in the real interface.',
    pasos: [
      { slug: 'primer-video', titulo: 'Import your clips' },
      { slug: 'usar-una-plantilla', titulo: 'Start from a template' },
      { slug: 'piezas-animadas', titulo: 'Add animated graphics' },
      { slug: 'cortar-y-recortar', titulo: 'Tighten the pacing' },
      { slug: 'color-y-luts', titulo: 'Give it color' },
      { slug: 'formato-vertical', titulo: 'Make it vertical' },
    ],
    verTutorial: 'Watch the tutorial',
    video: (titulo: string) => `Video tutorial: ${titulo}`,
  },
  usos: {
    titulo: 'For whatever you make',
    texto: 'Animated graphics for a reel, an ad for your business, your channel intro or an hour-long class.',
    filas: [
      {
        id: 'redes',
        titulo: 'Reels, TikTok and Shorts',
        texto:
          'Set the project to 9:16, let the subtitles come straight from the voice and pick their style. It all stays on your computer: subtitles are made without uploading anything.',
        video: '/media/modulos/subtitulos.mp4',
        portada: '/media/modulos/subtitulos.jpg',
        vertical: true,
        enlace: '/funciones/subtitulos-automaticos',
        boton: 'See automatic subtitles',
      },
      {
        id: 'negocio',
        titulo: 'An ad for your business',
        texto:
          'Offers, prices and logos that come in with motion. Start from a template, change the texts and colors and the ad is ready.',
        video: '/media/animaciones/oferta.mp4',
        portada: '/media/animaciones/oferta.jpg',
        vertical: false,
        enlace: '/funciones/plantillas',
        boton: 'See the templates',
      },
      {
        id: 'avisos',
        titulo: 'Animated messages and alerts',
        texto:
          'Chats, notifications and polls that look real. Pick the graphic, type your text and switch apps in one click.',
        video: '/media/animaciones/mensajes.mp4',
        portada: '/media/animaciones/mensajes.jpg',
        vertical: false,
        enlace: '/funciones/motion-graphics',
        boton: 'See the animated graphics',
      },
      {
        id: 'youtube',
        titulo: 'YouTube and classes',
        texto:
          'Animated titles, graphics and chapters for your videos and classes, and a full timeline to assemble and export them in 1080p or 4K.',
        video: '/media/hero.mp4',
        portada: '/media/hero.jpg',
        vertical: false,
        enlace: '/funciones/editor-de-video',
        boton: 'See the editor',
      },
    ],
  },
  plantillas: {
    titulo: 'Templates to start without a blank page',
    texto: 'Each one is a real project, with its texts, colors and motion in separate layers: swap them for your own.',
    region: (n: number) => `${n} Prime Cut Pro templates in motion`,
    video: (nombre: string) => `Template “${nombre}” in motion`,
    piezas: (n: number) => `${n} pieces`,
    ver: 'See the templates',
    probar: 'Open them in the demo',
  },
  final: {
    titulo: 'Prime Cut Pro for Windows',
    texto: 'Free, no account and no cloud. Download it and start with your own clips.',
    probar: 'Try it in the browser',
  },
}

export const secciones: Record<Idioma, typeof es> = { es, en }
