/** English version of the modules in the top bar of Prime Cut Pro. */
import { Blend, Blocks, Captions, Motion, Plug, Shapes, Sparkles, Sphere, Templates, Transition, Type, Video } from '@/components/glifos'
import type { Modulo, Animacion } from '../modulos'

export const modulos: Modulo[] = [
  {
    id: 'graficos',
    nombre: 'Graphics',
    icono: Blocks,
    cifra: '940 pieces',
    titulo: 'Animated pieces for everything',
    texto:
      'Notifications, messages, carousels, maps, data, products, glass, titles, wipes, and buttons, in 28 categories. Drop one in and change the text, colors, photos, and your logo in the right-hand panel.',
    partes: ['Notifications', 'Carousels', 'Maps', 'Data', 'Glass', 'Wipes', 'Titles', 'Products'],
  },
  {
    id: 'texto',
    nombre: 'Text',
    icono: Type,
    cifra: '296 animated texts',
    titulo: 'Text that moves on its own',
    texto:
      '296 animated texts, 794 styles, and 4,854 in and out motions by letter, word, or line. Type right on the viewer and pick from the app\'s fonts, your Windows fonts, and about 2,100 free ones.',
    partes: ['Animated', 'Styles', 'Motions', 'Fonts'],
  },
  {
    id: 'animaciones',
    nombre: 'Animations',
    icono: Motion,
    cifra: '1,620 animations',
    titulo: 'Ins, outs, and paths',
    texto:
      'On enter, on exit, and while it lasts: slide, bounce, spin, drop, curved paths, letter by letter, and the “Cutout VFX” you see in reels. Apply one to the selected layer in a click, with its curve and motion blur.',
    partes: ['In', 'Out', 'Paths', 'Letter by letter', 'Cutout VFX'],
  },
  {
    id: 'transiciones',
    nombre: 'Transitions',
    icono: Transition,
    cifra: '99 transitions',
    titulo: 'From one scene to the next, in motion',
    texto:
      'Zoom, whip, spins, flashes, shapes, camera, and the classics. They snap to the nearest cut without changing the video\'s length, from 0.2 to 3 seconds, or go on every cut at once.',
    partes: ['Zoom', 'Whip', 'Spin', 'Camera', 'Classics'],
  },
  {
    id: 'efectos',
    nombre: 'Effects',
    icono: Sparkles,
    cifra: '408 effects',
    titulo: 'Still and moving effects',
    texto:
      'Glow, 3D and volume, glitch, VHS, waves, confetti, old film, and more, each with its own intensity. On a clip it affects only that clip; in a gap it creates an adjustment layer for everything below.',
    partes: ['Static light', '3D and volume', 'Camera', 'Glitch', 'Film'],
  },
  {
    id: 'formas',
    nombre: 'Shapes',
    icono: Shapes,
    cifra: '3,485 shapes and icons',
    titulo: 'Ready-made shapes and icons',
    texto:
      'Polygons, stars, flowers, gears, arrows, speech bubbles, and frames in fill, outline, gradient, or glow, still or animated. Turn any shape into points to edit it on the viewer.',
    partes: ['Still', 'Animated', 'Icons', 'Polygons'],
  },
  {
    id: 'materiales',
    nombre: 'Materials',
    icono: Sphere,
    cifra: '360 materials',
    titulo: 'Metal, glass, and light',
    texto:
      'Orbs, light gradients, metal, liquid glass, and iridescent finishes that wrap every letter and shape. Drag them onto text or a shape, and use "Theme and interface" to build an app screen.',
    partes: ['Orbs', 'Gradients', 'Metal', 'Glass'],
  },
  {
    id: 'camaras',
    nombre: 'Cameras',
    icono: Video,
    cifra: '32 cameras',
    titulo: 'Cameras for your 3D scenes',
    texto:
      'Types, lenses, and moves: wide angle, 35, 50, and 85 mm, with push-ins, pans, and orbits. Every layer has depth, so the camera moves between them like in a real scene.',
    partes: ['Types', 'Lenses', 'Motion'],
  },
  {
    id: 'subtitulos',
    nombre: 'Subtitles',
    icono: Captions,
    cifra: '34 styles and 617 captions',
    titulo: 'Subtitles from your voice',
    texto:
      'Prime Cut listens to the video and writes the subtitles on your computer. Pick the language, highlight color, and height from 34 styles for social media, and import or save them as .srt. Captions are separate and go word by word.',
    partes: ['Subtitles', 'Captions', 'Word by word', '.srt'],
  },
  {
    id: 'luts',
    nombre: 'LUTs',
    icono: Blend,
    cifra: '178 LUTs',
    titulo: 'Color in one click',
    texto:
      'Cinema, travel, nature, portrait, city and night, analog, fashion, and black and white, each with its own intensity and a warm, matte, or night finish.',
    partes: ['Cinema', 'Black and white', 'Tones', 'Analog'],
  },
  {
    id: 'plantillas',
    nombre: 'Templates',
    icono: Templates,
    cifra: '59 templates',
    titulo: 'Whole videos to customize',
    texto:
      'Cards move when you hover over them. Open one and all its pieces land on the timeline with their audio, ready for you to change text, photos, and colors. Your own edits can be saved as templates.',
    partes: ['Vertical 9:16', 'Horizontal 16:9', 'My templates'],
  },
  {
    id: 'plugins',
    nombre: 'Plugins',
    icono: Plug,
    cifra: '7 built-in plugins',
    titulo: 'Tools that do the work',
    texto:
      'Pixel wipe, grid, counter, carousel, cursor and click, text animation, and animated title, each with its settings and a preview. Make your own without writing code and install the ones people send you: one .pcp file, double-click.',
    partes: ['Transitions', 'Text', 'Animate', 'Create', 'Install .pcp'],
  },
]

