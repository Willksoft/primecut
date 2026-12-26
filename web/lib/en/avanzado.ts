/** English version of the advanced tools on the home page. */
import { Activity, AudioLines, Blend, Box, Camera, Captions, Code, Droplet, EyeOff, Film, Layers, Magnet, MaskFree, Maximize2, Pencil, Smartphone, Shapes, SlidersHorizontal, Sparkles, Sphere, Type, Volume2, type Icon } from '@/components/glifos'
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
  { id: 'clips-cortos', desde: '1.10.0', titulo: 'Short clips', texto: 'The best moments of a long video, vertical, following whoever is speaking and with captions.', alt: 'A podcast in Prime Cut Pro; the Short clips window suggests the best moments and each one becomes a vertical, captioned clip.', Icono: Captions },
  { id: 'al-ritmo', desde: '1.10.0', titulo: 'Video to the beat', texto: 'Pick a song and your videos and photos change shots on every beat.', alt: 'The Video to the beat window with a song and six videos; once arranged, the timeline has a shot on every beat.', Icono: AudioLines },
  { id: 'capa-html', desde: '1.10.0', titulo: 'Animated HTML', texto: 'Write HTML, CSS and JavaScript —@keyframes, GSAP, anime.js— and it is painted inside the video, frame by frame and on the video’s clock. You can also write the whole video in code, in the “Code” module.', alt: 'Over a video of noodles stir-fried in a wok, an HTML layer is added, a recipe card is written and slides in animated.', Icono: Code },
  { id: 'modelo-3d', desde: '1.9.0', titulo: '3D models', texto: 'Import a 3D object over your video, then turn, tilt and light it. Works with GLB, GLTF, OBJ and STL.', alt: 'A 3D rocket is imported over a drone shot, made smaller, tilted and spun.', Icono: Box },
  { id: 'marioneta', titulo: 'Puppet', texto: 'Pin points on a picture and move them: it bends with them and stays animated.', alt: 'A drawn alpaca moves its head and flag as the puppet points are dragged.', Icono: Shapes },
  { id: 'particulas', titulo: 'Particle text', texto: 'Type a word and a swarm of dots forms it.', alt: 'Over a burger on the grill, a swarm of dots forms the word “BRASA”.', Icono: Type },
  { id: 'contorno', desde: '1.9.0', titulo: 'Outline, shadow and glow', texto: 'They follow the silhouette: with the background removed, the person looks like a sticker.', alt: 'A woman with no background over an orange sign that reads “EN VENTA”; a white outline and a shadow appear.', Icono: Blend },
  { id: 'tapar-zona', titulo: 'Cover a face or an area', texto: 'Pixelate or blur a face, a license plate or anything else. Click “Follow” and it goes along with whatever moves.', alt: 'A face is pixelated in the Prime Cut Pro viewer and the box follows it while the person moves.', Icono: EyeOff },
  { id: 'superficie', titulo: 'Pin to a sign or screen', texto: 'Place four corners and your video stays put, with its turn and perspective, even when the camera moves.', alt: 'A burger ad is placed by its four corners on a banner and stays stuck as the camera moves.', Icono: Maximize2 },
  { id: 'camara-lenta', titulo: 'Smooth slow motion', texto: 'Lowers the speed and computes the missing frames, so it does not stutter.', alt: 'An ostrich jumps in the desert in slow motion.', Icono: Activity },
  { id: 'medidores', titulo: 'Color scopes', texto: 'RGB parade, histogram and vectorscope under the viewer while you correct.', alt: 'A family in their dining room; the color is adjusted and the RGB parade changes right away.', Icono: SlidersHorizontal },
  { id: 'tomas', desde: '1.9.0', titulo: 'Choose the best take', texto: 'Record the same thing several times. It finds the repeated sentences and keeps the best of each.', alt: 'Three takes of a woman talking; the program lists the repeated sentences, one of each is picked and the timeline is assembled.', Icono: Film },
  { id: 'cortar-texto', titulo: 'Cut by the text', texto: 'What you say appears written out: cross out what you do not need and it leaves the video.', alt: 'A woman talks to the camera; her text appears written out, several words are crossed out and leave the video.', Icono: Captions },
  { id: 'balance', desde: '1.9.0', titulo: 'Sound from side to side', texto: 'Add balance points and the sound crosses from one speaker to the other as it plays.', alt: 'A motorbike chases an ostrich and the sound balance moves from left to right.', Icono: AudioLines },
  { id: 'limpiar-video', titulo: 'Clean up noise', texto: 'Removes the grain of dark videos, light flicker and the curve of a GoPro. Your original is kept.', alt: 'A grainy night video in the jungle, and the same video cleaned up.', Icono: Sparkles },
  { id: 'video-360', titulo: '360 video', texto: 'Choose where to look, or turn it into a tiny spinning planet.', alt: 'A panorama of a lake turns into a tiny spinning planet.', Icono: Sphere },
  { id: 'lineas-de-tiempo', titulo: 'Several timelines', texto: 'The long version and the short one in the same project, with tabs. One can go inside another.', alt: 'A project with two timelines in tabs; one is placed inside the other.', Icono: Layers },
  { id: 'prerenderizar', titulo: 'Pre-render', texto: 'The bolt makes the heaviest section smooth, so it plays without stuttering.', alt: 'Three adventure clips are pre-rendered: a green line appears on the ruler and they play smoothly.', Icono: Film },
  { id: 'sonido-51', titulo: '5.1 sound', texto: 'Send each track to the speaker you want and export in 5.1.', alt: 'The mixer sends the voice to the center and the music behind, and the export switches to 5.1.', Icono: Volume2 },
  { id: 'distribuciones', titulo: 'The window, your way', texto: 'Seven layouts: for vertical video, with a large viewer, mirrored…', alt: 'The Prime Cut Pro window changes layout four times.', Icono: Maximize2 },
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
