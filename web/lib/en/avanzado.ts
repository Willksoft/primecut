/** English version of the advanced tools on the home page. */
import { Activity, AudioLines, Camera, Droplet, Layers, Magnet, MaskFree, Maximize2, Pencil, Smartphone, SlidersHorizontal, Type, type Icon } from '@/components/glifos'
import type { Destacado } from '../avanzado'

export const destacados: Destacado[] = [
  {
    id: 'quitar-fondo',
    titulo: 'Remove the background without a green screen',
    texto: 'Cut a person out on your computer, with no internet or GPU, keeping hair and hands smooth. Then put text behind them.',
    video: '/media/avanzado/quitar-fondo.mp4',
    poster: '/media/avanzado/quitar-fondo.jpg',
    alt: 'A woman walks; the background changes to a purple gradient and the word "Hogar" appears behind her.',
  },
  {
    id: 'seguimiento',
    titulo: 'A label that follows whoever moves',
    texto: 'Place the box over something in the video and it follows it frame by frame, even as it gets closer. The keyframes stay editable.',
    video: '/media/avanzado/seguimiento.mp4',
    poster: '/media/avanzado/seguimiento.jpg',
    alt: 'A blue box follows the head of a woman walking, and then a label with her name sticks to her.',
  },
]

export const herramientas: { titulo: string; texto: string; Icono: Icon }[] = [
  { titulo: '3D and cameras', texto: 'Every layer has depth. Cameras with 24 to 135 mm lenses: dolly, orbit, crane, vertigo, and depth of field.', Icono: Camera },
  { titulo: 'Text animators', texto: 'Move, rotate, space, tint, or blur by letter, word, or line, with their own keyframes.', Icono: Type },
  { titulo: 'Pen', texto: 'Draw shapes with points and handles right on the viewer, and morph one shape into another.', Icono: Pencil },
  { titulo: 'Masks', texto: 'Up to eight at once: circle, star, text, or freehand. Animate them to add, subtract, or intersect.', Icono: MaskFree },
  { titulo: 'Chroma key', texto: 'Remove a green or blue background: the color is detected automatically, and you adjust tolerance, edge, and spill.', Icono: Droplet },
  { titulo: 'Stabilize', texto: 'Remove camera shake on a copy, so you can always go back to the original.', Icono: Activity },
  { titulo: 'Auto reframe', texto: 'Turn a video into 9:16 by moving the frame toward the motion and detail.', Icono: Smartphone },
  { titulo: 'Effects with controls', texto: '48 “Pro” effects like the ones in After Effects, with “Completion” transitions: each with its own named controls (length, direction, center, speed…) and a mix with the original.', Icono: SlidersHorizontal },
  { titulo: 'Compound clip', texto: 'Combine several clips into one that moves and animates as a whole. Double-click to edit what\'s inside.', Icono: Layers },
  { titulo: 'Link layers', texto: 'One layer follows another (it moves, scales, and rotates with it) or is cropped by its shape.', Icono: Magnet },
  { titulo: 'Corner pin', texto: 'Place an image on a screen or a sign by dragging its four corners.', Icono: Maximize2 },
  { titulo: 'Voice and sound', texto: 'Change the voice, equalize, reduce noise, and lower the music when someone speaks.', Icono: AudioLines },
]
