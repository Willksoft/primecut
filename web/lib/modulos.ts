/**
 * Los módulos de la barra de arriba de Prime Cut Pro, tal como salen en la aplicación. Las cifras son las que cada
 * panel enseña en su cabecera; los textos salen del README; los iconos, los mismos de la barra de la aplicación. Cada módulo tiene un clip de su panel en
 * `public/media/modulos/<id>.mp4` (con su póster .jpg), grabado de la interfaz real.
 */
import { Blend, Blocks, Captions, Motion, Plug, Shapes, Sparkles, Sphere, Templates, Transition, Type, Video, type Icon } from '@/components/glifos'

export type Modulo = {
  id: string
  nombre: string
  icono: Icon
  cifra: string
  titulo: string
  texto: string
  partes: string[]
}

export const modulos: Modulo[] = [
  {
    id: 'graficos',
    nombre: 'Gráficos',
    icono: Blocks,
    cifra: '940 piezas',
    titulo: 'Piezas animadas para todo',
    texto:
      'Notificaciones, mensajes, carruseles, mapas, datos, productos, cristal, rótulos, cortinas y botones, en 28 categorías. Pones una y cambias textos, colores, fotos y tu logo en el panel de la derecha.',
    partes: ['Notificaciones', 'Carruseles', 'Mapas', 'Datos', 'Cristal', 'Cortinas', 'Rótulos', 'Productos'],
  },
  {
    id: 'texto',
    nombre: 'Texto',
    icono: Type,
    cifra: '296 textos animados',
    titulo: 'Textos que se mueven solos',
    texto:
      '296 textos animados, 794 estilos y 4.854 movimientos de entrada y salida por letra, palabra o línea. Escribes sobre el visor y eliges entre las letras de la aplicación, las de tu Windows y unas 2.100 libres.',
    partes: ['Animados', 'Estilos', 'Movimientos', 'Letras'],
  },
  {
    id: 'animaciones',
    nombre: 'Animaciones',
    icono: Motion,
    cifra: '1.620 animaciones',
    titulo: 'Entradas, salidas y recorridos',
    texto:
      'Al entrar, al salir y mientras dura: deslizar, rebotar, girar, caer, recorridos curvos, letra a letra y los «VFX de recorte» de los reels. Se ponen en la capa elegida con un clic, con su curva y desenfoque de movimiento.',
    partes: ['Al entrar', 'Al salir', 'Recorridos', 'Letra a letra', 'VFX de recorte'],
  },
  {
    id: 'transiciones',
    nombre: 'Transiciones',
    icono: Transition,
    cifra: '99 transiciones',
    titulo: 'De una escena a otra, con movimiento',
    texto:
      'Zoom, latigazo, giros, destellos, formas, cámara y las clásicas. Entran en el corte más cercano sin cambiar la duración del video, de 0,2 a 3 segundos, o en todos los cortes a la vez.',
    partes: ['Zoom', 'Latigazo', 'Giro', 'Cámara', 'Clásicas'],
  },
  {
    id: 'efectos',
    nombre: 'Efectos',
    icono: Sparkles,
    cifra: '408 efectos',
    titulo: 'Efectos fijos y en movimiento',
    texto:
      'Glow, 3D y volumen, glitch, VHS, ondas, confeti, película antigua y más, cada uno con su intensidad. Sobre un clip es solo suyo; en un hueco crea una capa de ajuste para todo lo de debajo.',
    partes: ['Luz fija', '3D y volumen', 'Cámara', 'Glitch', 'Película'],
  },
  {
    id: 'formas',
    nombre: 'Formas',
    icono: Shapes,
    cifra: '3.485 formas e iconos',
    titulo: 'Formas e iconos listos',
    texto:
      'Polígonos, estrellas, flores, engranajes, flechas, bocadillos y marcos en relleno, contorno, degradado o brillo, quietos o animados. Cualquier forma se convierte en puntos para editarla en el visor.',
    partes: ['Quietas', 'Animadas', 'Iconos', 'Polígonos'],
  },
  {
    id: 'materiales',
    nombre: 'Materiales',
    icono: Sphere,
    cifra: '360 materiales',
    titulo: 'Metal, cristal y luz',
    texto:
      'Orbes, degradados de luz, metal, cristal líquido e iridiscente que envuelven cada letra y cada figura. Los arrastras sobre un texto o una forma, y con «Tema e interfaz» montas la pantalla de una app.',
    partes: ['Orbes', 'Degradados', 'Metal', 'Cristal'],
  },
  {
    id: 'camaras',
    nombre: 'Cámaras',
    icono: Video,
    cifra: '32 cámaras',
    titulo: 'Cámaras para tus escenas en 3D',
    texto:
      'Tipos, lentes y movimientos: gran angular, 35, 50 y 85 mm, con acercamientos, paneos y órbitas. Cada capa tiene profundidad, así que la cámara se mueve entre ellas como en una escena de verdad.',
    partes: ['Tipos', 'Lentes', 'Movimiento'],
  },
  {
    id: 'subtitulos',
    nombre: 'Subtítulos',
    icono: Captions,
    cifra: '34 estilos y 617 captions',
    titulo: 'Subtítulos que salen de tu voz',
    texto:
      'Prime Cut escucha el video y escribe los subtítulos en tu equipo. Eliges idioma, color de realce y altura entre 34 estilos para redes, y los importas o guardas como .srt. Los captions, aparte, van palabra por palabra.',
    partes: ['Subtítulos', 'Captions', 'Por palabras', '.srt'],
  },
  {
    id: 'luts',
    nombre: 'LUTs',
    icono: Blend,
    cifra: '178 LUTs',
    titulo: 'El color con un clic',
    texto:
      'Cine, viaje, naturaleza, retrato, ciudad y noche, analógico, moda y blanco y negro, cada uno con su intensidad y un remate cálido, mate o nocturno.',
    partes: ['Cine', 'Blanco y negro', 'Tonos', 'Analógico'],
  },
  {
    id: 'plantillas',
    nombre: 'Plantillas',
    icono: Templates,
    cifra: '59 plantillas',
    titulo: 'Videos enteros para cambiar',
    texto:
      'Las fichas se mueven al pasar el cursor. Al abrir una, todas sus piezas quedan en el timeline con su audio para cambiar textos, fotos y colores. Tus montajes se guardan como plantilla propia.',
    partes: ['Vertical 9:16', 'Horizontal 16:9', 'Mis plantillas'],
  },
  {
    id: 'plugins',
    nombre: 'Plugins',
    icono: Plug,
    cifra: '7 plugins de fábrica',
    titulo: 'Herramientas que hacen el trabajo',
    texto:
      'Barrido de píxeles, cuadrícula, contador, carrusel, cursor y clic, animación de texto y título animado, con sus ajustes y vista previa. Haces los tuyos sin escribir código e instalas los que te pasen: un archivo .pcp, con doble clic.',
    partes: ['Transiciones', 'Texto', 'Animar', 'Crear', 'Instalar .pcp'],
  },
]

