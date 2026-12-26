/** Las herramientas avanzadas de la portada. Todo sale del README de Prime Cut Pro. */
import { Activity, AudioLines, Blend, Box, Camera, Captions, Code, Droplet, EyeOff, Film, Layers, Magnet, MaskFree, Maximize2, Pencil, Smartphone, Shapes, SlidersHorizontal, Sparkles, Sphere, Type, Volume2, type Icon } from '@/components/glifos'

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

/** Una función grabada en video: el clip es /media/avanzado/<id>.mp4 (los graba tools/tutoriales/avanzadas.mjs). */
export type ClipEnAccion = { id: string; titulo: string; texto: string; alt: string; Icono: Icon; /** La versión que lo estrena: hasta que se publique, lo avisa. */ desde?: string }

/** Lo que se enseña en movimiento en la portada y en «Tapar y seguir». */
export const enAccion: ClipEnAccion[] = [
  { id: 'clips-cortos', desde: '1.10.0', titulo: 'Clips cortos', texto: 'De un video largo salen sus mejores momentos, en vertical, siguiendo a quien habla y con captions.', alt: 'Un podcast en Prime Cut Pro; la ventana «Clips cortos» propone los mejores momentos y cada uno queda en vertical con captions.', Icono: Captions },
  { id: 'al-ritmo', desde: '1.10.0', titulo: 'Video al ritmo', texto: 'Elige una canción y tus videos y fotos cambian de plano en cada golpe.', alt: 'La ventana «Video al ritmo» con una canción y seis videos; al montarlos, el timeline queda con un plano en cada golpe.', Icono: AudioLines },
  { id: 'capa-html', desde: '1.10.0', titulo: 'HTML animado', texto: 'Escribe HTML, CSS y JavaScript —@keyframes, GSAP, anime.js— y se pinta dentro del video, cuadro a cuadro y con el reloj del video. También se puede escribir el video entero en código, en el módulo «Código».', alt: 'Sobre un video de fideos salteados en un wok, se pone una capa HTML, se escribe una tarjeta de receta y entra animada.', Icono: Code },
  { id: 'modelo-3d', desde: '1.9.0', titulo: 'Modelos 3D', texto: 'Importa un objeto 3D sobre tu video y gíralo, inclínalo e ilumínalo. Admite GLB, GLTF, OBJ y STL.', alt: 'Un cohete en 3D se importa sobre una toma de dron, se hace más pequeño, se inclina y gira.', Icono: Box },
  { id: 'marioneta', titulo: 'Marioneta', texto: 'Clava puntos en una imagen y muévelos: se dobla con ellos y queda animada.', alt: 'Una alpaca dibujada mueve la cabeza y la bandera al arrastrar los puntos de la marioneta.', Icono: Shapes },
  { id: 'particulas', titulo: 'Texto de partículas', texto: 'Escribe una palabra y un enjambre de puntos la forma.', alt: 'Sobre una hamburguesa a la parrilla, un enjambre de puntos forma la palabra «BRASA».', Icono: Type },
  { id: 'contorno', desde: '1.9.0', titulo: 'Contorno, sombra y resplandor', texto: 'Siguen la silueta: con el fondo quitado, la persona queda recortada como una pegatina.', alt: 'Una mujer sin fondo sobre un cartel naranja que dice «EN VENTA»; le aparece un contorno blanco y una sombra.', Icono: Blend },
  { id: 'tapar-zona', titulo: 'Tapar una cara o una zona', texto: 'Pixela o desenfoca una cara, una matrícula o lo que quieras. Pulsa «Seguir» y va con lo que se mueve.', alt: 'Una cara se pixela en el visor de Prime Cut Pro y el recuadro la sigue mientras la persona se mueve.', Icono: EyeOff },
  { id: 'superficie', titulo: 'Pegar a un cartel o pantalla', texto: 'Coloca cuatro esquinas y tu video queda pegado, con su giro y su perspectiva, aunque se mueva la cámara.', alt: 'Un anuncio de hamburguesa se coloca por sus cuatro esquinas sobre un cartel y se queda pegado al mover la cámara.', Icono: Maximize2 },
  { id: 'camara-lenta', titulo: 'Cámara lenta fluida', texto: 'Baja la velocidad y calcula los cuadros que faltan, para que no vaya a saltos.', alt: 'Un avestruz salta en el desierto a cámara lenta.', Icono: Activity },
  { id: 'medidores', titulo: 'Medidores de color', texto: 'Parada RGB, histograma y vectorscopio debajo del visor, mientras corriges.', alt: 'Una familia en su comedor; se ajusta el color y la parada RGB cambia al momento.', Icono: SlidersHorizontal },
  { id: 'tomas', desde: '1.9.0', titulo: 'Elegir la mejor toma', texto: 'Graba lo mismo varias veces. Encuentra las frases repetidas y se queda con la mejor de cada una.', alt: 'Tres tomas de una mujer hablando; el programa lista las frases repetidas, se elige una de cada y el timeline queda montado.', Icono: Film },
  { id: 'cortar-texto', titulo: 'Cortar por el texto', texto: 'Lo que dices sale escrito: tacha lo que sobra y desaparece del video.', alt: 'Una mujer habla a cámara; su texto aparece escrito, se tachan varias palabras y se quitan del video.', Icono: Captions },
  { id: 'balance', desde: '1.9.0', titulo: 'Sonido de un lado al otro', texto: 'Pon puntos de balance y el sonido cruza de un altavoz al otro mientras suena.', alt: 'Una moto persigue a un avestruz y el balance del sonido pasa de la izquierda a la derecha.', Icono: AudioLines },
  { id: 'limpiar-video', titulo: 'Limpiar el ruido', texto: 'Quita el grano de los videos oscuros, el parpadeo de las luces y la curva de una GoPro. El original se conserva.', alt: 'Un video de noche en la selva, con grano, y el mismo video limpio.', Icono: Sparkles },
  { id: 'video-360', titulo: 'Video 360', texto: 'Elige hacia dónde se mira o conviértelo en un planeta pequeño que gira.', alt: 'Una panorámica de un lago se convierte en un planeta pequeño que gira.', Icono: Sphere },
  { id: 'lineas-de-tiempo', titulo: 'Varias líneas de tiempo', texto: 'La versión larga y la corta en un mismo proyecto, con pestañas. Una puede ir dentro de otra.', alt: 'Un proyecto con dos líneas de tiempo en pestañas; una se pone dentro de la otra.', Icono: Layers },
  { id: 'prerenderizar', titulo: 'Prerenderizar', texto: 'El rayo deja fluido el tramo más pesado para verlo sin tirones.', alt: 'Tres clips de aventura se prerenderizan: aparece una línea verde en la regla y se reproducen fluidos.', Icono: Film },
  { id: 'sonido-51', titulo: 'Sonido 5.1', texto: 'Manda cada pista al altavoz que quieras y exporta en 5.1.', alt: 'El mezclador manda la voz al centro y la música detrás, y la exportación se cambia a 5.1.', Icono: Volume2 },
  { id: 'distribuciones', titulo: 'La ventana, a tu manera', texto: 'Siete distribuciones: para video vertical, con el visor grande, en espejo…', alt: 'La ventana de Prime Cut Pro cambia de distribución cuatro veces.', Icono: Maximize2 },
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
  { titulo: 'Esquinas', texto: 'Pega una imagen en una pantalla o un cartel con sus cuatro puntos, y que los siga si se mueven.', Icono: Maximize2 },
  { titulo: 'Voz y sonido', texto: 'Cambia la voz, ecualiza, reduce el ruido y baja la música cuando alguien habla.', Icono: AudioLines },
]
