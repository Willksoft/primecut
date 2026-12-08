/** Textos de la sección de tutoriales en video. */
import type { Idioma } from '../i18n'

const es = {
  miga: 'Tutoriales',
  titulo: 'Tutoriales en video',
  metaDescripcion:
    'Tutoriales cortos de Prime Cut Pro: importar, cortar, plantillas, texto animado, piezas, transiciones, animaciones, color y formato vertical. Cada uno en menos de un minuto.',
  entrada:
    'Cada uno enseña una cosa en menos de un minuto, con la interfaz de verdad. Pulsa un paso para saltar a ese momento.',
  pasos: 'Pasos',
  masDetalle: 'Más detalle en la documentación',
  probarDemo: 'Pruébalo en el navegador',
  otros: 'Más tutoriales',
  verTutorial: 'Ver el tutorial en video',
  tambienDocs: '¿Prefieres leerlo? Toda la ayuda está en la',
  documentacion: 'documentación',
  verTodos: 'Ver todos los tutoriales',
  portadaTitulo: 'Aprende en menos de un minuto',
  portadaTexto: 'Tutoriales cortos en video: de importar tus clips a pasarlos a vertical para Reels.',
}

const en: typeof es = {
  miga: 'Tutorials',
  titulo: 'Video tutorials',
  metaDescripcion:
    'Short Prime Cut Pro tutorials: importing, cutting, templates, animated text, animated graphics, transitions, animations, color and vertical format. Each one in under a minute.',
  entrada:
    'Each one shows one thing in under a minute, with the real interface (which is in Spanish). Click a step to jump to that moment.',
  pasos: 'Steps',
  masDetalle: 'More detail in the docs',
  probarDemo: 'Try it in your browser',
  otros: 'More tutorials',
  verTutorial: 'Watch the video tutorial',
  tambienDocs: 'Prefer reading? All the help is in the',
  documentacion: 'docs',
  verTodos: 'See all tutorials',
  portadaTitulo: 'Learn it in under a minute',
  portadaTexto: 'Short video tutorials: from importing your clips to turning them vertical for Reels.',
}

export const textosTutoriales: Record<Idioma, typeof es> = { es, en }