/** Clips de la galería: piezas reales de Gráficos sacadas cuadro a cuadro del visor (`public/media/animaciones`). */
export type Animacion = { id: string; nombre: string; categoria: string }

export const animaciones: Animacion[] = [
  { id: 'avisos', nombre: 'Avisos apilados', categoria: 'Notificaciones' },
  { id: 'mensajes', nombre: 'Conversación que va llegando', categoria: 'Mensajes' },
  { id: 'portadas', nombre: 'Portadas en 3D', categoria: 'Carruseles' },
  { id: 'globo', nombre: 'Globo que gira hasta el país', categoria: 'Mapas' },
  { id: 'oferta', nombre: 'Oferta con cuenta atrás', categoria: 'Productos' },
  { id: 'llamada', nombre: 'Llamada entrante', categoria: 'Llamadas' },
  { id: 'control', nombre: 'Centro de control', categoria: 'Cristal' },
  { id: 'barras', nombre: 'Carrera de barras', categoria: 'Datos' },
  { id: 'neon', nombre: 'Neón que se enciende', categoria: 'Efectos de texto' },
  { id: 'polaroids', nombre: 'Polaroids que caen', categoria: 'Carruseles' },
  { id: 'tarjetas', nombre: 'Anillo de tarjetas', categoria: 'Tarjetas con brillo' },
  { id: 'ruta', nombre: 'Ruta por varios lugares', categoria: 'Mapas' },
  { id: 'dona', nombre: 'Dona con leyenda', categoria: 'Datos' },
  { id: 'escribe', nombre: 'Escribe y borra', categoria: 'Textos' },
  { id: 'transforma', nombre: 'Punto, botón, barra y tarjeta', categoria: 'Transforman' },
  { id: 'encuesta', nombre: 'Encuesta', categoria: 'Redes' },
  { id: 'boton', nombre: 'Botón con clic', categoria: 'Botones' },
  { id: 'reproductor', nombre: 'Reproductor esmerilado', categoria: 'Luz y cristal' },
  { id: 'cintillo', nombre: 'Cintillo de noticias', categoria: 'Rótulos' },
  { id: 'calendario', nombre: 'Hojas que pasan hasta la fecha', categoria: 'Calendario' },
  { id: 'cifras', nombre: 'Panel de cifras', categoria: 'Pantallas' },
  { id: 'orbe', nombre: 'Esfera fluida de colores', categoria: 'Motion' },
  { id: 'arrastra', nombre: 'Arrastra una foto y suéltala', categoria: 'Clics' },
  { id: 'burbujas', nombre: 'Burbujas que se inflan', categoria: 'Cortinas' },
]
