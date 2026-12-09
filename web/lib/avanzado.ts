/** Las herramientas avanzadas de la portada. Todo sale del README de Prime Cut Pro. */
import { Activity, AudioLines, Camera, Droplet, Layers, Magnet, MaskFree, Maximize2, Pencil, Smartphone, SlidersHorizontal, Type, type Icon } from '@/components/glifos'

export type Destacado = { id: string; titulo: string; texto: string; video: string; poster: string; alt: string }

/** Los dos que se enseñan en video: recorte y seguimiento sacados con la aplicación. */
export const destacados: Destacado[] = [
  {
    id: 'quitar-fondo',
    titulo: 'Quita el fondo sin pantalla verde',
    texto: 'Separa a la persona en tu equipo, sin internet ni GPU, con el pelo y las manos suaves. Y pon textos por detrás de ella.',
    video: '/media/avanzado/quitar-fondo.mp4',
    poster: '/media/avanzado/quitar-fondo.jpg',
    alt: 'Una mujer camina; el fondo cambia por un degradado morado y la palabra «Hogar» aparece por detrás de ella.',
  },
  {
    id: 'seguimiento',
    titulo: 'Un rótulo que sigue a quien se mueve',
    texto: 'Pon el recuadro sobre algo del video y lo sigue cuadro a cuadro, también si se acerca. Las claves quedan para retocarlas.',
    video: '/media/avanzado/seguimiento.mp4',
    poster: '/media/avanzado/seguimiento.jpg',
    alt: 'Un recuadro azul sigue la cabeza de una mujer que camina y luego un rótulo con su nombre va pegado a ella.',
  },
]

export const herramientas: { titulo: string; texto: string; Icono: Icon }[] = [
  { titulo: '3D y cámaras', texto: 'Cada capa tiene profundidad. Cámaras con lentes de 24 a 135 mm: dolly, órbita, grúa, vértigo y profundidad de campo.', Icono: Camera },
  { titulo: 'Animadores de texto', texto: 'Mueve, gira, espacia, tiñe o desenfoca por letras, palabras o líneas, con sus fotogramas clave.', Icono: Type },
  { titulo: 'Pluma', texto: 'Dibuja formas con puntos y tiradores sobre el visor y transforma una figura en otra.', Icono: Pencil },
  { titulo: 'Máscaras', texto: 'Hasta ocho a la vez: círculo, estrella, texto o libre, animadas, que suman, restan o dejan lo común.', Icono: MaskFree },
  { titulo: 'Croma', texto: 'Quita el fondo verde o azul: el color se detecta solo y ajustas tolerancia, borde y reflejo.', Icono: Droplet },
  { titulo: 'Estabilizar', texto: 'Quita el temblor de la cámara en una copia: siempre puedes volver al original.', Icono: Activity },
  { titulo: 'Reencuadre automático', texto: 'Pasa un video a 9:16 moviendo el encuadre hacia donde hay movimiento y detalle.', Icono: Smartphone },
  { titulo: 'Efectos con controles', texto: '48 efectos «Pro» como los de After Effects, con transiciones de «Finalización»: cada uno con sus controles con nombre (longitud, dirección, centro, velocidad…) y una mezcla con el original.', Icono: SlidersHorizontal },
  { titulo: 'Clip compuesto', texto: 'Junta varios clips en uno que se mueve y se anima entero; con doble clic editas lo de dentro.', Icono: Layers },
  { titulo: 'Enlazar capas', texto: 'Una capa sigue a otra (se mueve, crece y gira con ella) o se recorta con su forma.', Icono: Magnet },
  { titulo: 'Esquinas', texto: 'Pega una imagen en una pantalla o un cartel arrastrando sus cuatro puntos.', Icono: Maximize2 },
  { titulo: 'Voz y sonido', texto: 'Cambia la voz, ecualiza, reduce el ruido y baja la música cuando alguien habla.', Icono: AudioLines },
]
