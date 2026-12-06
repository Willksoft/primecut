/** Textos de la web. Todo sale del README y del PRD de Prime Cut Pro: nada inventado. */
import type { Captura } from './capturas'

export type Funcion = {
  slug: string
  nombre: string
  titulo: string
  resumen: string
  seoTitulo: string
  seoDescripcion: string
  claves: string[]
  captura: Captura
  alt: string
  oscura?: boolean
  puntos: string[]
  apartados: { titulo: string; texto: string }[]
}

export const funciones: Funcion[] = [
  {
    slug: 'editor-de-video',
    nombre: 'Corte rápido',
    titulo: 'Corta en segundos',
    resumen:
      'Timeline magnético: al borrar, el hueco se cierra solo. Divide, recorta hasta el cursor y quita los silencios de golpe, todo con el teclado.',
    seoTitulo: 'Editor de video para Windows con timeline magnético',
    seoDescripcion:
      'Corta videos rápido en Windows: timeline magnético, 64 pistas de video y 64 de audio, quitar silencios, multicámara y exportación sin recodificar.',
    claves: ['editor de video para Windows', 'cortar video', 'quitar silencios', 'timeline magnético', 'multicámara'],
    captura: 'timeline',
    alt: 'Timeline de Prime Cut Pro con clips en varias pistas y el cabezal de reproducción.',
    oscura: true,
    puntos: ['64 pistas de video y 64 de audio', 'Multicámara sincronizada por el sonido', 'Exporta sin recodificar cuando el material lo permite'],
    apartados: [
      {
        titulo: 'Atajos para no soltar el teclado',
        texto:
          'S divide en el cursor, Q y W recortan hasta el cursor, Supr borra y cierra el hueco, X quita los silencios. Cada tecla se puede cambiar en Ajustes.',
      },
      {
        titulo: 'Imán de pista',
        texto:
          'Con el imán encendido, al borrar se cierra el hueco. Apagado, queda espacio vacío y colocas los clips donde quieras. Ajuste pega lo que arrastras a los cortes.',
      },
      {
        titulo: 'Montaje de verdad',
        texto:
          'Marcadores, grupos, clips compuestos, pantalla dividida y multicámara que se alinea sola por el sonido. Con dos cámaras o más, las teclas 1, 2… eligen cuál se ve.',
      },
      {
        titulo: 'Sin tocar tus originales',
        texto:
          'La edición no es destructiva: tus videos nunca se modifican. Las vistas previas y formas de onda se guardan en caché para que reabrir un proyecto sea inmediato.',
      },
    ],
  },
  {
    slug: 'motion-graphics',
    nombre: 'Motion graphics',
    titulo: 'Motion graphics sin saber de animación',
    resumen:
      'Botones, notificaciones, mensajes, carruseles, mapas, datos y cortinas. Elige una pieza, cambia textos, colores, fotos y tu logo, y ya está en el video.',
    seoTitulo: 'Motion graphics listos para tus videos, sin After Effects',
    seoDescripcion:
      '846 piezas animadas y 26 proyectos listos para personalizar con tus textos, colores, fotos y logo. Crea anuncios animados en Windows sin saber de animación.',
    claves: ['motion graphics', 'plantillas de video animadas', 'anuncio animado', 'animaciones para video', 'sin After Effects'],
    captura: 'catalogo',
    alt: 'Catálogo de gráficos con botones animados: píldora con halo, borde degradado, nebulosa y más.',
    oscura: true,
    puntos: ['846 piezas, muchas con su sonido', 'Fotogramas clave en cualquier propiedad', 'Cristal, metal y brillo en textos y formas'],
    apartados: [
      {
        titulo: 'Cada diseño, una vez',
        texto:
          'En el catálogo no hay copias: color, fondo y acabado son ajustes de la pieza. Cambias textos, colores, fotos con su encuadre, tu logo y la letra desde el panel.',
      },
      {
        titulo: '26 proyectos listos',
        texto:
          'Abre un proyecto y quedan todas sus piezas en el timeline, con su audio. Cambias lo que quieras y lo guardas como base para el siguiente.',
      },
      {
        titulo: 'Animar sin fotogramas clave',
        texto:
          'Entradas, salidas y movimiento mientras dura. Cuando quieras más control, cualquier propiedad tiene sus claves y su curva, con trayectorias curvas y desenfoque de movimiento.',
      },
      {
        titulo: 'Materiales y luz',
        texto:
          'Metal, cristal, cristal líquido, iridiscente y borde de luz en textos y formas, todos animables. Resplandor, sombra y desenfoque por capa.',
      },
    ],
  },
  {
    slug: 'subtitulos-automaticos',
    nombre: 'Subtítulos',
    titulo: 'Subtítulos que salen de tu voz',
    resumen:
      'Prime Cut escucha el video y escribe los subtítulos. Corta el video borrando frases del texto, añade un narrador o importa tu archivo .srt.',
    seoTitulo: 'Subtítulos automáticos desde la voz, sin internet',
    seoDescripcion:
      'Genera subtítulos automáticos a partir de la voz en tu equipo, sin internet después de la primera descarga. 58 estilos de texto, .srt, narrador y cortar por el texto.',
    claves: ['subtítulos automáticos', 'transcribir video', 'archivo srt', 'cortar por el texto', 'narrador'],
    captura: 'subtitulos',
    alt: 'Video de una mujer al teléfono con un subtítulo que resalta la palabra que se dice.',
    puntos: ['58 estilos de texto con animación', 'Música que baja sola cuando alguien habla', 'Voz en off, ruido y ecualizador'],
    apartados: [
      {
        titulo: 'En tu equipo',
        texto:
          'El modelo de voz se descarga una vez (148 MB) y después funciona sin internet. Revisa siempre el resultado, sobre todo con ruido o música de fondo.',
      },
      {
        titulo: 'Cortar por el texto',
        texto: 'Borra una frase de la transcripción y desaparece del video. Así se limpia una entrevista o un curso en minutos.',
      },
      {
        titulo: 'Texto con estilo',
        texto: '58 estilos con sus animaciones y miles de letras. Los subtítulos se guardan y se importan como .srt.',
      },
      {
        titulo: 'Sonido limpio',
        texto: 'Fundidos, música que baja con la voz, voz en off, narrador, reducción de ruido y ecualizador.',
      },
    ],
  },
  {
    slug: 'color-y-efectos',
    nombre: 'Color y efectos',
    titulo: 'Color, efectos y transiciones',
    resumen:
      'Aplica un LUT o un look con un clic, quita el fondo verde con el croma y anima máscaras. Sobre un clip, el efecto es solo suyo; en un hueco, afecta a todo lo de abajo.',
    seoTitulo: 'LUTs, croma, máscaras y transiciones para tus videos',
    seoDescripcion:
      'Corrección de color, LUTs, croma, máscaras, perspectiva, estabilizar y más de cien transiciones en un editor de video gratis para Windows.',
    claves: ['LUTs', 'croma pantalla verde', 'transiciones de video', 'corrección de color', 'máscaras de video'],
    captura: 'escenaNoir',
    alt: 'Carretera de montaña con el look Noir en blanco y negro.',
    puntos: ['LUTs, curvas y fusión', 'Croma, máscaras y perspectiva', 'Estabilizar y reencuadre automático'],
    apartados: [
      {
        titulo: 'Color',
        texto:
          'Exposición, contraste, saturación y temperatura en el panel de la derecha. Los videos HDR se convierten solos a colores normales.',
      },
      {
        titulo: 'Efectos y transiciones',
        texto:
          'Efectos fijos y en movimiento, transiciones y capas de ajuste. Un efecto en un hueco actúa sobre todo lo que tenga debajo.',
      },
      {
        titulo: 'Croma y máscaras',
        texto: 'Quita una pantalla verde, recorta con una máscara animada o pon un clip en perspectiva sobre otro.',
      },
      {
        titulo: 'Seguimiento y reencuadre',
        texto: 'Capas que siguen a otra, reencuadre automático para pasar de horizontal a vertical y estabilizar.',
      },
    ],
  },
  {
    slug: 'agentes-de-ia',
    nombre: 'Agentes de IA',
    titulo: 'Pídelo por escrito',
    resumen:
      'Conecta Claude Code, Codex, Gemini, Cursor u otro agente y escribe lo que quieres. El agente arma el proyecto con capas, textos y sonido, y tú lo retocas en el timeline.',
    seoTitulo: 'Crea videos con agentes de IA en tu editor',
    seoDescripcion:
      'Conecta Claude Code, Codex, Gemini, Cursor, VS Code, Windsurf u OpenCode a Prime Cut Pro y crea proyectos de video escribiendo lo que quieres. Todo se deshace con Ctrl+Z.',
    claves: ['crear video con IA', 'agentes de IA', 'MCP', 'editor de video con IA', 'Claude Code', 'Cursor', 'Codex', 'Gemini CLI'],
    captura: 'escenaProducto',
    alt: 'Escena de un anuncio con unos auriculares sobre una mesa y un titular que aparece.',
    puntos: ['Funciona con Claude Code, Codex, Gemini, Cursor, VS Code, Windsurf, Antigravity y OpenCode', 'Servidor MCP y consola incluidos', 'Todo se deshace con Ctrl+Z'],
    apartados: [
      {
        titulo: 'Tú decides',
        texto:
          'Lo enciendes y lo apagas desde el botón Agentes. Encendido, la IA puede ver la ventana, hacer clic, arrastrar y cambiar el proyecto abierto. Si no lo activas, ninguna IA toca la aplicación.',
      },
      {
        titulo: 'Proyectos en capas',
        texto: 'El agente crea formas, textos, fotos y fotogramas clave con nombre, como si lo hubieras hecho tú. Luego lo retocas a mano.',
      },
      {
        titulo: 'MCP y consola',
        texto: 'Prime Cut Pro trae su servidor MCP y una consola para crear y cambiar proyectos .primecut escribiendo.',
      },
      {
        titulo: 'Sin perder nada',
        texto: 'Cada cambio del agente queda en el historial: Ctrl+Z lo deshace como cualquier otro.',
      },
    ],
  },
  {
    slug: 'exportar-video',
    nombre: 'Exportar',
    titulo: 'Exporta para cada red',
    resumen:
      'Elige YouTube, Reels y TikTok, cuadrado o solo audio. El formato del proyecto cambia entre 16:9, 9:16, 1:1 y 4:5 sin rehacer nada.',
    seoTitulo: 'Exporta video para YouTube, Reels y TikTok hasta 4K',
    seoDescripcion:
      'Exporta en MP4, MOV, MKV, WebM o GIF con H.264, HEVC, AV1 o ProRes, hasta 4K a 60 fps. Preajustes para YouTube, Reels, TikTok y formato cuadrado.',
    claves: ['exportar video 4K', 'video para Reels', 'video para TikTok', 'exportar sin recodificar', 'convertir video'],
    captura: 'exportar',
    alt: 'Ventana Exportar con preajustes para YouTube 1080p, Reels y TikTok, cuadrado y solo audio.',
    oscura: true,
    puntos: ['De 720p a 4K y de 24 a 60 fotogramas', 'Cola de exportación que sigue al cerrar', 'Lo que ves es lo que se exporta'],
    apartados: [
      {
        titulo: 'Tres maneras',
        texto:
          'Sin recodificar copia el video y solo recodifica los bordes de cada corte. Instantáneo no recodifica nada. Recodificar admite cualquier formato y mezcla.',
      },
      {
        titulo: 'Todos los formatos',
        texto: 'MP4 (H.264, HEVC, AV1), MOV (H.264, HEVC, ProRes, DNxHR), MKV, WebM, AVI, MXF y GIF. Audio en MP3, M4A, WAV, FLAC y Opus.',
      },
      {
        titulo: 'Capítulos y tramos',
        texto: 'Exporta solo el tramo marcado con I y O. Los marcadores se guardan como capítulos y la lista se copia para la descripción de YouTube.',
      },
      {
        titulo: 'Nunca sobrescribe',
        texto: 'Si el nombre ya existe, el archivo nuevo se numera. Tu trabajo anterior no se pierde.',
      },
    ],
  },
]

