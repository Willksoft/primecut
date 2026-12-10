/** English version of the advanced tools on the home page. */
import { Activity, AudioLines, Blend, Box, Camera, Droplet, EyeOff, Film, Layers, Magnet, MaskFree, Maximize2, Pencil, Smartphone, SlidersHorizontal, Sparkles, Sphere, Type, Volume2, type Icon } from '@/components/glifos'
import type { ClipEnAccion, Destacado } from '../avanzado'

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

export const enAccion: ClipEnAccion[] = [
  { id: 'modelo-3d', desde: '1.9.0', titulo: '3D models', texto: 'Import a 3D object over your video, then turn, tilt and light it. Works with GLB, GLTF, OBJ and STL.', alt: 'A 3D rocket is imported over a drone shot, made smaller, tilted and spun.', Icono: Box },
  { id: 'contorno', desde: '1.9.0', titulo: 'Outline, shadow and glow', texto: 'They follow the silhouette: with the background removed, the person looks like a sticker.', alt: 'A woman with no background over an orange sign that reads “EN VENTA”; a white outline and a shadow appear.', Icono: Blend },
  { id: 'balance', desde: '1.9.0', titulo: 'Sound from side to side', texto: 'Add balance points and the sound crosses from one speaker to the other as it plays.', alt: 'A motorbike chases an ostrich and the sound balance moves from left to right.', Icono: AudioLines },
  { id: 'tapar-zona', titulo: 'Cover a face or an area', texto: 'Pixelate or blur a face, a license plate or anything else. Click “Follow” and it goes along with whatever moves.', alt: 'A face is pixelated in the Prime Cut Pro viewer and the box follows it while the person moves.', Icono: EyeOff },
  { id: 'superficie', titulo: 'Pin to a sign or screen', texto: 'Place four corners and your video stays put, with its turn and perspective, even when the camera moves.', alt: 'A burger ad is placed by its four corners on a banner and stays stuck as the camera moves.', Icono: Maximize2 },
  { id: 'limpiar-video', titulo: 'Clean up noise', texto: 'Removes the grain of dark videos, light flicker and the curve of a GoPro. Your original is kept.', alt: 'A grainy night video in the jungle, and the same video cleaned up.', Icono: Sparkles },
  { id: 'video-360', titulo: '360 video', texto: 'Choose where to look, or turn it into a tiny spinning planet.', alt: 'A panorama of a lake turns into a tiny spinning planet.', Icono: Sphere },
  { id: 'lineas-de-tiempo', titulo: 'Several timelines', texto: 'The long version and the short one in the same project, with tabs. One can go inside another.', alt: 'A project with two timelines in tabs; one is placed inside the other.', Icono: Layers },
  { id: 'prerenderizar', titulo: 'Pre-render', texto: 'The bolt makes the heaviest section smooth, so it plays without stuttering.', alt: 'Three adventure clips are pre-rendered: a green line appears on the ruler and they play smoothly.', Icono: Film },
  { id: 'sonido-51', titulo: '5.1 sound', texto: 'Send each track to the speaker you want and export in 5.1.', alt: 'The mixer sends the voice to the center and the music behind, and the export switches to 5.1.', Icono: Volume2 },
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
  { titulo: 'Corner pin', texto: 'Place an image on a screen or a sign by its four corners, and let it follow them if they move.', Icono: Maximize2 },
  { titulo: 'Voice and sound', texto: 'Change the voice, equalize, reduce noise, and lower the music when someone speaks.', Icono: AudioLines },
]
