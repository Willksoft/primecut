/** Textos de la web. Todo sale del README y del PRD de Prime Cut Pro: nada inventado. */

export type Funcion = {
  slug: string
  nombre: string
  titulo: string
  resumen: string
  seoTitulo: string
  seoDescripcion: string
  claves: string[]
  alt: string
  oscura?: boolean
  puntos: string[]
  apartados: { titulo: string; texto: string }[]
  /** Una página para buscarla por lo que se quiere hacer (no una función del menú): sale en el pie, no en la barra. */
  tema?: boolean
}

/** El orden en que se enseñan: primero lo que la distingue (motion graphics), el montaje al final. */
export const ORDEN = [
  'motion-graphics',
  'plantillas',
  'alternativa-a-after-effects',
  'animacion-3d',
  'tipografia-cinetica',
  'intros-y-logos-animados',
  'anuncios-para-redes',
  'clips-cortos',
  'transiciones-y-plugins',
  'subtitulos-automaticos',
  'color-y-efectos',
  'quitar-fondo',
  'tapar-y-seguir',
  'agentes-de-ia',
  'espacios',
  'exportar-video',
  'editor-de-video',
  'editar-por-el-texto',
]

const lista: Funcion[] = [
  {
    slug: 'editor-de-video',
    nombre: 'Timeline',
    titulo: 'Un timeline para ordenar tus piezas',
    resumen:
      'Tus piezas animadas, textos y clips viven en un timeline con capas, hasta 64 pistas de video y 64 de audio, y atajos de teclado.',
    seoTitulo: 'Timeline con capas para tus motion graphics en Windows',
    seoDescripcion:
      'Timeline con capas para ordenar tus motion graphics: 64 pistas de video y 64 de audio, multicámara, varias líneas de tiempo, prerender y sonido 5.1.',
    claves: ['timeline con capas', 'timeline magnético', 'pistas de video y audio', 'multicámara'],
    alt: 'Timeline de Prime Cut Pro con clips en varias pistas y el cabezal de reproducción.',
    oscura: true,
    puntos: ['64 pistas de video y 64 de audio', 'Multicámara sincronizada por el sonido', 'Exporta sin recodificar cuando el material lo permite'],
    apartados: [
      {
        titulo: 'Todo en capas',
        texto:
          'Piezas animadas, textos, formas y clips son capas: las mueves, las animas con fotogramas clave y las ordenas en el timeline. Cada tecla se puede cambiar en Ajustes.',
      },
      {
        titulo: 'Montaje completo',
        texto:
          'Marcadores, grupos, clips compuestos, pantalla dividida y multicámara que se alinea sola por el sonido. Con dos cámaras o más, las teclas 1, 2… eligen cuál se ve.',
      },
      {
        titulo: 'Varias versiones, un proyecto',
        texto:
          'Varias líneas de tiempo con pestañas: la larga y la corta, o cada parte por separado, y una dentro de otra. El rayo prerenderiza un tramo pesado para verlo fluido.',
      },
      {
        titulo: 'Mezcla y sonido 5.1',
        texto:
          'Un mezclador con volumen, balance, graves y agudos por pista. Al exportar en 5.1, cada pista suena delante, en el centro, detrás, alrededor o por el subgrave.',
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
      '940 piezas animadas y 59 plantillas para personalizar con tus textos, colores, fotos y logo. Importa y exporta Lottie y SVG. Crea anuncios animados en Windows sin saber de animación.',
    claves: [
      'motion graphics',
      'programa de motion graphics gratis',
      'plantillas de video animadas',
      'anuncio animado',
      'animaciones para video',
      'intros animadas',
      'texto animado',
      'sin After Effects',
      'Lottie',
      'importar SVG',
    ],
    alt: 'Catálogo de gráficos con botones animados: píldora con halo, borde degradado, nebulosa y más.',
    oscura: true,
    puntos: ['940 piezas, muchas con su sonido', 'Importa y exporta Lottie, e importa SVG', 'Elige varias capas y alinéalas'],
    apartados: [
      {
        titulo: 'Cada diseño, una vez',
        texto:
          'En el catálogo no hay copias: color, fondo y acabado son ajustes de la pieza. Cambias textos, colores, fotos con su encuadre, tu logo y la letra desde el panel.',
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
    titulo: '59 plantillas que abres y cambias',
    resumen:
      'Anuncios, reels, lanzamientos de apps, inmobiliarias y promos en 16:9, 9:16 y 4:5. Al abrir una, quedan todas sus piezas en el timeline para cambiar textos, colores, fotos y duración.',
    seoTitulo: 'Plantillas de video editables en capas, gratis para Windows',
    seoDescripcion:
      '59 plantillas de video en Prime Cut Pro: anuncios, reels, lanzamientos y promos en 16:9, 9:16 y 4:5. Se abren en capas en el timeline para cambiar textos, colores, fotos y duración.',
    claves: ['plantillas de video', 'plantillas editables', 'plantillas para reels', 'plantilla de anuncio', 'plantillas en capas', 'video para redes'],
    alt: 'Panel de plantillas de Prime Cut Pro con fichas como «Atención», «Que el trabajo fluya» y «Reel inmobiliario», con su formato, su duración y sus piezas.',
    oscura: true,
    puntos: ['59 plantillas en 16:9, 9:16 y 4:5', 'Cada una se abre en capas en el timeline', 'Guarda tu montaje como plantilla propia'],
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
    alt: 'Módulo Cámaras de Prime Cut Pro con fichas de tipos de cámara y lentes, junto al visor con una esfera en una escena clara.',
    oscura: true,
    puntos: ['32 cámaras: tipos, lentes, movimientos y enfoque', 'Profundidad, inclinación y giro en 3D en cada capa', '1.620 animaciones y animadores de texto'],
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
      'Prime Cut escucha el video y escribe los subtítulos. Añade un narrador o importa tu archivo .srt.',
    seoTitulo: 'Subtítulos automáticos desde la voz, sin internet',
    seoDescripcion:
      'Genera subtítulos automáticos a partir de la voz en tu equipo, sin internet después de la primera descarga. 34 estilos de subtítulos y 617 captions, .srt, narrador.',
    claves: ['subtítulos automáticos', 'transcribir video', 'archivo srt', 'subtítulos con estilo', 'narrador'],
    alt: 'Video de una mujer al teléfono con un subtítulo que resalta la palabra que se dice.',
    puntos: ['34 estilos de subtítulos y 617 captions animados', 'Música que baja sola cuando alguien habla', 'Voz en off, ruido y ecualizador'],
    apartados: [
      {
        titulo: 'En tu equipo',
        texto:
          'El modelo de voz se descarga una vez (148 MB) y después funciona sin internet.',
      },
      {
        titulo: 'Texto con estilo',
        texto: '34 estilos de subtítulos, 617 captions palabra por palabra y miles de letras. Los subtítulos se guardan y se importan como .srt.',
      },
      {
        titulo: 'En otro idioma',
        texto: 'Tradúcelos con la IA que conectes: conservan su estilo y sus tiempos.',
      },
      {
        titulo: 'Sonido limpio',
        texto: 'Fundidos, música que baja con la voz, voz en off, narrador, reducción de ruido y ecualizador.',
      },
    ],
  },
  {
    slug: 'editar-por-el-texto',
    nombre: 'Editar por el texto',
    titulo: 'Graba las tomas que quieras',
    resumen:
      'El programa escucha lo que dices, encuentra las frases repetidas y se queda con la mejor de cada una. También quita palabras, muletillas y silencios, todo en tu equipo.',
    seoTitulo: 'Editar videos por el texto y elegir la mejor toma',
    seoDescripcion:
      'Edita hablando a cámara: elige la mejor toma de cada frase, corta tachando palabras y quita muletillas y silencios. Gratis para Windows y sin internet.',
    claves: ['editar video por texto', 'elegir la mejor toma', 'quitar silencios de un video', 'quitar muletillas', 'cortar video por transcripción', 'editar varias tomas'],
    alt: 'Tres tomas de una mujer hablando; el programa lista las frases repetidas, propone la mejor y monta el video.',
    oscura: true,
    puntos: ['Encuentra las frases que repetiste', 'Corta tachando palabras', 'Se escucha en tu equipo, sin internet'],
    apartados: [
      {
        titulo: 'La mejor toma de cada frase',
        texto: 'Pon todas las tomas seguidas. De cada frase repetida propone la más completa, sin trabarse y sin muletillas; escuchas los intentos y cambias el que quieras.',
      },
      {
        titulo: 'Con tu guion',
        texto: 'Pega el guion y el video se monta en ese orden. Lo que no está en el guion se quita, y te avisa de las frases que no dijiste.',
      },
      {
        titulo: 'Cortar por el texto',
        texto: 'Lo que dices sale escrito. Tachas las palabras que sobran y desaparecen del video.',
      },
      {
        titulo: 'Muletillas y silencios',
        texto: 'Los «eh», los «o sea» y las pausas largas se marcan de una vez. Ctrl+Z lo deshace todo.',
      },
      {
        titulo: 'O pídeselo al agente',
        texto: '«Monta estas tomas con este guion, quita los silencios y pon subtítulos.» El agente lo hace en tu proyecto y lo puedes retocar.',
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
      'Corrección de color, LUTs, croma, máscaras, perspectiva, estabilizar y más de cien transiciones, gratis y para Windows.',
    claves: ['LUTs', 'croma pantalla verde', 'transiciones de video', 'corrección de color', 'máscaras de video'],
    alt: 'Carretera de montaña con el look Noir en blanco y negro.',
    puntos: ['LUTs, curvas y fusión', 'Croma, máscaras y perspectiva', 'Estabilizar y reencuadre automático'],
    apartados: [
      {
        titulo: 'Color',
        texto:
          'Exposición, contraste, saturación y temperatura en el panel de la derecha. Los videos HDR se ven en colores normales y, si quieres, se exportan en HDR.',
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
        titulo: 'Otro fondo detrás',
        texto: 'Elige una foto o un video en «Poner detrás» y ocupa el sitio del fondo, con la misma duración.',
      },
    ],
  },
  {
    slug: 'tapar-y-seguir',
    nombre: 'Tapar y seguir',
    titulo: 'Tapa, sigue y limpia',
    resumen:
      'Pixela una cara, pega un video a un cartel que se mueve, quita el grano de un video oscuro o mira dentro de un 360. Todo en tu equipo y sin tocar el original.',
    seoTitulo: 'Pixelar caras y seguir objetos en un video, gratis',
    seoDescripcion:
      'Pixela o desenfoca una cara o una matrícula y haz que la siga, pega una imagen a una pantalla en movimiento, quita el ruido de un video y edita 360, gratis en Windows.',
    claves: ['pixelar cara en un video', 'desenfocar cara', 'tapar matrícula', 'seguimiento plano', 'reemplazar pantalla', 'quitar ruido de un video', 'quitar parpadeo', 'corregir ojo de pez', 'editar video 360', 'planeta pequeño'],
    alt: 'Una cara pixelada en el visor de Prime Cut Pro: el recuadro la sigue mientras la persona se mueve.',
    oscura: true,
    puntos: ['Pixela o desenfoca, y que siga el movimiento', 'Pega un video a un cartel, con su perspectiva', 'Quita grano, parpadeo y ojo de pez'],
    apartados: [
      {
        titulo: 'Tapar cara o zona',
        texto:
          'En «Más», «Desenfocar» o «Pixelar» pone un recuadro que colocas sobre el video, y «Seguir» lo lleva con lo que se mueve. No reconoce a nadie: sigue lo que tú marcas. Cualquier máscara puede seguir también lo que tiene dentro.',
      },
      {
        titulo: 'Pegar a una superficie',
        texto:
          'Coloca las cuatro «Esquinas» de una foto o un video sobre una pantalla o un cartel y pulsa «Seguir la superficie». Se sigue el plano entero, siempre contra el primer cuadro, así que no se va desviando.',
      },
      {
        titulo: 'Ruido, parpadeo y lente',
        texto:
          'Limpia el grano de los videos oscuros, quita el parpadeo de las luces y endereza la curva de una GoPro o un dron. Se hace una copia; el original se conserva y vuelves a él cuando quieras.',
      },
      {
        titulo: 'Video 360',
        texto:
          'Para lo grabado con una cámara 360: elige hacia dónde se mira, con cámara normal o «Planeta pequeño», y haz que la vista gire mientras dura el clip.',
      },
      {
        titulo: 'También con la IA',
        texto:
          'Los agentes tienen las mismas herramientas: pídeles que tapen una cara, peguen tu anuncio a una pantalla o limpien un video oscuro.',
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
    claves: [
      'crear video con IA',
      'editar video con IA',
      'agentes de IA',
      'agente de IA para video',
      'servidor MCP',
      'MCP para video',
      'motion graphics con IA',
      'recrear video',
      'Claude Code',
      'Cursor',
      'Codex',
      'Gemini CLI',
      'OpenAI',
      'Anthropic',
    ],
    alt: 'Pantalla Agente de Prime Cut Pro trabajando: la bitácora con lo que hace, los cuadros que mira, la vista previa y el timeline del video que monta.',
    oscura: true,
    puntos: ['Pantalla Agente con tu propia clave', 'Recrea un video de referencia en capas', 'Video escrito en código, con un video por fila de una tabla (versión 1.10.0)', 'Funciona con Claude Code, Codex, Gemini, Cursor, VS Code, Windsurf, Antigravity y OpenCode', 'Todo se deshace con Ctrl+Z'],
    apartados: [
      {
        titulo: 'Tu modelo, tu clave',
        texto:
          'Elige Anthropic, OpenAI, Google, DeepSeek, OpenRouter, Groq, Mistral, xAI u OpenCode y pega tu clave: se guarda cifrada en tu equipo. Desde la consola también vale un modelo en tu propio equipo, como Ollama o LM Studio.',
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
        titulo: 'Video con código',
        texto:
          'Escribe el video en un archivo .mjs (formato, duración y capas) y sale un proyecto que retocas como cualquier otro. Con una tabla, un video por fila. Y con la capa «HTML animado» metes HTML, CSS y JavaScript dentro del video, cuadro a cuadro. Llega con la versión 1.10.0.',
      },
      {
        titulo: 'Otros programas',
        texto:
          'Claude Code, Codex, Gemini, Cursor y los demás se conectan por el servidor MCP o la consola que trae Prime Cut Pro. Se encienden y se apagan desde el botón de otros programas. Pueden buscar en internet fuentes, fotos y referencias, y el servidor MCP y su guía también están en inglés.',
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
  {
    slug: 'alternativa-a-after-effects',
    nombre: 'Alternativa a After Effects',
    titulo: 'Motion graphics como en After Effects, gratis y en tu equipo',
    resumen:
      'Fotogramas clave con curvas, trayectorias, animadores de texto, 3D con cámaras, máscaras y desenfoque de movimiento, sin suscripción, sin cuenta y sin nube. Y 940 piezas ya hechas para no empezar de cero.',
    seoTitulo: 'Alternativa gratis a After Effects para Windows',
    seoDescripcion:
      'Alternativa gratis a After Effects para Windows: fotogramas clave con curvas, 3D, cámaras, máscaras, animadores de texto, Lottie y 940 piezas animadas.',
    claves: [
      'alternativa a After Effects',
      'After Effects gratis',
      'alternativa gratis a After Effects',
      'programa de motion graphics gratis',
      'programa de animación para video',
      'animación de gráficos',
      'fotogramas clave',
      'keyframes',
    ],
    alt: 'Línea de tiempo de Prime Cut Pro con una pieza animada y sus fotogramas clave.',
    oscura: true,
    tema: true,
    puntos: ['Fotogramas clave con curvas y trayectorias', '3D, cámaras y animadores de texto', 'Sin suscripción, sin cuenta y sin nube'],
    apartados: [
      {
        titulo: 'Animas lo mismo',
        texto:
          'Posición, escala, giro, opacidad, anclaje, esquinas de las formas y espaciado del texto: cualquier propiedad tiene sus claves y su curva, con trayectorias curvas y desenfoque de movimiento. Cuando no quieres tocar fotogramas, eliges una entrada o una salida y ya.',
      },
      {
        titulo: 'Piezas ya hechas',
        texto:
          '940 piezas animadas (botones, notificaciones, mapas, datos, cortinas…) y 59 plantillas en capas. Cambias textos, colores, fotos y logo desde un panel, o animas desde cero.',
      },
      {
        titulo: '3D y cámaras',
        texto: 'Profundidad, inclinación y giro en cada capa, y 32 cámaras con lentes de 24 a 135 mm y movimientos de dolly, órbita y grúa.',
      },
      {
        titulo: 'Texto y formas',
        texto:
          'Animadores de texto por letras, palabras o líneas; pluma con puntos y tiradores, trazos que se dibujan solos, repetidores y deformadores.',
      },
      {
        titulo: 'Lottie y SVG',
        texto: 'Importa SVG (por ejemplo, de Figma) como capas que se pueden editar, e importa y exporta Lottie para la web o una app.',
      },
      {
        titulo: 'Con fondo transparente',
        texto: 'Exporta tus gráficos con alfa en ProRes 4444, WebM VP9 o una carpeta de PNG, para usarlos en otro editor.',
      },
      {
        titulo: 'Qué no es',
        texto:
          'No abre proyectos de After Effects (.aep) ni usa sus plugins: es otra aplicación, con su propio formato, hecha para el mismo tipo de trabajo. Sí trae montajes de Premiere, DaVinci y Final Cut (.xml y .edl).',
      },
    ],
  },
  {
    slug: 'tipografia-cinetica',
    nombre: 'Texto animado',
    titulo: 'Títulos y texto animado, letra a letra',
    resumen:
      'Entradas y salidas por letras, palabras o líneas, animadores de texto, estilos con brillo y miles de letras. Para títulos, tercios inferiores y frases que se mueven al ritmo del video.',
    seoTitulo: 'Texto animado y títulos para video, gratis en Windows',
    seoDescripcion:
      'Crea texto animado y tipografía cinética en Windows: animadores por letras, palabras o líneas, estilos con brillo, 34 estilos de subtítulos y unas 2.100 letras libres.',
    claves: [
      'texto animado',
      'títulos animados',
      'tipografía cinética',
      'animación de texto para video',
      'tercios inferiores',
      'lower thirds',
      'subtítulos estilo TikTok',
      'texto animado para Reels',
    ],
    alt: 'Prime Cut Pro animando un texto letra a letra en el visor.',
    oscura: true,
    tema: true,
    puntos: ['Animadores de texto por letras, palabras o líneas', '34 estilos de subtítulos y 617 captions', 'Unas 2.100 letras libres y las de tu Windows'],
    apartados: [
      {
        titulo: 'Animadores de texto',
        texto:
          'Mover, girar, estirar, espaciar, teñir o desenfocar repartido por letras, palabras o líneas, atado a la entrada, a la salida o sin parar.',
      },
      {
        titulo: 'Entradas y salidas hechas',
        texto: 'Eliges cómo entra y cómo sale el texto, sin fotogramas clave. Cuando quieras más control, cualquier propiedad tiene su curva.',
      },
      {
        titulo: 'Palabra por palabra',
        texto:
          'Los captions marcan cada palabra al ritmo de la voz, con 617 captions listos y 34 estilos de subtítulos. Los subtítulos salen de tu voz, en tu equipo.',
      },
      {
        titulo: 'Brillo y cristal',
        texto: 'Estilos de texto con brillo y cristal que desenfoca lo de detrás. Cada diseño es una sola vez y el color y el acabado son ajustes.',
      },
      {
        titulo: 'Tus letras',
        texto: 'Las de la aplicación, las de tu Windows y unas 2.100 libres. Importa tus .ttf u .otf y viajan dentro del proyecto.',
      },
      {
        titulo: 'Tercios inferiores y rótulos',
        texto: 'Rótulos y tercios inferiores, mensajes y avisos animados que se rellenan con tu texto, y que puedes pegar a lo que se mueve con el seguimiento.',
      },
    ],
  },
  {
    slug: 'intros-y-logos-animados',
    nombre: 'Intros y logos animados',
    titulo: 'Anima tu logo y haz tu intro',
    resumen:
      'Pon tu logo en una pieza de intro y toma sus colores, con entrada, salida y su sonido. Exporta con fondo transparente o déjala dentro de tu video.',
    seoTitulo: 'Intros y logos animados gratis, sin After Effects',
    seoDescripcion:
      'Crea intros y animaciones de logo gratis en Windows: elige una pieza, pon tu logo con sus colores y exporta con fondo transparente en ProRes 4444, WebM o PNG.',
    claves: [
      'intro de logo animada',
      'animar logo gratis',
      'animación de logo',
      'logo reveal',
      'intro para YouTube',
      'intro de logo sin After Effects',
      'intro animada para video',
    ],
    alt: 'Una pieza de intro con un logo animado en el visor de Prime Cut Pro.',
    oscura: true,
    tema: true,
    puntos: ['Tu logo en cualquier pieza, con sus colores', 'Fondo transparente en ProRes, WebM o PNG', 'Muchas piezas traen su sonido'],
    apartados: [
      {
        titulo: 'Tu logo en la pieza',
        texto: 'Eliges la pieza de intro, le pones tu logo y la pieza toma sus colores. Cambias textos, fotos y velocidad desde el panel.',
      },
      {
        titulo: 'Entradas y salidas',
        texto: 'Cada pieza entra y sale con su animación. Cambias la duración, la curva y el desenfoque de movimiento cuando quieras más control.',
      },
      {
        titulo: 'Con sonido',
        texto: 'Muchas de las 940 piezas traen su sonido, que se mezcla en el timeline como cualquier audio.',
      },
      {
        titulo: 'Para otro programa',
        texto: 'Marca «Fondo transparente» y exporta el logo animado en ProRes 4444, WebM o una carpeta de PNG, o guárdalo como Lottie.',
      },
      {
        titulo: 'Al principio y al final',
        texto: 'Ponla al abrir tu video, como cierre con tu marca o entre escenas, con una transición entre clips.',
      },
    ],
  },
  {
    slug: 'anuncios-para-redes',
    nombre: 'Anuncios para redes',
    titulo: 'Anuncios animados para Reels, TikTok y Shorts',
    resumen:
      'Ofertas, precios, lanzamientos de apps y promos que entran con movimiento. Empieza con una de las 59 plantillas en 9:16, 4:5 o 16:9, cambia los textos, los colores y el logo, y exporta para cada red.',
    seoTitulo: 'Crea anuncios animados para Reels, TikTok y Shorts',
    seoDescripcion:
      'Haz anuncios y promos animados para Reels, TikTok y Shorts en Windows: 59 plantillas en 9:16, 4:5 y 16:9, 940 piezas animadas y exportación para cada red.',
    claves: [
      'anuncio animado',
      'crear anuncios para Instagram',
      'video para Reels',
      'video para TikTok',
      'anuncio para Shorts',
      'promo de una app',
      'video de producto',
      'plantillas de anuncio',
    ],
    alt: 'Plantilla de anuncio con una oferta animada en el visor de Prime Cut Pro.',
    oscura: true,
    tema: true,
    puntos: ['59 plantillas en 9:16, 4:5 y 16:9', '940 piezas animadas con tus textos y tu logo', 'Preajustes de exportación para cada red'],
    apartados: [
      {
        titulo: 'Parte de una plantilla',
        texto: 'Anuncios apaisados de apps y servicios, reels verticales con captions, recorridos inmobiliarios y promos con música.',
      },
      {
        titulo: 'Tu marca en todo',
        texto: 'Cambias textos, colores, fotos con su encuadre y tu logo desde el panel, sin rehacer la animación.',
      },
      {
        titulo: 'Una pieza para cada cosa',
        texto: 'Ofertas, precios, botones, encuestas, mensajes, notificaciones, mapas, calendarios y datos que se dibujan solos.',
      },
      {
        titulo: 'De un formato a otro',
        texto: 'El proyecto cambia entre 16:9, 9:16, 1:1 y 4:5 sin rehacer nada.',
      },
      {
        titulo: 'Con IA, si quieres',
        texto: 'Escribe el anuncio que quieres en la pantalla Agente y la IA lo monta en capas que luego retocas a mano.',
      },
      {
        titulo: 'Todo en tu equipo',
        texto: 'Sin cuenta, sin nube y sin suscripción. Tus originales nunca se tocan.',
      },
    ],
  },
  {
    slug: 'transiciones-y-plugins',
    nombre: 'Transiciones y plugins',
    titulo: 'Transiciones, plugins y efectos que instalas',
    resumen:
      'Más de cien transiciones y plugins con ajustes, como Cuadrícula, que rompe la escena en baldosas en el orden que elijas. Instala los tuyos en un archivo .pcp o crea uno.',
    seoTitulo: 'Transiciones de video y plugins gratis para Windows',
    seoDescripcion:
      'Transiciones de video, transición en cuadrícula y plugins con ajustes para Windows: más de cien transiciones y plugins .pcp que instalas, creas y compartes.',
    claves: [
      'transiciones de video',
      'transición en cuadrícula',
      'grid transition',
      'plugins de transiciones',
      'plugin para editar video gratis',
      'transiciones para Reels',
      'efectos de transición',
    ],
    alt: 'Panel de transiciones de Prime Cut Pro con sus fichas en movimiento.',
    oscura: true,
    tema: true,
    puntos: ['Más de cien transiciones', 'Plugins con ajustes, instalables en .pcp', 'Cuadrícula: baldosas en el orden que elijas'],
    apartados: [
      {
        titulo: 'Transiciones entre clips',
        texto: 'El módulo Transiciones las enseña y se ponen en el corte entre dos clips, con la duración que quieras.',
      },
      {
        titulo: 'Cuadrícula',
        texto:
          'Rompe la escena en baldosas que aparecen una tras otra, en fila, en espiral, en ajedrez o al azar. Sirve entre clips y como entrada o salida de una capa.',
      },
      {
        titulo: 'Plugins con ajustes',
        texto: 'Cada plugin tiene sus controles en el módulo Plugins: transiciones, texto, animaciones y herramientas para crear.',
      },
      {
        titulo: 'Instala y comparte',
        texto: 'Un plugin es un archivo .pcp: lo instalas desde Plugins, lo creas tú o se lo pasas a otra persona.',
      },
      {
        titulo: 'Con la vista previa en vivo',
        texto: 'El visor muestra lo que se exporta, así que la transición se ve igual al guardar el video.',
      },
    ],
  },
  {
    slug: 'clips-cortos',
    nombre: 'Clips y ritmo',
    titulo: 'De un video largo, varios listos para publicar',
    resumen:
      'Elige un podcast, una charla o un directo y salen sus mejores momentos en vertical y con captions. O elige una canción y tus videos se montan a su ritmo.',
    seoTitulo: 'Clips cortos de un video largo y videos al ritmo de la música',
    seoDescripcion:
      'Convierte un video largo en clips verticales con captions para Reels, TikTok y Shorts, o monta tus videos y fotos al ritmo de una canción. Gratis y en tu PC.',
    claves: [
      'sacar clips de un video largo',
      'clips de podcast para Reels',
      'convertir video largo en Shorts',
      'video al ritmo de la música',
      'editar video al beat',
      'clips con subtítulos automáticos',
    ],
    alt: 'Ventana «Clips cortos» de Prime Cut Pro con los mejores momentos de un podcast.',
    puntos: ['En vertical, siguiendo a quien habla', 'Captions animados en cada clip', 'Cambios de plano en cada golpe de la canción'],
    apartados: [
      {
        titulo: 'Los mejores momentos',
        texto: 'Escucha tu video y propone los tramos que se entienden solos. Mira cada uno, quédate con los que quieras y créalos de una vez.',
      },
      {
        titulo: 'Listos para Reels, TikTok y Shorts',
        texto: 'Tres, cinco u ocho clips de unos 15, 30 o 60 segundos, en vertical y con las palabras animadas al ritmo de la voz.',
      },
      {
        titulo: 'Cada clip, en su pestaña',
        texto: 'Se abren como cualquier otro video: cambia el estilo de los captions, añade piezas animadas y expórtalos. Tu video largo se queda como está.',
      },
      {
        titulo: 'Video al ritmo',
        texto: 'Elige una canción y tus videos y fotos. Prime Cut Pro busca la parte con más fuerza y cambia de plano en los golpes: tranquilo, normal o rápido.',
      },
      {
        titulo: 'Con golpe de cámara',
        texto: 'Cada cambio puede entrar con un golpe de cámara. Dura 15, 30 o 60 segundos, o la canción entera.',
      },
      {
        titulo: 'También desde tu agente',
        texto: 'Pídeselo a la pantalla Agente o a la IA que conectes: hace los clips o el montaje y te los deja listos para retocar.',
      },
    ],
  },
  {
    slug: 'espacios',
    nombre: 'Espacios',
    titulo: 'Tus videos en orden, solo o en equipo',
    resumen: 'Reúne los videos de cada cliente en proyectos y carpetas, trabaja con tu equipo por Google Drive y recibe el visto bueno del cliente desde su navegador.',
    seoTitulo: 'Espacios de equipo para organizar y aprobar tus videos',
    seoDescripcion:
      'Organiza tus videos por cliente, proyecto y carpeta, compártelos con tu equipo por Google Drive y deja que el cliente los comente y los apruebe en su navegador. Gratis.',
    claves: [
      'editar video en equipo',
      'organizar proyectos de video',
      'aprobar videos con el cliente',
      'editor de video colaborativo gratis',
      'revisión de video en el navegador',
      'tablero de producción de video',
    ],
    alt: 'Espacio de equipo en Prime Cut Pro con los videos de un cliente por carpetas y por estado.',
    puntos: ['Proyectos, carpetas y portadas de cada video', 'Tu equipo, con permiso para editar o solo mirar', 'El cliente comenta y aprueba en su navegador'],
    apartados: [
      {
        titulo: 'Un sitio para cada cliente',
        texto: 'Un espacio tiene proyectos, cada proyecto sus carpetas y en ellas van los videos. Un clic y el video se abre en el editor.',
      },
      {
        titulo: 'En qué va cada video',
        texto: 'Por portadas o en columnas: ideas, en edición, en revisión y entregado. Cada video lleva su cliente, su fecha y quién se encarga.',
      },
      {
        titulo: 'Invita una vez',
        texto: 'Tu equipo entra con su cuenta de Google y ve los mismos proyectos. Tú decides quién edita y quién solo mira.',
      },
      {
        titulo: 'En tu Google Drive',
        texto: 'Los proyectos compartidos viven en tu propio Drive. Se edita por turnos y los cambios suben solos.',
      },
      {
        titulo: 'El cliente aprueba',
        texto: 'Envíale el video con un enlace: lo ve y lo comenta en su navegador. Sus comentarios y su visto bueno llegan a la ficha del video.',
      },
      {
        titulo: 'Quién hizo cada cambio',
        texto: 'El historial cuenta lo que pasó en el proyecto y quién lo hizo. Tu espacio personal funciona sin cuenta.',
      },
    ],
  },
]

export const funciones: Funcion[] = ORDEN.flatMap((slug) => lista.filter((f) => f.slug === slug))

export const porSlug = (slug: string) => funciones.find((f) => f.slug === slug)

export const pasos = [
  { titulo: 'Instala', texto: 'Descarga Prime Cut Pro y ábrelo.' },
  { titulo: 'Importa o elige una plantilla', texto: 'Arrastra tus videos, fotos y música, abre una de las 59 plantillas y cambia los textos, o pídeselo al agente.' },
  { titulo: 'Exporta', texto: 'Pulsa Ctrl+E, elige la red y guarda el video en tu equipo.' },
]

export const preguntas = [
  { p: '¿De verdad es gratis?', r: 'Sí. Todas las funciones, sin cuenta ni suscripción.' },
  {
    p: '¿Es una alternativa gratis a After Effects?',
    r: 'Sirve para el mismo tipo de trabajo: fotogramas clave con curvas, trayectorias, 3D con cámaras, máscaras, animadores de texto, Lottie y SVG, y 940 piezas ya hechas. Trabaja con sus propios proyectos (.primecut) y sus propios plugins.',
  },
  {
    p: '¿Puedo crear intros de logo, texto animado y anuncios para Reels, TikTok y Shorts?',
    r: 'Sí: es para eso. Elige una pieza o una de las 59 plantillas, cambia los textos, los colores y el logo, y exporta en 9:16, 4:5, 1:1 o 16:9. Si necesitas ponerlo sobre otro video, exporta con fondo transparente.',
  },
  {
    p: '¿Puedo usarla con Claude, Codex, Cursor u otra IA?',
    r: 'Sí. Claude Code, Codex, Gemini CLI, Cursor, VS Code, Windsurf, Antigravity, OpenCode y Claude de escritorio se conectan por el servidor MCP o por la consola que trae Prime Cut Pro. Y la pantalla Agente funciona con tu clave de Anthropic, OpenAI, Google, DeepSeek, OpenRouter, Groq, Mistral o xAI.',
  },
  {
    p: '¿Es de código abierto?',
    r: 'Sí, con licencia MIT. El código está en github.com/Willksoft/primecut; el material de terceros, como algunos sonidos, está marcado en AVISOS-DE-TERCEROS.md.',
  },
  {
    p: '¿Mis videos se suben a algún sitio?',
    r: 'Solo si tú los compartes, y entonces van a tu propio Google Drive. Todo lo demás pasa en tu equipo, sin cuenta y sin telemetría. Los proyectos se guardan en Documentos\\Prime Cut Pro.',
  },
  { p: '¿Funciona en Mac o en el móvil?', r: 'En Mac, sí, con Apple Silicon o Intel, y también en Linux: las dos en beta. En el móvil, no.' },
  {
    p: '¿Qué es FFmpeg y tengo que instalarlo?',
    r: 'FFmpeg es el programa que lee y escribe los videos. No tienes que instalarlo: Prime Cut Pro lo lleva dentro.',
  },
  {
    p: '¿Necesito saber de edición o de animación?',
    r: 'No. Puedes partir de una plantilla y cambiar textos, colores, fotos y logo, o pedirle el video al agente. La ayuda de la aplicación tiene guías paso a paso con buscador.',
  },
  {
    p: '¿Cómo funcionan los agentes de IA?',
    r: 'Pulsa «Agente», arriba, elige «Abrir harness» y escribe el video que quieres: la IA lo monta en capas, mira los cuadros, lo revisa y te lo entrega para abrirlo en el editor. Sobre tu proyecto, lo suyo entra como un solo paso que se deshace con Ctrl+Z. También puedes conectar Claude Code, Codex, Gemini, Cursor, VS Code, Windsurf, Antigravity, OpenCode o Claude Desktop desde el botón de otros programas.',
  },
  {
    p: '¿Necesito pagar una IA para usar la pantalla Agente?',
    r: 'Usa tu propia clave de Anthropic, OpenAI, Google, DeepSeek, OpenRouter, Groq, Mistral, xAI u OpenCode, y cada proveedor cobra según su tarifa. Si prefieres no pagar, la consola que trae Prime Cut Pro funciona con un modelo en tu equipo, como Ollama o LM Studio. La clave se guarda cifrada en tu equipo. El resto del editor funciona sin IA.',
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
    r: 'En Windows y en Mac se actualiza sola: baja la versión nueva mientras trabajas y la instala al cerrarla. En Linux, descarga el paquete nuevo. Tus proyectos se conservan.',
  },
]
