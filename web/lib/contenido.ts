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
      '921 piezas animadas y 58 plantillas para personalizar con tus textos, colores, fotos y logo. Importa y exporta Lottie y SVG. Crea anuncios animados en Windows sin saber de animación.',
    claves: ['motion graphics', 'plantillas de video animadas', 'anuncio animado', 'animaciones para video', 'sin After Effects', 'Lottie', 'importar SVG'],
    captura: 'catalogo',
    alt: 'Catálogo de gráficos con botones animados: píldora con halo, borde degradado, nebulosa y más.',
    oscura: true,
    puntos: ['921 piezas, muchas con su sonido', 'Importa y exporta Lottie, e importa SVG', 'Elige varias capas y alinéalas'],
    apartados: [
      {
        titulo: 'Cada diseño, una vez',
        texto:
          'En el catálogo no hay copias: color, fondo y acabado son ajustes de la pieza. Cambias textos, colores, fotos con su encuadre, tu logo y la letra desde el panel.',
      },
      {
        titulo: '58 plantillas',
        texto:
          'Abre una plantilla y quedan todas sus piezas en el timeline, con su audio. Cambias lo que quieras y guardas tu montaje como plantilla propia. Sus fondos, textos y movimientos también salen sueltos en «De plantillas».',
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
      {
        titulo: 'Lottie y SVG',
        texto:
          'Arrastra un .json, .lottie o .svg y entra en capas que puedes cambiar. Tus capas también se guardan como Lottie; antes se avisa de lo que Lottie no puede llevar.',
      },
      {
        titulo: 'Pantallas de aplicación',
        texto:
          'Con «Tema e interfaz» montas la pantalla de una app con componentes y seis temas, y le pones gestos de clic, toque, escribir o desplazar, con fotogramas clave que puedes retocar.',
      },
      {
        titulo: 'Varias capas a la vez',
        texto:
          'Elige varias con Mayús o con un recuadro y muévelas juntas. «Alinear y repartir» las alinea por un borde o por el centro, deja huecos iguales o las ordena en fila, columna o cuadrícula.',
      },
      {
        titulo: 'Letras para todo',
        texto:
          'Las de la aplicación, las de tu Windows y unas 2.100 libres, con buscador y favoritos. Importa tus .ttf u .otf y viajan dentro del proyecto. Las que usan las plantillas salen primero.',
      },
    ],
  },
  {
    slug: 'plantillas',
    nombre: 'Plantillas',
    titulo: '58 plantillas que abres y cambias',
    resumen:
      'Anuncios, reels, lanzamientos de apps, inmobiliarias y promos en 16:9, 9:16 y 4:5. Al abrir una, quedan todas sus piezas en el timeline para cambiar textos, colores, fotos y duración.',
    seoTitulo: 'Plantillas de video editables en capas, gratis para Windows',
    seoDescripcion:
      '58 plantillas de video en Prime Cut Pro: anuncios, reels, lanzamientos y promos en 16:9, 9:16 y 4:5. Se abren en capas en el timeline para cambiar textos, colores, fotos y duración.',
    claves: ['plantillas de video', 'plantillas editables', 'plantillas para reels', 'plantilla de anuncio', 'plantillas en capas', 'video para redes'],
    captura: 'plantillas',
    alt: 'Panel de plantillas de Prime Cut Pro con fichas como «Atención», «Que el trabajo fluya» y «Reel inmobiliario», con su formato, su duración y sus piezas.',
    oscura: true,
    puntos: ['58 plantillas en 16:9, 9:16 y 4:5', 'Cada una se abre en capas en el timeline', 'Guarda tu montaje como plantilla propia'],
    apartados: [
      {
        titulo: 'Se ven en movimiento',
        texto:
          'En el módulo Plantillas y en la pantalla de inicio, cada ficha se mueve al pasar el cursor y dice su formato, su duración y cuántas piezas trae.',
      },
      {
        titulo: 'Todo en capas',
        texto:
          'Al abrir una, quedan todas sus piezas en el timeline: textos, formas, fotos, piezas animadas y sonido, cada una con su nombre y sus fotogramas clave.',
      },
      {
        titulo: 'No pisa lo tuyo',
        texto: 'Si lo que tienes abierto ya tiene algo, la plantilla se abre en un proyecto nuevo.',
      },
      {
        titulo: 'Para cada red',
        texto:
          'Reels verticales con subtítulos de palabras clave, anuncios apaisados de apps y servicios, recorridos inmobiliarios y promos con música, en 16:9, 9:16 y 4:5.',
      },
      {
        titulo: 'Tu propia plantilla',
        texto: 'Cuando un montaje te guste, «Guardar este montaje» lo deja entre tus plantillas para empezar el próximo desde ahí.',
      },
      {
        titulo: 'Piezas sueltas',
        texto: 'Los fondos, partes de interfaz, textos, acabados y movimientos de cada plantilla también salen sueltos en «De plantillas», para usarlos en tus videos.',
      },
    ],
  },
  {
    slug: 'animacion-3d',
    nombre: '3D y cámaras',
    titulo: '3D, cámaras y fotogramas clave',
    resumen:
      'Cada capa tiene profundidad y giro en 3D. Pon una cámara con su lente, muévela con un movimiento hecho y anima cualquier propiedad con su curva, como en After Effects.',
    seoTitulo: 'Animación 3D, cámaras y fotogramas clave en un editor gratis',
    seoDescripcion:
      'Prime Cut Pro anima en 3D: profundidad en cada capa, 32 cámaras con lentes de 24 a 135 mm, movimientos de dolly, órbita y grúa, profundidad de campo, fotogramas clave con curvas y animadores de texto.',
    claves: ['animación 3D', 'cámara 3D', 'fotogramas clave', 'keyframes', 'animadores de texto', 'alternativa a After Effects', 'profundidad de campo'],
    captura: 'camaras',
    alt: 'Módulo Cámaras de Prime Cut Pro con fichas de tipos de cámara y lentes, junto al visor con una esfera en una escena clara.',
    oscura: true,
    puntos: ['32 cámaras: tipos, lentes, movimientos y enfoque', 'Profundidad, inclinación y giro en 3D en cada capa', '1.534 animaciones y animadores de texto'],
    apartados: [
      {
        titulo: '3D de verdad',
        texto:
          'Cada capa tiene profundidad (eje Z), inclinación y giro en 3D, con sus claves y sus curvas. Se ve igual en el visor que al exportar.',
      },
      {
        titulo: 'Cámaras',
        texto:
          'De un nodo, que miras hacia donde quieras, o de dos, que siempre miran a un punto. Lentes de 24 a 135 mm que cambian la perspectiva y profundidad de campo: retrato, fondo suave, macro o todo nítido.',
      },
      {
        titulo: 'Movimientos hechos',
        texto:
          'Dolly, travelling, órbita, grúa, vértigo, cámara en mano, rack focus y paneo, con fotogramas clave que puedes retocar. Se arrastran al timeline o se ponen con un clic.',
      },
      {
        titulo: 'Vistas de cámara',
        texto:
          'Mira la escena por la cámara activa o desde delante, detrás, los lados o arriba, o gírala con el ratón, con un esquema de las capas en 3D. Solo cambia cómo lo ves.',
      },
      {
        titulo: 'Cualquier propiedad con su curva',
        texto:
          'Posición, escala, giro, opacidad, anclaje e inclinación; esquinas y borde de las formas; tamaño y espaciado de los textos. Trayectorias curvas con tiradores en el visor y desenfoque de movimiento.',
      },
      {
        titulo: 'Animadores de texto',
        texto:
          'Mover, girar, estirar, espaciar, teñir o desenfocar repartido por letras, palabras o líneas, atado a la entrada, a la salida o sin parar, como en After Effects.',
      },
      {
        titulo: 'Pluma y formas',
        texto:
          'Dibuja con puntos y tiradores sobre el visor y transforma una figura en otra. Trazos que se dibujan solos, repetidor en fila, abanico o espiral, y deformadores.',
      },
      {
        titulo: 'Capas enlazadas',
        texto:
          'Una capa sigue a otra (se mueve, crece y gira con ella) o se recorta con una forma o un texto. Máscaras animadas y cristal que desenfoca lo de detrás.',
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
    slug: 'quitar-fondo',
    nombre: 'Quitar fondo',
    titulo: 'Quita el fondo sin pantalla verde',
    resumen:
      'Separa a una persona del fondo en tu equipo, sin internet ni GPU, y pon textos por detrás de ella. Con el seguimiento, un rótulo va pegado a lo que se mueve.',
    seoTitulo: 'Quitar el fondo de un video sin pantalla verde, en Windows',
    seoDescripcion:
      'Quita el fondo de un video sin croma, sin internet y sin GPU, con el pelo y las manos suaves. Pon textos detrás de la persona y haz que un rótulo siga a lo que se mueve.',
    claves: ['quitar fondo de video', 'eliminar fondo de video', 'texto detrás de una persona', 'seguimiento de movimiento', 'croma'],
    captura: 'quitarFondo',
    alt: 'Tres cuadros de la misma toma: el original, la persona con el fondo quitado y la palabra «Hogar» por detrás de ella, y un rótulo que la sigue.',
    oscura: true,
    puntos: ['Sin pantalla verde, sin internet y sin GPU', 'Textos, formas y fotos por detrás de la persona', 'Seguimiento: un rótulo pegado a lo que se mueve'],
    apartados: [
      {
        titulo: 'Sin pantalla verde',
        texto:
          'Separa a una persona del fondo con el pelo, las manos y las telas finas con transparencia suave y estable de un cuadro al siguiente. Se analiza una vez, en segundo plano (unos minutos en un video de 40 s), y luego quitas y vuelves a poner el fondo al instante.',
      },
      {
        titulo: 'Por detrás de la persona',
        texto:
          'Un texto, una forma, una pieza, una foto o un video pueden ir «Detrás de» la persona: la palabra pasa por detrás de ella, también con varias capas y con el movimiento y las claves del video.',
      },
      {
        titulo: 'Bordes a tu medida',
        texto: 'Contrae o expande el borde, suavízalo, difumínalo y quita el halo de color. Lo que ves en el visor es lo que se exporta.',
      },
      {
        titulo: 'Seguimiento',
        texto:
          'En la pestaña Animar de un texto, un sticker o una imagen, pon el recuadro sobre algo del video y lo sigue cuadro a cuadro, también si se acerca. Funciona mejor si lo elegido tiene dibujo propio y no queda tapado.',
      },
      {
        titulo: 'Croma, si lo tienes',
        texto: 'Con fondo verde o azul, el color se detecta solo y ajustas la tolerancia, el borde y el reflejo.',
      },
      {
        titulo: 'Lo que no hace',
        texto:
          'Es un modelo de retrato, pensado para personas: no se ha probado con objetos, animales ni grupos, y no sustituye a un croma bien hecho.',
      },
    ],
  },
  {
    slug: 'agentes-de-ia',
    nombre: 'Agentes de IA',
    titulo: 'Pídelo por escrito',
    resumen:
      'Abre la pantalla Agente, escribe el video que quieres y la IA lo monta con capas, textos y sonido mientras ves cómo avanza. También funciona con Claude Code, Codex, Gemini, Cursor y otros agentes.',
    seoTitulo: 'Crea videos con IA: escribe lo que quieres y se monta solo',
    seoDescripcion:
      'Pantalla Agente en Prime Cut Pro: describe el video y la IA lo monta en capas, lo revisa y te lo entrega. Usa tu clave de Anthropic, OpenAI, Google y otros, o un modelo en tu equipo. Todo se deshace con Ctrl+Z.',
    claves: ['crear video con IA', 'agentes de IA', 'MCP', 'editor de video con IA', 'recrear video', 'Claude Code', 'Cursor', 'Codex', 'Gemini CLI'],
    captura: 'agenteTrabajando',
    alt: 'Pantalla Agente de Prime Cut Pro trabajando: la bitácora con lo que hace, los cuadros que mira, la vista previa y el timeline del video que monta.',
    oscura: true,
    puntos: ['Pantalla Agente con tu propia clave o un modelo local', 'Recrea un video de referencia en capas', 'Funciona con Claude Code, Codex, Gemini, Cursor, VS Code, Windsurf, Antigravity y OpenCode', 'Todo se deshace con Ctrl+Z'],
    apartados: [
      {
        titulo: 'La pantalla Agente',
        texto:
          'A la izquierda, tus proyectos con sus conversaciones. En el centro, lo que hace contado en frases y lo que mira. A la derecha, la vista previa y un timeline pequeño del video que monta. Si le escribes mientras trabaja, lo tiene en cuenta.',
      },
      {
        titulo: 'Tu modelo, tu clave',
        texto:
          'Elige Anthropic, OpenAI, Google, DeepSeek, OpenRouter, Groq, Mistral, xAI u OpenCode y pega tu clave: se guarda cifrada en tu equipo. También vale un modelo en tu propio equipo, como Ollama o LM Studio.',
      },
      {
        titulo: 'Recrea un video',
        texto:
          'Añade un video de referencia y tu logo, fotos o música. El agente lo rehace en capas que puedes cambiar, mira los cuadros y los compara con el original antes de darlo por terminado.',
      },
      {
        titulo: 'Mira y revisa',
        texto:
          'Solo lo da por terminado si, después del último cambio, miró los cuadros y pasó la revisión del proyecto. Si le escribes mientras trabaja, le llega como corrección; si lo paras, entrega lo que lleva hecho.',
      },
      {
        titulo: 'Solo lo permitido',
        texto:
          'Trabaja en su propia carpeta, no descarga nada de internet ni ejecuta órdenes del sistema y solo usa las herramientas de Prime Cut Pro. Tu clave se guarda cifrada y solo la usa para hablar con el modelo que eliges.',
      },
      {
        titulo: 'Proyectos en capas',
        texto: 'El agente crea formas, textos, fotos y fotogramas clave con nombre, como si lo hubieras hecho tú. Luego lo retocas a mano en el editor.',
      },
      {
        titulo: 'Tu proyecto, a salvo',
        texto:
          'Un video nuevo no toca el que tienes abierto. Sobre tu proyecto, el agente trabaja en una copia y lo suyo entra al terminar como un solo paso: «Deshacer lo del agente» o Ctrl+Z.',
      },
      {
        titulo: 'Otros programas',
        texto:
          'Claude Code, Codex, Gemini, Cursor y los demás se conectan por el servidor MCP o la consola que trae Prime Cut Pro. Se encienden y se apagan desde el botón de otros programas.',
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
      'Exporta en MP4, MOV, MKV, WebM o GIF con H.264, HEVC, AV1 o ProRes, hasta 4K a 60 fps. Preajustes para YouTube, Reels y TikTok, fondo transparente y Lottie.',
    claves: ['exportar video 4K', 'video para Reels', 'video para TikTok', 'exportar sin recodificar', 'video con fondo transparente', 'exportar Lottie'],
    captura: 'exportar',
    alt: 'Ventana Exportar con preajustes para YouTube 1080p, Reels y TikTok, cuadrado, solo audio, ProRes, WebM y PNG con alfa.',
    oscura: true,
    puntos: ['De 720p a 4K y de 24 a 60 fotogramas', 'Fondo transparente en ProRes, WebM o PNG', 'Cola de exportación que sigue al cerrar'],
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
        texto:
          'Exporta solo el tramo marcado con I y O. Los marcadores se guardan como capítulos y la lista se copia para la descripción de YouTube. Si el nombre ya existe, el archivo nuevo se numera.',
      },
      {
        titulo: 'Fondo transparente',
        texto:
          'Marca «Fondo transparente» y cada texto, forma y pieza conserva su alfa, con bordes suaves y sin halo negro. Sale en ProRes 4444, WebM o una carpeta de PNG. «Guardar como Lottie…» saca tus capas para la web o una app.',
      },
    ],
  },
]

export const porSlug = (slug: string) => funciones.find((f) => f.slug === slug)

export const cifras = [
  { valor: 1534, sufijo: '', texto: 'animaciones de entrada, salida y recorrido' },
  { valor: 921, sufijo: '', texto: 'gráficos en 28 categorías' },
  { valor: 3485, sufijo: '', texto: 'formas e iconos' },
  { valor: 360, sufijo: '', texto: 'efectos fijos y en movimiento' },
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
  { titulo: 'Importa o elige una plantilla', texto: 'Arrastra tus videos, fotos y música, abre una de las 58 plantillas y cambia los textos, o pídeselo al agente.' },
  { titulo: 'Exporta', texto: 'Pulsa Ctrl+E, elige la red y guarda el video en tu equipo.' },
]

export const incluye = [
  'Editor completo con timeline magnético',
  '921 piezas animadas y 58 plantillas',
  'Subtítulos automáticos y narrador',
  'LUTs, croma, máscaras y fotogramas clave',
  'Pantalla Agente y control por IA',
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
    r: 'No. Puedes partir de una plantilla y cambiar textos, colores, fotos y logo, o pedirle el video al agente. La ayuda de la aplicación tiene guías paso a paso con buscador.',
  },
  {
    p: '¿Cómo funcionan los agentes de IA?',
    r: 'Pulsa «Agente», arriba, y escribe el video que quieres: la IA lo monta en capas, mira los cuadros, lo revisa y te lo entrega para abrirlo en el editor. Sobre tu proyecto, lo suyo entra como un solo paso que se deshace con Ctrl+Z. También puedes conectar Claude Code, Codex, Gemini, Cursor, VS Code, Windsurf, Antigravity, OpenCode o Claude Desktop desde el botón de otros programas.',
  },
  {
    p: '¿Necesito pagar una IA para usar la pantalla Agente?',
    r: 'Usa tu propia clave de Anthropic, OpenAI, Google, DeepSeek, OpenRouter, Groq, Mistral, xAI u OpenCode, y cada proveedor cobra según su tarifa. Si prefieres no pagar, conecta un modelo en tu equipo con Ollama o LM Studio. La clave se guarda cifrada en tu equipo. El resto del editor funciona sin IA.',
  },
  {
    p: '¿Los subtítulos automáticos necesitan internet?',
    r: 'Solo la primera vez, para descargar el modelo de voz (148 MB). Después funcionan sin conexión.',
  },
  {
    p: '¿Qué formatos puedo exportar?',
    r: 'MP4, MOV, MKV, WebM, AVI, MXF y GIF, con H.264, HEVC, AV1, ProRes o DNxHR, de 720p a 4K y de 24 a 60 fotogramas. Con fondo transparente, en ProRes 4444, WebM o PNG. También solo audio en MP3, M4A, WAV, FLAC y Opus, y tus capas como Lottie.',
  },
  {
    p: '¿Cómo actualizo?',
    r: 'Descarga el instalador nuevo y ábrelo encima del que tienes. Tus proyectos siguen en Documentos\\Prime Cut Pro.',
  },
]