export const animaciones: Animacion[] = [
  { id: 'avisos', nombre: 'Stacked alerts', categoria: 'Notifications' },
  { id: 'mensajes', nombre: 'Conversation arriving message by message', categoria: 'Messages' },
  { id: 'portadas', nombre: '3D covers', categoria: 'Carousels' },
  { id: 'globo', nombre: 'Globe that spins to a country', categoria: 'Maps' },
  { id: 'oferta', nombre: 'Offer with countdown', categoria: 'Products' },
  { id: 'llamada', nombre: 'Incoming call', categoria: 'Calls' },
  { id: 'control', nombre: 'Control center', categoria: 'Glass' },
  { id: 'barras', nombre: 'Bar chart race', categoria: 'Data' },
  { id: 'neon', nombre: 'Neon that lights up', categoria: 'Text effects' },
  { id: 'polaroids', nombre: 'Falling Polaroids', categoria: 'Carousels' },
  { id: 'tarjetas', nombre: 'Ring of cards', categoria: 'Glowing cards' },
  { id: 'ruta', nombre: 'Route through several places', categoria: 'Maps' },
  { id: 'dona', nombre: 'Donut chart with legend', categoria: 'Data' },
  { id: 'escribe', nombre: 'Type and delete', categoria: 'Text' },
  { id: 'transforma', nombre: 'Dot, button, bar, and card', categoria: 'Morphing' },
  { id: 'encuesta', nombre: 'Poll', categoria: 'Social' },
  { id: 'boton', nombre: 'Button with click', categoria: 'Buttons' },
  { id: 'reproductor', nombre: 'Frosted player', categoria: 'Light and glass' },
  { id: 'cintillo', nombre: 'News ticker', categoria: 'Titles' },
  { id: 'calendario', nombre: 'Pages flipping to the date', categoria: 'Calendar' },
  { id: 'cifras', nombre: 'Stats panel', categoria: 'Screens' },
  { id: 'orbe', nombre: 'Fluid color sphere', categoria: 'Motion' },
  { id: 'arrastra', nombre: 'Drag a photo and drop it', categoria: 'Clicks' },
  { id: 'burbujas', nombre: 'Bubbles that inflate', categoria: 'Wipes' },
]