export const porSlug = (slug: string) => funciones.find((f) => f.slug === slug)

export const cifras = [
  { valor: 846, sufijo: '', texto: 'piezas animadas' },
  { valor: 26, sufijo: '', texto: 'proyectos listos' },
  { valor: 128, sufijo: '', texto: 'pistas: 64 de video y 64 de audio' },
  { valor: 4, sufijo: 'K', texto: 'a 60 fotogramas por segundo' },
]

/** Los tramos de la demo del timeline: cada uno es una escena real del visor. */
export const tramos: { captura: Captura; nombre: string; pista: 'video' | 'grafico' | 'texto'; desde: number; hasta: number }[] = [
  { captura: 'escenaProducto', nombre: 'Producto', pista: 'video', desde: 0, hasta: 15 },
  { captura: 'escenaSubtitulos', nombre: 'Subtítulos', pista: 'texto', desde: 15, hasta: 30 },
  { captura: 'escenaPublicacion', nombre: 'Publicación con foto', pista: 'grafico', desde: 30, hasta: 46 },
  { captura: 'escenaNoir', nombre: 'Look Noir', pista: 'video', desde: 46, hasta: 60 },
  { captura: 'escenaVideo', nombre: 'Plano a pantalla completa', pista: 'video', desde: 60, hasta: 72 },
  { captura: 'escenaFormatos', nombre: 'Cambio de formato', pista: 'grafico', desde: 72, hasta: 88 },
  { captura: 'escenaCierre', nombre: 'Cierre de marca', pista: 'texto', desde: 88, hasta: 100 },
]

