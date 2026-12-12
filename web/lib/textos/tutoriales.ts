/** Textos de la sección de tutoriales en video. */
import type { Idioma } from '../i18n'

const es = {
  miga: 'Tutoriales',
  titulo: 'Tutoriales en video',
  metaDescripcion:
    'Tutoriales en video de Prime Cut Pro: importar, plantillas, texto animado, piezas, transiciones, animaciones, efectos, cámara lenta, video encima, formas y cristal, cámaras, plugins, notificaciones, sonido, color y formato vertical.',
  entrada:
    'Cada uno enseña una cosa paso a paso, con la interfaz de verdad. Pulsa un paso para saltar a ese momento.',
  pasos: 'Pasos',
  masDetalle: 'Más detalle en la documentación',
  probarDemo: 'Pruébalo en el navegador',
  otros: 'Más tutoriales',
  verTutorial: 'Ver el tutorial en video',
  tambienDocs: '¿Prefieres leerlo? Toda la ayuda está en la',
  documentacion: 'documentación',
  verTodos: 'Ver todos los tutoriales',
  portadaTitulo: 'Aprende paso a paso',
  portadaTexto: 'Tutoriales en video: de importar tus clips a efectos, cámara lenta, cámaras, plugins y sonido.',
}

const en: typeof es = {
  miga: 'Tutorials',
  titulo: 'Video tutorials',
  metaDescripcion:
    'Prime Cut Pro video tutorials: importing, templates, animated text, animated graphics, transitions, animations, effects, slow motion, picture in picture, shapes and glass, cameras, plugins, notifications, sound, color and vertical format.',
  entrada:
    'Each one shows one thing step by step, with the real interface (which is in Spanish). Click a step to jump to that moment.',
  pasos: 'Steps',
  masDetalle: 'More detail in the docs',
  probarDemo: 'Try it in your browser',
  otros: 'More tutorials',
  verTutorial: 'Watch the video tutorial',
  tambienDocs: 'Prefer reading? All the help is in the',
  documentacion: 'docs',
  verTodos: 'See all tutorials',
  portadaTitulo: 'Learn it step by step',
  portadaTexto: 'Video tutorials: from importing your clips to effects, slow motion, cameras, plugins and sound.',
}

export const textosTutoriales: Record<Idioma, typeof es> = { es, en }