export const pasos = [
  { titulo: 'Instala', texto: 'Descarga el instalador y ábrelo. No pide permisos de administrador y crea los accesos en Inicio y en el escritorio.' },
  { titulo: 'Importa o elige un proyecto', texto: 'Arrastra tus videos, fotos y música, o abre uno de los 26 proyectos listos y cambia los textos.' },
  { titulo: 'Exporta', texto: 'Pulsa Ctrl+E, elige la red y guarda el video en tu equipo.' },
]

export const incluye = [
  'Editor completo con timeline magnético',
  '846 piezas animadas y 26 proyectos',
  'Subtítulos automáticos y narrador',
  'LUTs, croma, máscaras y fotogramas clave',
  'Control por agentes de IA',
  'Exportación hasta 4K',
]

export const preguntas = [
  { p: '¿De verdad es gratis?', r: 'Sí. Descargas el instalador y usas todas las funciones, sin cuenta ni suscripción.' },
  {
    p: '¿Mis videos se suben a algún sitio?',
    r: 'No. Todo pasa en tu equipo: sin cuenta, sin nube y sin telemetría. Los proyectos se guardan en Documentos\\Prime Cut Pro.',
  },
  { p: '¿Funciona en Mac o en el móvil?', r: 'No. Prime Cut Pro es solo para Windows 10 y 11 de 64 bits.' },
  {
    p: '¿Qué es FFmpeg y qué instalador elijo?',
    r: 'FFmpeg es el programa que lee y escribe los videos. Si no sabes si lo tienes, elige el instalador con FFmpeg: lo lleva dentro y no tienes que instalar nada más.',
  },
  {
    p: '¿Necesito saber de edición o de animación?',
    r: 'No. Puedes partir de un proyecto listo y cambiar textos, colores, fotos y logo. La ayuda de la aplicación tiene guías paso a paso con buscador.',
  },
  {
    p: '¿Cómo funcionan los agentes de IA?',
    r: 'Activas Agentes en la aplicación y conectas Claude Code, Codex, Gemini, Cursor, VS Code, Windsurf, Antigravity, OpenCode o Claude Desktop. El agente puede ver la ventana y cambiar el proyecto abierto, y todo se deshace con Ctrl+Z. Si no lo activas, no hace nada.',
  },
  {
    p: '¿Los subtítulos automáticos necesitan internet?',
    r: 'Solo la primera vez, para descargar el modelo de voz (148 MB). Después funcionan sin conexión.',
  },
  {
    p: '¿Qué formatos puedo exportar?',
    r: 'MP4, MOV, MKV, WebM, AVI, MXF y GIF, con H.264, HEVC, AV1, ProRes o DNxHR, de 720p a 4K y de 24 a 60 fotogramas. También solo audio en MP3, M4A, WAV, FLAC y Opus.',
  },
  {
    p: '¿Cómo actualizo?',
    r: 'Descarga el instalador nuevo y ábrelo encima del que tienes. Tus proyectos siguen en Documentos\\Prime Cut Pro.',
  },
]

export const galeria: { captura: Captura; nombre: string; alt: string }[] = [
  { captura: 'escenaProducto', nombre: 'Anuncio de producto', alt: 'Unos auriculares sobre una mesa con un titular que aparece.' },
  { captura: 'escenaPublicacion', nombre: 'Post para redes', alt: 'Una publicación con la foto de un perro sobre un fondo desenfocado.' },
  { captura: 'escenaFormatos', nombre: 'Formato para Reels', alt: 'Foto de amigos en una cafetería con los formatos 16:9, 9:16, 1:1 y 4:5.' },
  { captura: 'escenaNoir', nombre: 'Look de cine', alt: 'Carretera de montaña en blanco y negro.' },
  { captura: 'escenaVideo', nombre: 'Video con persona', alt: 'Un hombre hablando por teléfono en la calle.' },
  { captura: 'escenaSubtitulos', nombre: 'Subtítulos que se resaltan', alt: 'Una mujer al teléfono con un subtítulo resaltado.' },
  { captura: 'escenaCierre', nombre: 'Cierre de marca', alt: 'Cierre con el logo de Prime Cut Pro.' },
]
