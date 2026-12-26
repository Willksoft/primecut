/** Los temas de Configuración → Ayuda. Todo lo que se cuenta es algo que la aplicación hace hoy. */
export interface HelpTopic {
  title: string
  /** Para qué sirve, en una frase. */
  about?: string
  steps: string[]
  /** Cosas que conviene saber: límites, trucos. */
  tips?: string[]
}

export const HELP: { name: string; topics: HelpTopic[] }[] = [
  {
    name: 'Primeros pasos',
    topics: [
      {
        title: 'Hacer mi primer video',
        about: 'De los archivos al video exportado.',
        steps: [
          'En el inicio, pulsa «Video nuevo», ponle nombre y pulsa «Crear».',
          'Importa con Ctrl+O o arrastra tus videos, fotos y música a la ventana. Los videos y las fotos entran en la pista principal, en orden.',
          'Recorta: pon el cursor donde quieras y pulsa S para dividir; elige el trozo que sobra y pulsa Supr.',
          'Añade texto, piezas o música desde la barra de arriba.',
          'Pulsa «Exportar» (Ctrl+E), elige un preajuste y confirma.',
        ],
        tips: ['Tus archivos originales nunca se modifican.', 'Ctrl+Z deshace cualquier cambio.'],
      },
      {
        title: 'El fondo negro que ya viene en cada video',
        about: 'No hace falta importar nada para empezar: ya trae su fondo.',
        steps: [
          'Un video nuevo empieza con un fondo negro de 5 segundos en la pista principal. Sobre él puedes poner textos, formas, gráficos, efectos, capas de ajuste, cámaras y sonidos, y reproducir, sin importar ningún archivo.',
          'El fondo crece solo si pones algo encima que pasa de su final, y no baja de los 5 segundos. Para fijar otra duración, elige el fondo en la pista principal y arrastra su borde derecho.',
          'Cuando añades tu primer video o foto, entra en su lugar. Si algo de encima dura más que el video, detrás queda un trozo negro que se quita solo cuando ya no hace falta.',
          'Puedes elegirlo, alargarlo o borrarlo como cualquier clip: si te quedas sin nada, vuelve a aparecer el de siempre.',
        ],
        tips: ['No es un archivo: no hay nada que perder ni que localizar. Los videos antiguos con «Base 16x9.png» se abren igual.'],
      },
      {
        title: 'Ver el fondo negro o la cuadrícula de transparencia',
        about: 'Dos botones bajo el visor, junto al zoom.',
        steps: [
          '«Fondo negro» (el cuadrado negro) es como se ve y se exporta: el fondo por defecto del video.',
          '«Transparencia (cuadrícula)» (los cuadritos) no pinta el fondo y deja ver los cuadros grises y blancos: así se ve qué partes de una imagen sin fondo, de una forma o de un texto son transparentes.',
          'Se recuerda al cerrar la aplicación y también vale en pantalla completa.',
        ],
        tips: ['Solo cambia cómo lo ves: ni el video ni lo que exportas cambian, siempre sale con el fondo del video.'],
      },
      {
        title: 'Exportar con fondo transparente',
        about: 'Para montar el video encima de otra imagen, una web o un juego.',
        steps: [
          'En «Exportar», marca «Fondo transparente». El fondo del video no se pinta y cada texto, forma y pieza conserva su alfa (los bordes suaves y los brillos, sin halo negro).',
          'Elige uno de los preajustes: ProRes 4444 (.mov) para editores, WebM (VP9) para web o una secuencia de PNG (una carpeta con los fotogramas numerados).',
          'La cuadrícula del visor («Transparencia (cuadrícula)») enseña dónde no hay imagen.',
        ],
        tips: [
          'Las transiciones, los modos de fusión, el cristal y las capas de efectos no conservan el alfa: se avisa antes de exportar.',
          'El GIF no lleva transparencia; el alfa necesita recodificar (no vale «Sin recodificar»).',
        ],
      },
      {
        title: 'Cómo está organizada la ventana',
        steps: [
          'Arriba: inicio, Configuración (la rueda dentada), importar, guardar, Espacios, compartir, macros y lo que puedes añadir (Medios, Audio, Texto, Transiciones, Efectos, Formas, Materiales, Animaciones, Plugins, Cámaras, Gráficos, LUTs y Plantillas). A la derecha de esa fila, el botón de distribuciones (tres cuadritos), el de otros programas de IA, «Agente» y «Exportar».',
          'A la izquierda, la biblioteca del módulo elegido. Arriba están su nombre, el buscador, el botón de filtros y la acción principal; las listas van cargando solas según bajas.',
          'En el centro, el visor con el nombre del video y el formato, y debajo los botones de reproducir, el fondo del visor (negro o cuadrícula) y el zoom.',
          'A la derecha, los ajustes de lo que tengas seleccionado, en pestañas: lo que lleva, cómo se ve, cómo se mueve y «Más».',
          'Abajo, las herramientas y el timeline con sus pistas.',
        ],
        tips: ['Los bordes entre paneles se arrastran para cambiar su tamaño; doble clic los devuelve a como venían.', 'Todo esto se puede reordenar: mira «Cambiar la distribución de la ventana».'],
      },
      {
        title: 'Cambiar la distribución de la ventana',
        about: 'El botón de paneles, a la izquierda de los de IA.',
        steps: [
          'Púlsalo y elige: «Clásica» (módulos arriba), «Módulos a la izquierda» o «a la derecha» (una barra vertical a toda la altura), «Reels», «Reels a la derecha», «Espejo» o «Visor grande».',
          'En las de barra vertical, Inicio, Configuración, Importar y Guardar van juntos arriba de la barra, en una columna, y los módulos debajo.',
          '«Reels» pone el visor vertical a todo lo alto a la izquierda, el inspector en el centro y la biblioteca a la derecha, con el timeline debajo de ellos. «Reels a la derecha» es el espejo: el visor y la barra, a la derecha.',
          '«Espejo» lleva el inspector a la izquierda y la biblioteca a la derecha; «Visor grande» estrecha los paneles para que el visor ocupe lo máximo.',
          'Arrastra el borde del visor (en Reels) o de cualquier panel para cambiar su ancho; doble clic lo devuelve a como venía.',
        ],
        tips: ['Solo cambia cómo se ve la ventana: ni el video ni lo que exportas cambian, y se recuerda al cerrar la aplicación.', 'Una IA puede cambiarla con la orden «distribucion».'],
      },
      {
        title: 'Subtítulos y captions palabra por palabra',
        about: 'El módulo «Subtítulos» (icono de subtítulos, junto a Texto).',
        steps: [
          'Abre «Subtítulos»: arriba, «Escribir subtítulos solos» escucha la voz del video y pone cada frase en tarjetas cortas animadas al ritmo de las palabras.',
          'Arriba hay dos pestañas, que no son lo mismo: «Captions» (palabras que se animan al ritmo de la voz: primero «Por palabras», una palabra cada vez como en los videos de inmobiliarias, con las que mandan grandes en otra letra; luego los textos animados de la biblioteca como plantillas completas —con un clic cada caption sale con su letra, degradado, resplandor, sombras y modo de fusión—, luego más de 60 plantillas propias y todas las animaciones por palabra de Textos) y «Subtítulos» (la frase entera, quieta, con los más de 30 estilos del grupo «Subtítulos» de Textos). Elige una, el color de realce, el del texto y la altura.',
          'Si ya hay subtítulos en el timeline, al pulsar otra plantilla se cambian todos a la vez, con los mismos textos y tiempos. Ctrl+Z lo deshace.',
          '«Traducir a» pasa a otro idioma los que ya están puestos, con el mismo estilo y los mismos tiempos. Lo hace la IA que tengas en «Agentes».',
          '«Importar .srt» trae subtítulos de un archivo (las palabras se reparten por igual en cada frase) y «Guardar .srt» los guarda.',
          'La primera vez hay que descargar el modelo de voz (148 MB); después funciona sin conexión. Elige el idioma de la voz.',
        ],
        tips: [
          'Escribirlos solos no es perfecto: con el modelo básico pueden fallar las tildes, los nombres propios, los números y las partes con ruido. Revisa los textos y corrígelos eligiendo la tarjeta y editando «Contenido».',
          'Cada tarjeta marca la palabra que suena con el instante que da el reconocimiento: puede adelantarse o retrasarse una fracción de segundo.',
          'Tarda alrededor de lo que dura el video o algo menos, y solo trabaja la CPU. Puedes seguir editando mientras tanto.',
        ],
      },
      {
        title: 'Elegir categorías y subcategorías',
        about: 'Cada módulo de la izquierda las elige en desplegables.',
        steps: [
          'Pulsa el desplegable de arriba («Categoría», «Tipo»…): sale la lista con «Todo», tus favoritos y lo reciente, y debajo las categorías.',
          'Si la categoría tiene subcategorías (la familia, el tono del cristal, el estilo de una notificación, el movimiento…), aparece otro desplegable al lado.',
          'Flechas arriba y abajo para moverte, Intro para elegir, Esc para cerrar.',
        ],
        tips: ['Cada módulo abre en «Todo».'],
      },
      {
        title: 'Empezar desde un video ya hecho',
        about: 'La forma más rápida de tener un anuncio animado.',
        steps: [
          'En el inicio, o en «Plantillas» arriba, pasa el cursor por una ficha para verla moverse.',
          'Ábrela: quedan todas sus piezas en el timeline.',
          'Elige cada capa: sus textos y fotos están en «Contenido» y sus colores en «Estilo».',
          'Pon tu logo en todas desde Configuración → Video.',
        ],
        tips: ['Si lo que tienes abierto ya tiene algo, se crea un video nuevo: no se pisa nada.'],
      },
    ],
  },
  {
    name: 'Videos',
    topics: [
      {
        title: 'La pantalla de inicio',
        steps: [
          '«Video nuevo» crea uno; la tarjeta grande sigue el último.',
          'Los tres puntos de cada video: abrir, cambiar nombre, duplicar, borrar o añadirlo a un proyecto de tus espacios.',
          '«Abrir archivo» abre un .primecut guardado en otro sitio.',
        ],
        tips: ['Borrar lo manda a la papelera de Windows; los archivos que usaste no se tocan.', 'En Configuración → General puedes abrir directamente el último video.'],
      },
      {
        title: 'Configuración del video',
        about: 'Configuración (la rueda dentada, junto a Inicio) → Video.',
        steps: [
          'Cambia el nombre y el formato.',
          'Elige la resolución (720p, 1080p, 1440p o 4K) y los fotogramas por segundo (24, 25, 30, 50 o 60).',
          'Elige o importa un logo: se pone en todas las piezas con marca.',
          'Reúne el video en una carpeta, expórtalo empaquetado en un solo archivo o guarda una copia.',
        ],
        tips: ['Resolución y fotogramas se aplican al exportar recodificando; en «Automática» mandan los de tu primer video.'],
      },
      {
        title: 'Cómo se guarda mi video',
        steps: [
          'De fábrica se guarda solo mientras editas: medio segundo después de dejar de tocar.',
          'En Configuración → Guardado, «Guardar solo» elige cada cuánto: al momento, 5, 15 o 30 segundos, 1 o 5 minutos. Si eliges más tiempo y la aplicación se cierra de golpe, se puede perder lo de ese rato.',
          'En Configuración → Guardado puedes elegir «Preguntarme»: al cerrar, ir al inicio, abrir otro o crear uno nuevo pregunta Guardar, No guardar o Cancelar.',
          'Preguntando, Ctrl+S guarda; el punto junto al nombre indica que hay cambios sin guardar.',
        ],
        tips: [
          'Preguntando, si la aplicación se cierra de golpe, al reabrir el video se ofrece recuperar los cambios.',
          'Un video nuevo que no quieras guardar va a la papelera.',
        ],
      },
      {
        title: 'La isla: lo que tarda, su avance y los avisos',
        steps: [
          'Cuando algo tarda (exportar, quitar el fondo, calcular la cámara lenta, pasar el sonido por un plugin, abrir un video) aparece en el centro de la cabecera una píldora negra con su avance: se traga los iconos de la barra, que se esconden hacia ella. Al empezar se ensancha un momento.',
          'Tócala para ver todas las tareas, en una fila, con su tiempo restante y «Cancelar» en lo que se puede parar. Esc o un toque fuera la encogen. Todos los avisos (resultados, errores y los que llevan un botón, como «Ver en carpeta») salen también en ella, y en ningún otro sitio: se van solos, o con la equis; con el ratón encima, esperan.',
          'Al exportar, el personaje del agente sale en grande y salta a la isla. Si el video tarda, se da una vuelta por la ventana: dale un clic y verás. Cuando está listo, lo celebra.',
          'Al terminar dice el resultado (o «Terminado») y se retira: los iconos salen de nuevo con un rebote. Mientras graba la voz muestra el punto rojo.',
        ],
        tips: [
          'Sin actividad no hay isla: los módulos se reparten en dos mitades iguales a cada lado. Si no caben con nombre, se quedan con el icono (el nombre sale al pasar el ratón). Mientras los iconos están dentro de la isla no se pueden pulsar; si lo que tapa es un aviso, un toque en la barra lo quita. En el inicio, en la pantalla del agente, con un diálogo abierto o en una ventana estrecha, la isla flota arriba.',
          'Con «reducir movimiento» activado en el sistema no hay animación: los iconos se esconden y vuelven sin moverse.',
        ],
      },
      {
        title: 'Usar la aplicación en inglés',
        steps: [
          'La aplicación sigue el idioma de tu sistema: español si el sistema está en español; si no, inglés.',
          'Para elegirlo: Configuración → General → Idioma. La ventana se vuelve a abrir.',
        ],
        tips: [
          'Solo cambia la interfaz: los textos de tus videos y de las piezas se quedan como están.',
        ],
      },
      {
        title: 'Actualizar a una versión nueva',
        steps: [
          'Una vez al día, la aplicación mira si hay una versión nueva, la baja mientras trabajas y la instala al cerrarla. No hay que pulsar nada: un aviso arriba dice cuándo está lista.',
          'Con «Reiniciar», en ese aviso, se instala ya: cierra (pregunta si hay algo sin guardar), instala y la vuelve a abrir. Tus videos, sonidos y ajustes se quedan como estaban.',
          'En Configuración → General, «Actualizar sola» lo apaga: entonces solo avisa, con el botón «Actualizar». «Avisar de versiones nuevas» apaga también el aviso, y «Buscar ahora» mira en ese momento.',
        ],
        tips: [
          'La de la Microsoft Store se actualiza sola desde la Store.',
          'Con una conexión de uso medido (el móvil compartiendo datos) no baja nada sola: avisa y eliges tú.',
        ],
      },
      {
        title: 'Usar la aplicación desde el navegador (para IA)',
        steps: [
          'Para una IA que maneja un navegador: en «Configuración» → «Agentes», pulsa «Servir» y luego «Copiar» o «Abrir». También en una consola, «node agent/cli.ts servidor» (en la carpeta agent de la aplicación, primecut.mjs servidor) abre la aplicación entera para el navegador y dice su dirección.',
          'Abre esa dirección completa: lleva una clave, y sin ella no se puede entrar. Solo funciona en este equipo.',
          'Es el mismo programa, con tus videos y exportar. La IA lo maneja con window.primecut; su guía está en la misma dirección, en /agentes.md.',
          'Se para con «Parar», cerrando la ventana pequeña «servidor para el navegador» o con «servidor --parar».',
        ],
        tips: ['Comparte «Tus videos» con la ventana normal: no abráis el mismo video en las dos a la vez.'],
      },
      {
        title: 'Exportar e importar mi biblioteca',
        about: 'Configuración → Mi biblioteca.',
        steps: [
          '«Exportar» guarda en un archivo todo lo tuyo: materiales, acabados, estilos de texto con su fusión, elementos, transiciones, movimientos, efectos, fotos, plantillas y plugins. En «Qué exportar» eliges solo una parte para repartirla como pack.',
          '«Importar» suma la biblioteca de otra persona o la que dejó una IA (.json o un paquete .zip). Se suma a la tuya, no la pisa.',
          '«Guardar plantilla» guarda el video abierto como plantilla: sale la primera en «Plantillas».',
          'Debajo ves lo que hay en tu biblioteca y puedes quitar lo que no quieras.',
        ],
        tips: ['El archivo .json no lleva tus videos ni sonidos grandes: para que viajen, una IA exporta un paquete .zip con primecut_biblioteca.', 'Para guardar un elemento, una transición, un movimiento o un estilo de textos: clic derecho sobre capas del timeline.'],
      },
      {
        title: 'Qué puedo guardar en mi biblioteca',
        about: 'Lo tuyo sale en su módulo, en una categoría propia, y sirve para todos tus videos.',
        steps: [
          'Estilo de texto: elige el texto → «⋯» del panel derecho → «Guardar como mi estilo». Sale arriba en el panel Texto.',
          'Estilo de varios textos (título y subtítulo, tercio inferior…): elige 2 a 4 textos → clic derecho → «Guardar como mi estilo de textos».',
          'Efecto mío: pon y ajusta varios efectos en una capa → «Guardar como efecto mío». Sale en Efectos → «Mis efectos».',
          'Transición o elemento: elige las capas → clic derecho → «Guardar como mi transición» o «Guardar la capa como mi elemento». Salen en Gráficos → De plantillas.',
          'Movimiento: una capa con fotogramas clave → clic derecho → «Guardar su movimiento como mío». Sale en Animaciones.',
          'Preajuste de un clip («⋯» → «Guardar preajuste»), curva de velocidad («Guardar como curva mía»), plantilla, letra («Importar letra…») y plugin (Plugins → Crear).',
        ],
        tips: ['Materiales, acabados y efectos hechos con fórmulas, por ahora los guarda una IA (primecut_biblioteca).', 'La guía completa está en primecutpro.app/docs.'],
      },
      {
        title: 'Crear un pack para compartir',
        about: 'Un pack es una parte de tu biblioteca en un archivo: de textos, de efectos, de transiciones, de animaciones, de plantillas o de plugins.',
        steps: [
          'Haz las piezas en un video y guárdalas en tu biblioteca, cada una con un nombre que diga de qué pack es («Neón · Título»).',
          'Configuración → Mi biblioteca → «Qué exportar»: elige la parte (Estilos de texto, Efectos, Transiciones, Movimientos y curvas, Elementos, Plantillas, Materiales y acabados o Plugins).',
          'Pulsa «Exportar»: sale un archivo .json listo para repartir.',
          'Pruébalo antes en otro equipo: «Importar» y mira que todo sale.',
        ],
        tips: ['Si el pack lleva videos o sonidos, una IA lo exporta como .zip con primecut_biblioteca.', 'No metas letras, fotos ni sonidos de otros sin derechos.'],
      },
      {
        title: 'Instalar un pack',
        steps: [
          'Configuración → Mi biblioteca → «Importar» y elige el .json o el .zip.',
          'Te dice cuánto ha entrado de cada cosa; lo que ya tenías no se toca.',
          'Cada cosa sale en su sitio: textos en Texto, efectos en «Mis efectos», transiciones y elementos en Gráficos → De plantillas, movimientos en Animaciones.',
          'Para quitar algo, debajo de «Mi biblioteca» está la lista con su papelera.',
        ],
        tips: ['Todo se revisa al entrar: un archivo raro no rompe nada y nunca se ejecuta código.', 'Un plugin suelto (.pcp) se instala con doble clic.'],
      },
      {
        title: 'Packs de sonidos',
        about: 'Tus sonidos están en Documentos\\Prime Cut Pro\\Sonidos, una subcarpeta por categoría.',
        steps: [
          'Crear uno: una carpeta con una subcarpeta por categoría («Whoosh», «Clics»…) y sus audios (MP3, WAV, M4A, OGG, FLAC, AAC u Opus), con el nombre que quieres ver.',
          'Comprímela en un .zip con un LEEME.txt que diga de quién son y si se pueden usar en algo comercial.',
          'Instalarlo: descomprime sus subcarpetas en Documentos\\Prime Cut Pro\\Sonidos y abre Audio: salen como categorías.',
          'Uno a uno: Audio → «Acciones» → «Añadir a mi biblioteca…».',
        ],
        tips: ['Revisa los derechos de cada sonido antes de usarlo en algo comercial.'],
      },
      {
        title: 'Plugins',
        about: 'Módulo «Plugins»: herramientas automatizadas con sus ajustes, como los paneles de los paquetes de motion.',
        steps: [
          'Elige un plugin (barrido de píxeles, cuadrícula, animación de texto, contador, carrusel, cursor, título…). Cada ficha se mueve: así ves qué hace.',
          'Ábrelo y cambia sus ajustes: dirección, cuándo (entrada, salida o las dos), duración, color… La vista previa de arriba cambia al momento.',
          'Si cambia una capa (barrido, cuadrícula, animación de texto), elige antes la capa en el timeline. Luego pulsa «Aplicar»; «Quitar» lo deshace.',
          '«Cuadrícula» rompe la escena en baldosas (2×2, 3×3, 4×4 o 5×3) que aparecen una tras otra en el orden que elijas. «Entre clips» la pone de transición en el corte; con entrada o salida, también tiene espaciado y esquinas.',
          'Si crea su capa (contador, carrusel, cursor), sale en el cursor de reproducción.',
        ],
        tips: [
          'Los ajustes que usaste se quedan para la próxima vez.',
          'Una IA también crea e instala plugins (primecut_plugins) y salen aquí, los primeros.',
        ],
      },
      {
        title: 'Crear tu propio plugin',
        about: '«Plugins» → «Crear». Sin escribir código.',
        steps: [
          'Ponle nombre y elige qué hace: animar una capa, animar un texto, poner una pieza o una transición.',
          'Elige una o varias animaciones, piezas o transiciones. Con varias, quien lo use elige una en fichas con su vista previa.',
          'Decide lo que verá quien lo use: cuándo (entrada, salida o que elija), duración, color, por letra o palabra, texto… Marca «Que lo cambie» o déjalo fijo.',
          'Arriba lo ves en marcha; en «Probar sus ajustes» los pruebas. Pulsa «Guardar»: sale el primero en «Mis plugins».',
          'Si lo vas a compartir, ponle tu nombre en «Autor» y una «Versión» (1.0, 1.1…): sube la versión cuando lo cambies.',
        ],
        tips: [
          'Para lo que el creador no cubre, la pestaña «JSON» edita el plugin entero.',
          'En un plugin de serie, «Copiar y editar» hace uno tuyo a partir de él.',
        ],
      },
      {
        title: 'Instalar y compartir plugins',
        about: 'Un plugin es un archivo .pcp (Prime Cut Plugin): con doble clic se instala.',
        steps: [
          'Haz doble clic en el .pcp: se abre Prime Cut Pro (o la ventana que ya tenías abierta) y pregunta «¿Instalar este plugin?».',
          'O en «Plugins» → «Instalar», pulsa «Elegir .pcp» y busca el que te pasaron (puedes elegir varios), o arrástralo al módulo «Plugins».',
          'O cópialo en Documentos → Prime Cut Pro → Plugins: se instala solo al abrir el módulo. Para actualizarlo, copia el nuevo encima.',
          'Para compartir el tuyo, ábrelo y pulsa «Exportar»: guarda su .pcp para pasarlo. En «Editar» le pones autor y versión.',
        ],
        tips: [
          'Al instalar se revisa cada plugin: solo entra lo que funciona y se dice qué falla. Un plugin no ejecuta código.',
          'Si ya lo tenías, avisa de que es una actualización y de qué versión a cuál.',
          'Los .json de antes siguen valiendo, y también se puede pegar su texto en «Instalar».',
          '«Bajar un ejemplo para probar» guarda un plugin de ejemplo para practicar la instalación.',
        ],
      },
      {
        title: 'Guardar mis propias plantillas',
        steps: ['Monta tu video.', 'Abre «Plantillas» y pulsa «Guardar este montaje».', 'Vuelve a usarla cuando quieras, si quieres con tus videos y fotos.'],
      },
      {
        title: 'Pasar el montaje a Premiere, DaVinci o Final Cut',
        about: 'Y traer el suyo, con un XML o una EDL.',
        steps: [
          'Para sacarlo: Configuración (la rueda dentada) → Video → «Otros editores» → «Guardar XML…» (todas las pistas) o «Guardar EDL…» (una de video y dos de sonido).',
          'Para traerlo: en el inicio, «Traer montaje», y elige el .xml o el .edl. Se abre en un video nuevo.',
        ],
        tips: [
          'Viajan los cortes: qué archivo, de qué segundo a cuál, en qué pista y cuándo. Textos, piezas, efectos y color no, y se te dice qué se quedó fuera.',
        ],
      },
      {
        title: 'Llevar un video a otro equipo',
        about: 'Las grabaciones no viajan solas: el video solo apunta a ellas.',
        steps: [
          'Lo más cómodo, un solo archivo: Configuración (la rueda dentada) → Video → «Exportar empaquetado». Te dice cuánto ocupará y crea un .primecutpack con el video y todos sus videos, fotos y sonidos.',
          'En el otro equipo, pulsa «Abrir archivo» (en el inicio, o Ctrl+Mayús+O) y elige el .primecutpack: se abre solo, sin pasos más.',
          'Si prefieres una carpeta: «Reunir en una carpeta». Copia esa carpeta entera al otro equipo y allí «Abrir archivo» el .primecut.',
        ],
        tips: ['Un .primecutpack es un .zip normal: se puede abrir con cualquier programa de zip. Al abrirlo en otro equipo, sus archivos quedan en Documentos\\Prime Cut Pro\\Paquetes.', 'Por seguridad solo se sacan el video y los archivos de su carpeta Medios; nada que se pueda ejecutar.', 'Las letras instaladas solo en tu Windows se verán como Segoe UI en un equipo que no las tenga.'],
      },
    ],
  },
  {
    name: 'Equipo y clientes',
    topics: [
      {
        title: 'Ordenar mis videos en proyectos y carpetas',
        about: 'Un espacio tiene proyectos, un proyecto tiene carpetas y en ellas van los videos.',
        steps: [
          'Pulsa «Espacios», en el inicio o arriba en el editor, y «Nuevo proyecto»: uno por cliente, por campaña o como prefieras.',
          'Debajo del proyecto, «Nueva carpeta» reparte sus videos: reels, anuncios, lo que necesites.',
          'Pulsa «Añadir video»: escribe un nombre para empezar uno o elige uno que ya tienes. Con un clic se abre en el editor; arrástralo a una carpeta para guardarlo en ella.',
          'El estado se cambia debajo de cada video. Arriba, «Columnas por estado» los reparte en columnas: ahí añades, renombras y ordenas los estados.',
          'Los tres puntos de un video guardan su cliente, contacto, responsable, fecha y notas.',
        ],
        tips: [
          '«Lo mío» deja a la vista tus videos, y los atrasados salen en rojo.',
          'Borrar un proyecto o una carpeta no borra sus videos: siguen en el inicio.',
          '«Cambios» dice quién hizo qué y cuándo.',
        ],
      },
      {
        title: 'Trabajar en equipo',
        about: 'Un espacio de equipo reúne sus proyectos y sus personas.',
        steps: [
          'En «Espacios», abre el menú de arriba a la izquierda y pulsa «Crear espacio de equipo». La primera vez entras con Google en tu navegador.',
          'Pulsa «Invitar», escribe el correo de Google de cada persona y elige si puede editar o solo mirar.',
          'Mándale la invitación. En su Prime Cut Pro pulsa «Espacios» y «Tengo una invitación», y la pega.',
          'Los proyectos que crees en ese espacio los ve todo el equipo. Con «Compartir video», también pueden editar ese video.',
        ],
        tips: [
          '«Mi espacio» es solo tuyo y funciona sin cuenta.',
          'El espacio se guarda en el Google Drive de quien lo crea.',
        ],
      },
      {
        title: 'Compartir un video y editar por turnos',
        steps: [
          'Con el video abierto, pulsa el icono de personas de arriba y elige con quién: solo con quien invites o en un proyecto de tu equipo.',
          'El video y sus archivos se suben a Google Drive una vez; después solo viajan los cambios.',
          'Edita una persona a la vez: las demás ven quién es y les llegan los cambios. Con «Pedir turno» se pide el relevo.',
        ],
        tips: [
          'Los cambios se suben solos unos segundos después de dejar de tocar; «Sincronizar ahora» los sube al momento.',
          'Si dos personas cambian lo mismo sin conexión, se guardan las dos versiones.',
        ],
      },
      {
        title: 'Enviar un video a mi cliente',
        about: 'Lo ve y lo comenta en su navegador, sin instalar nada.',
        steps: [
          'En «Espacios», pulsa los tres puntos del video y «Enviar video». Elige el archivo que exportaste.',
          'Copia el mensaje con el enlace y mándaselo por donde hables con él.',
          'Sus comentarios llegan a ese video. Si escribe «Aprobado», queda aprobado.',
          'Con «Nueva versión» subes otro video y el enlace sigue siendo el mismo.',
        ],
        tips: [
          'Quien tenga el enlace puede ver el video y comentarlo.',
        ],
      },
    ],
  },
  {
    name: 'Cortar y montar',
    topics: [
      {
        title: 'Cortar y recortar',
        steps: [
          'S (o Ctrl+B) divide en el cursor.',
          'Q recorta desde el inicio hasta el cursor y W desde el cursor hasta el final.',
          'Supr borra lo elegido y cierra el hueco.',
          'También puedes arrastrar el borde de un clip.',
        ],
        tips: ['La cuchilla (B) corta donde hagas clic; A vuelve a la herramienta de selección.'],
      },
      {
        title: 'Moverme por el video',
        steps: [
          'Espacio reproduce o pausa; J, K y L van atrás, paran y avanzan (repetir acelera).',
          'Las flechas ← → avanzan un cuadro; con Mayús, diez.',
          '↑ ↓ saltan entre cortes; Inicio y Fin van a los extremos.',
          'Ctrl + rueda acerca el timeline; el botón ↔ lo ajusta a la ventana.',
          'La barra de debajo del timeline lo desplaza a los lados: arrastra el asa o haz clic en ella.',
        ],
      },
      {
        title: 'Imán, ajuste y huecos',
        steps: [
          'Con el imán (P) encendido, al borrar se cierra el hueco.',
          'Apagado, queda un hueco negro y en silencio y colocas los clips donde quieras. El fondo negro del video no es un hueco: se queda.',
          'El ajuste (N) pega lo que arrastras a los cortes.',
        ],
      },
      {
        title: 'Poner un video o una foto encima de otro (en una pista)',
        steps: [
          'Elige el archivo en la biblioteca y pulsa C, usa el botón Pista o arrástralo a una pista de encima de la principal.',
          'Arrástralo sobre el visor para colocarlo; Alt + rueda lo agranda.',
          'En «Básico» → «Posición y tamaño» hay botones para dejarlo en una esquina.',
        ],
        tips: ['La imagen tapa a la principal, pero la voz de la principal sigue sonando.', 'Hay hasta 64 pistas de video encima y 64 de audio.'],
      },
      {
        title: 'Quitar silencios',
        steps: ['Pulsa X.', 'Ajusta el nivel y la duración mínima del silencio.', 'Confirma: se quitan y se cierran los huecos.'],
      },
      {
        title: 'Cortar por el texto',
        about: 'Quitar palabras, muletillas o pausas tachándolas.',
        steps: ['En «Texto» pulsa «Cortar por el texto…».', 'La primera vez hay que descargar el modelo de voz en «Subtítulos».', 'Tacha lo que sobra y se quita del timeline.'],
      },
      {
        title: 'Elegir la mejor toma',
        about: 'Grabaste lo mismo varias veces: se queda la mejor de cada frase.',
        steps: ['Pon todas las tomas en el timeline.', 'En «Audio», abre el menú y pulsa «Elegir la mejor toma…».', 'Si tienes el guion, pégalo: se monta en ese orden y lo demás se quita.', 'Pulsa «Escuchar el video». De cada frase repetida se propone la más completa y limpia.', 'Escucha los intentos, cambia el que quieras y pulsa «Montar con las elegidas».'],
        tips: ['No se juzga el tono: si una frase suena mejor en otra toma, elígela tú.', 'Hace falta el modelo de voz, que se descarga una vez en «Subtítulos».', 'Al agente: «monta estas tomas con este guion y ponle subtítulos».'],
      },
      {
        title: 'Clips cortos de un video largo',
        about: 'De una entrevista, un directo o un pódcast, los mejores momentos listos para Reels, TikTok o Shorts.',
        steps: ['Pon el video en el timeline y en «Medios» pulsa «Clips».', 'Elige cuántos, cuánto duran y si los quieres en vertical y con captions.', 'Pulsa «Escuchar el video». Salen los momentos que mejor se entienden solos: escúchalos y quita los que no quieras.', 'Pulsa «Crear». Cada clip queda en su pestaña, encima de las pistas, para retocarlo y exportarlo.'],
        tips: ['Se hacen en un video aparte: el tuyo se queda como está.', 'Hace falta el modelo de voz, que se descarga una vez en «Subtítulos».', 'Al agente: «saca tres clips de 30 segundos de este video».'],
      },
      {
        title: 'Un video al ritmo de la música',
        about: 'Tus videos y fotos cambian de plano en los golpes de una canción.',
        steps: ['Añade tus videos, tus fotos y la canción en «Medios».', 'Pulsa «Ritmo», elige la canción y marca lo que quieres que salga.', 'Elige los cambios —tranquilo, normal o rápido— y cuánto dura. Si es más corto que la canción, se usa su mejor parte.', 'Pulsa «Montar».'],
        tips: ['Donde la canción sube, los planos cambian más deprisa.', 'Si ya tenías algo montado, sale en otra pestaña.', 'Todo queda en el timeline: cambia un plano con «Reemplazar» (R).'],
      },
      {
        title: 'Revisar y marcar un trozo antes de añadirlo',
        steps: ['Pulsa el botón de corchetes de un video en la biblioteca.', 'Marca la entrada con I y la salida con O.', 'Añádelo: entra solo ese trozo.'],
      },
      {
        title: 'Reemplazar un clip',
        steps: ['Elige el archivo nuevo en la biblioteca.', 'Elige el clip del timeline y pulsa R. Conserva su sitio y su duración.'],
      },
      {
        title: 'Deshacer solo en un clip',
        steps: ['Clic derecho sobre el clip → «Deshacer en este clip», o elígelo y pulsa Ctrl+Alt+Z.', 'Repítelo para ir más atrás: el resto del timeline se queda como está.'],
        tips: ['Vuelve atrás lo que cambiaste en el clip: color, efectos, texto, velocidad, animación. Moverlo, recortarlo o borrarlo se deshace con Ctrl+Z.'],
      },
      {
        title: 'Marcadores y grupos',
        steps: ['Ctrl+M pone un marcador; doble clic le cambia el nombre.', 'Ctrl+G agrupa lo elegido y Ctrl+Mayús+G lo desagrupa.', 'Doble clic en una capa de un grupo (en el timeline o en el visor) entra en el grupo para editarla sola; haz clic fuera para salir.', 'Clic derecho sobre un grupo → «Desagrupar» o «Crear clip compuesto» (la precomposición).'],
        tips: ['Los marcadores se exportan como capítulos en MP4, MOV, MKV, WebM y M4A.'],
      },
      {
        title: 'Elegir varias capas y alinearlas',
        steps: [
          'En el visor, Mayús o Ctrl + clic suma o quita una capa, y arrastrar desde un sitio vacío (o con Mayús) dibuja un recuadro que elige las que toca. En el timeline vale igual: arrastra desde un hueco de las pistas o desde el espacio de debajo. Ctrl+A elige todo.',
          'Arrastra cualquiera de las elegidas sobre el video para moverlas juntas.',
          'A la derecha, «Alinear y repartir»: alinear por un borde o por el centro, repartir con huecos iguales y ordenar en fila, columna o cuadrícula. «Entre sí» usa las capas; «Con el cuadro» (o Alt al pulsar), el video.',
        ],
        tips: ['Un grupo se mueve entero. Los textos guardan un pequeño margen con el borde del video.'],
      },
      {
        title: 'Multicámara',
        steps: ['Elige un clip.', 'En la biblioteca, elige la otra cámara o grabadora y pulsa «Sincronizar»: se alinean por el sonido.', 'Las teclas 1, 2… eligen qué cámara se ve desde el cursor.'],
      },
      {
        title: 'Editar fluido con copias ligeras (proxies)',
        steps: [
          'Los videos de más de 1080p se copian solos en pequeño por detrás y el visor pasa a leer la copia (se ve «Proxy» en Medios).',
          'En Configuración → Edición → «Copias ligeras (proxies)» eliges: más de 1080p, siempre o nunca.',
          'Para un archivo suelto, usa el botón del rayo en su miniatura de Medios.',
        ],
        tips: ['Al exportar se usa siempre el video original, a su tamaño.', 'Las copias se guardan en la caché; si se borran, se vuelven a hacer.'],
      },
      {
        title: 'Varias líneas de tiempo en un video',
        about: 'Por ejemplo, la versión larga y la corta, o cada parte de un video por separado.',
        steps: [
          'Pulsa el botón de capas de la barra del timeline, o clic derecho → «Nueva línea de tiempo» o «Duplicar esta línea de tiempo».',
          'Con dos o más salen pestañas sobre el timeline: un clic abre una y doble clic le cambia el nombre.',
          'La flecha de una pestaña pone esa línea de tiempo en el cursor de la que estás editando, como un clip compuesto.',
        ],
        tips: [
          'Todas comparten los archivos y la forma del video. Se exporta la que está abierta.',
        ],
      },
      {
        title: 'Prerenderizar un tramo pesado',
        about: 'Si un tramo con muchos efectos va a saltos, se calcula una vez y se ve fluido.',
        steps: [
          'Marca el tramo con I y O, o elige los clips pesados, y pulsa el rayo de la barra del timeline.',
          'Cuando termina, sale una línea verde en la regla. Si cambias algo de ese tramo, se vuelve a ver sin prerenderizar.',
        ],
        tips: [
          'Hasta dos minutos cada vez. Dura mientras la aplicación está abierta y no cambia lo que se exporta.',
        ],
      },
      {
        title: 'Clip compuesto',
        steps: [
          'Elige varios clips y, con clic derecho, «Crear clip compuesto».',
          'Se mueve, escala, recorta y anima como uno solo.',
          'Doble clic (o «Editar dentro») abre lo de dentro como un timeline normal.',
          '«Volver» regresa con los cambios puestos; allí un solo «Deshacer» los quita.',
          '«Ver con lo de fuera» enseña lo que hay detrás y la posición y los efectos del compuesto.',
          'Si exportas estando dentro, sale el video entero y sigues donde estabas.',
          '«Deshacer clip compuesto» vuelve a dejar las capas sueltas.',
        ],
        tips: ['No admite cambio de velocidad, croma, máscara ni animaciones de la lista.'],
      },
      {
        title: 'Reutilizar lo de las plantillas',
        about: 'Fondos, partes de interfaz, textos, acabados y movimientos de cada plantilla, sueltos.',
        steps: [
          '«Gráficos» → «De plantillas»: fondos, partes de interfaz y estilos de texto; un clic los pone en el cursor.',
          '«Materiales» → «De plantillas»: sus degradados y resplandores.',
          '«Animaciones» → «De plantillas»: sus movimientos de entrada, para la capa elegida.',
        ],
      },
      {
        title: 'Un texto hecho de partículas',
        steps: [
          'En «Gráficos» → «Efectos de texto», pon «Enjambre que forma el texto».',
          'Escribe tu palabra en «Contenido».',
          'En «Estilo» elige si las motas forman el texto, lo deshacen o solo dan vueltas, y sus colores.',
        ],
      },
      {
        title: 'Empezar con una plantilla',
        steps: [
          'Abre «Plantillas» y elige una de las tres primeras: lanzamiento, tu app con botones o producto y oferta.',
          'Cada texto, foto y botón es una capa con su nombre: elígela y cambia lo tuyo a la derecha.',
          'Cambia los colores de los fondos en «Estilo», y los botones en «Contenido».',
        ],
      },
      {
        title: 'Clic derecho en el timeline',
        steps: ['Sobre un clip: cambiar el nombre, color de la tarjeta, cortar, reemplazar, duplicar, copiar, silenciar, separar el audio, congelar, invertir, ocultar, animar, color, velocidad, posición y marcador.', 'En un sitio vacío: pegar, marcador, texto o importar.'],
      },
      {
        title: 'Macros: repetir lo mismo con un toque',
        about: 'El botón de macros, arriba a la izquierda.',
        steps: [
          'Elige un clip, abre «Macros» y usa uno de los que ya vienen: «Entra y sale suave», «Look de cine», «Cámara lenta suave»…',
          'Para hacer el tuyo, pulsa «Grabar», haz tus cambios en un clip y pulsa «Terminar» (Ctrl+Mayús+M empieza y termina).',
          'Elige otro clip, o varios, y pulsa el macro: hace lo mismo en cada uno.',
          'Alt+1 a Alt+9 usan los tuyos, por orden.',
        ],
        tips: ['Un macro entero se deshace con un solo Ctrl+Z.', 'Viajan en «Exportar mi biblioteca», para usarlos en otro equipo.'],
      },
      {
        title: 'Nombres y colores de elementos y pistas',
        steps: ['Clic derecho sobre una capa, en el timeline o en el visor → «Cambiar nombre…» o uno de los puntos de color.', 'Clic derecho sobre el nombre de una pista, a la izquierda, para renombrarla o darle color.'],
        tips: ['El color es solo para organizarte: no cambia el video.'],
      },
      {
        title: 'Pistas: silenciar, ocultar y bloquear',
        steps: ['Junto al nombre de cada pista: el ojo oculta, el altavoz silencia y el candado bloquea.'],
        tips: ['Lo oculto no se ve ni se exporta, pero su sonido sigue.', 'Lo bloqueado no se puede mover ni cambiar.'],
      },
    ],
  },
  {
    name: 'Imagen y color',
    topics: [
      {
        title: 'Formato: horizontal, vertical, cuadrado',
        steps: ['Usa el desplegable de la esquina del visor o la configuración del video.', 'En cada clip, «Básico» → «Posición y tamaño» decide si se ajusta o rellena y permite girar; recortar está en «Más».'],
      },
      {
        title: 'Velocidad, congelar e invertir',
        steps: [
          'En la pestaña «Básico», de 0,25× a 4×.',
          'En «Más» → «Curva de velocidad»: trece preajustes y puntos que se arrastran.',
          'El rombo de cada tramo lo dobla: cambio de golpe al principio o disparo al final. Doble clic en el rombo lo deja suave.',
          '«Latigazo y frenazo», «Valle», «Doble golpe» y «Despegue» son rampas bruscas de edición de reels.',
          '«Congelar» inserta 2 segundos con el cuadro del cursor; «Invertir» crea un video al revés.',
          'Con la velocidad por debajo de 1×, «Suavizar» crea los fotogramas que faltan siguiendo el movimiento y «Fundir» mezcla uno con el siguiente (más rápido). «Quitar fluidez» vuelve al original.',
        ],
        tips: ['Con una curva muy brusca puede notarse algún salto en el sonido.'],
      },
      {
        title: 'Corregir el color',
        steps: ['En la pestaña «Color»: exposición, contraste, saturación, temperatura, tinte y tono.', 'Cuatro ruedas para sombras, medios, luces y todo.', '«Igualar color con» copia el aspecto de otro clip.', 'En «Curvas», arrastra la curva general o la de rojo, verde o azul: un clic añade un punto y el doble clic lo quita.'],
        tips: ['Bajo el visor puedes poner la parada RGB, el histograma o el vectorscopio para medir.', 'Los videos HDR se ven y se editan en color normal; para que el archivo salga en HDR, marca «Conservar HDR» al exportar.'],
      },
      {
        title: 'LUTs, efectos y transiciones',
        steps: [
          'Ábrelos desde la barra de arriba; las miniaturas enseñan cómo quedan.',
          'Se ponen con un clic o arrastrándolos.',
          'Las transiciones entran en el corte elegido o en el más cercano al cursor.',
          'Un efecto soltado sobre un elemento es solo de ese; soltado en un hueco libre de arriba crea una capa de ajuste que afecta a todo lo de debajo.',
          'Con un clic va a lo que tengas elegido; sin nada elegido, como capa de ajuste.',
        ],
        tips: [
          'En el panel de la derecha se ajustan intensidad, duración y velocidad.',
          'Hay 339 efectos animados (cámara, impactos, zoom, giros, glitch, retro, luz, ondas, espejos, dibujo y ambiente) y 1.394 transiciones propias.',
          'Con varios efectos puestos y ajustados, «Guardar como efecto mío» los junta en uno que sale en «Mis efectos», arriba del panel Efectos.',
          'La estrella guarda favoritos.',
          'La intensidad de un LUT se cambia en el panel derecho (Color → LUT). Todavía no se pueden importar LUTs propios (.cube).',
        ],
      },
      {
        title: 'Capas en 3D y cámara',
        about: 'Profundidad y giros en 3D, y cámaras con lentes, movimientos hechos y desenfoque por distancia.',
        steps: [
          'Elige una capa y, en «Animar» → «Propiedades» → «3D», cambia «Profundidad», «Inclinación 3D» o «Giro 3D» (se pueden animar con claves).',
          'Abre el módulo «Cámaras» (arriba, entre «Animaciones» y «Gráficos») y pulsa «Añadir cámara», o arrastra una ficha a un hueco libre de arriba del timeline.',
          'Con la cámara elegida, un clic en una ficha se lo pone a ella: «Tipos» (un nodo o dos nodos), «Lentes» (de 24 a 135 mm), «Movimientos» (dolly, travelling, órbita, grúa, vértigo, en mano, rack focus, paneo) y «Profundidad de campo» (retrato, macro…).',
          'En el inspector, «Cámara» enseña su tipo, su lente y cada propiedad (posición, objetivo, inclinación, giro, enfoque, apertura) con el rombo para animarla; las curvas están en «Propiedades».',
          'Para apagarla sin borrarla, pulsa el ojo que lleva en el timeline o apaga «Cámara activa».',
          'Debajo del visor, «Vista de cámara» deja mirar la escena desde delante, detrás, los lados, arriba, abajo o girando con el ratón (Personalizada): sale un esquema con las capas en 3D y la cámara. Solo cambia cómo lo ves.',
        ],
        tips: [
          'La cámara solo afecta a las capas que tienen algo en 3D.',
          'Manda la cámara encendida de la pista más alta en cada momento (lleva una marca verde); si ninguna está encendida, las capas 3D se ven con la cámara de siempre.',
          'Una cámara de dos nodos mira siempre a su objetivo; una de un nodo gira donde tú le digas.',
          'Para el efecto vértigo, anima la lente de 24 a 135 mm: lo del centro no cambia y el fondo se estira.',
          'Una profundidad mayor aleja la capa; negativa, la acerca.',
        ],
      },
      {
        title: 'Cámara y desenfoques por zonas',
        about: 'Ojo de pez, abombado, remolino, zoom o giro borroso, y desenfoques que van por las orillas, el centro o un lado.',
        steps: [
          'Abre «Efectos»: arriba están los grupos «Cámara» y «Desenfoque por zonas».',
          'Ponlo sobre un elemento o como capa de ajuste para todo lo de debajo.',
          'En el panel de la derecha elige la forma de la zona (lineal, radial o franja), el centro, el ángulo, desde dónde y la suavidad.',
          '«Invertir» cambia las orillas por el centro; «Desvanecer» además la hace desaparecer.',
        ],
        tips: [
          'Se combinan: pon dos o más a la vez.',
          'Al desvanecer un elemento asoma lo de debajo; en una capa de ajuste queda negro.',
          'En «Transiciones» → «Cámara» están los mismos gestos para pasar de un clip a otro.',
        ],
      },
      {
        title: 'Pedirle un video al agente',
        about: 'El botón «Agente», arriba junto a «Exportar»: le escribes lo que quieres y monta el video en capas que puedes editar.',
        steps: [
          'Pulsa «Agente» y elige «Abrir harness». La primera vez, pulsa el modelo (en la caja de escribir) o «Ajustes» (abajo a la izquierda), elige el proveedor y pega su clave. Se guarda cifrada en este equipo y no vuelve a verse.',
          'A la izquierda están tus videos con sus conversaciones y, en «Conversaciones», los nuevos que aún no abriste. «Video nuevo» monta uno desde cero; «Nueva conversación» o el «+» de un video trabajan sobre ese, y encima de la caja de escribir eliges sobre cuál. Añade con «+» un video de referencia o tu logo, fotos y música, y escribe el encargo.',
          'Mientras trabaja ves lo que hace, lo que mira y su timeline. Si le escribes, lo tiene en cuenta; el cuadrado lo para y entrega lo hecho.',
          'Uno nuevo no toca el tuyo: «Abrir en el editor» lo pasa a tus videos. Sobre el que tienes abierto, lo suyo entra al terminar como un solo paso: «Deshacer lo del agente» o Ctrl+Z.',
        ],
        tips: [
          'Puedes seguir pidiéndole cambios en la misma conversación o abrir otra sobre el mismo video; todas se guardan en este equipo, se buscan con la lupa de arriba y las flechas vuelven a la anterior.',
          'Trabaja en un encargo a la vez: mientras tanto puedes mirar las otras conversaciones.',
          'Si cambias el video mientras trabaja, al terminar te pregunta qué se queda.',
          'Busca en internet cuando lo necesita: cómo se hace un efecto, datos de una marca y letras libres de hoy para tus textos. Lo que baja se queda en la carpeta del encargo.',
          'Si la IA crea algo ofensivo o inapropiado, pulsa «Denunciar contenido» debajo de su respuesta: se abre la página para avisarnos. No se envía nada solo.',
        ],
      },
      {
        title: 'Personalizar tu agente',
        about: 'Elige su mascota: gatito, llama, unicornio, angelito… o mezcla la forma, el color y los atuendos que quieras.',
        steps: [
          'Pulsa «Agente», arriba, y «Personalizar agente».',
          'En «Todas» están las que ya vienen vestidas: un clic y la llevas puesta en toda la aplicación.',
          'En «Forma», «Color», «Cabeza», «Cara» y «Espalda» la mezclas a tu gusto. «Al azar» te sorprende y «El original» vuelve a la de siempre.',
        ],
        tips: ['Escribe encima de su nombre para ponerle el tuyo. Al volver a un video sale a saludarte: contéstale o sigue a lo tuyo.', 'Pásale el ratón o dale un clic: las orejas, las alas y los gorros se mueven sueltos.', 'Si la prefieres sin mascota, apaga «Mostrar mascota» ahí mismo o en Configuración → Apariencia.'],
      },
      {
        title: 'Que una IA use la aplicación',
        about: 'Claude Code, Codex, Gemini y otras pueden montar videos por ti, viendo tu ventana o trabajando en archivos.',
        steps: [
          'Arriba, a la derecha, está el botón de otros programas (el icono de persona; también «Otros programas» en la pantalla «Agente»): ábrelo cuando quieras. Su punto es verde si una IA puede usar la aplicación y gris si está apagada.',
          'En «Conectar», enciende «Permitir que una IA use esta aplicación» y pulsa «Conectar» en tu programa (Claude Code, Codex, Gemini…); vuelve a abrirlo después. La primera vez se descarga Node, lo que mueve la conexión: tarda un momento y no hay que instalar nada.',
          'En primecutpro.app/conectar hay un texto para pegar en Codex, Claude, OpenCode y otras: la IA se conecta sola y copia las skills.',
          'También puedes copiar la configuración MCP a mano en «MCP (copiar y pegar)» y pegarle al agente las instrucciones, la skill y las guías en «Skills e instrucciones».',
          'Pídele, por ejemplo: «recrea este video en el video abierto». Lo que haga se deshace con Ctrl+Z.',
        ],
        tips: ['Cualquier IA conectada también puede buscar en internet, leer páginas y elegir letras libres actuales (primecut_web) para documentarse y acertar con la tipografía.', 'Viene encendido y solo funciona dentro de tu usuario de Windows; no abre nada a la red. Lo apagas en la ventana «Agentes» o en Configuración → Agentes.', 'La IA no puede tocar la ventana «Agentes»: conectar programas, descargar Node o cambiar el permiso lo haces tú.'],
      },
      {
        title: 'Botones animados',
        about: 'Quince diseños: con halo, aurora, neón, que se abren, con clic, de descarga, interruptor…',
        steps: [
          'Abre «Gráficos» y la categoría «Botones».',
          'En «Contenido» cambia el texto y elige el icono, «Un punto» o «Sin icono», y a qué lado va.',
          'En «Animar» elige «Movimiento del icono»: quieto, empuja, vuela, rebota, gira, late o se sacude.',
          'En «Estilo» cambia los colores; algunos traen «Colores listos».',
        ],
        tips: ['En «Barra que se abre» y «Botones redondos», cada línea es «icono|texto».'],
      },
      {
        title: 'Degradados de luz',
        about: 'Diecisiete degradados que valen como material y como fondo, quietos o en movimiento.',
        steps: [
          'Como fondo: «Gráficos» → «Fondos».',
          'Como material: «Materiales» → «Degradados», con un texto o una forma elegidos.',
          'En letras y figuras, degradados y orbes envuelven cada trazo; ajústalo con «Seguir la forma» en «Estilo».',
          'En «Estilo» cambia sus colores y pon, si quieres, la trama de puntos.',
          '«Velocidad» (fondo) o «Movimiento» (material) en 0 los deja fijos.',
        ],
      },
      {
        title: 'Botones y tarjetas con brillo («Luz y cristal»)',
        steps: [
          'Abre «Gráficos» y la categoría «Luz y cristal».',
          'Ponlo en el cursor y cambia sus textos en «Contenido».',
          'En «Estilo» elige el «Diseño» y los colores.',
          'Pon debajo uno de sus fondos (categoría «Fondos», los primeros).',
        ],
        tips: ['Las letras Inter y Poppins se bajan la primera vez: hace falta internet.'],
      },
      {
        title: 'Metal, cristal y cristal líquido',
        about: 'Materiales para textos y formas, con relieve y reflejos.',
        steps: [
          'Elige un texto o una forma y abre «Estilo».',
          'En «Material» elige Metal, Cristal, Cristal líquido o Iridiscente.',
          'En metal, pulsa un color: cromo, plata, oro, oro rosa, cobre o grafito.',
          'Ajusta relieve, reflejos, dirección de la luz, textura y movimiento.',
          'Para animarlo, pulsa el rombo junto a un número o un color, mueve el cursor y cámbialo.',
          'También hay «Desenfocado» (sin borde), «Borde de luz» y «Manchas de color».',
          'Quita el material eligiendo «Ninguno».',
        ],
        tips: [
          'El cristal líquido tuerce lo que tiene debajo. Al exportar sobre un video, ese efecto queda solo como desenfoque.',
          'Un material en movimiento se dibuja cuadro a cuadro al exportar y tarda más.',
        ],
      },
      {
        title: 'Añadir efectos desde las propiedades',
        about: 'Como en After Effects: pones, ordenas y apagas los efectos de una capa sin salir del inspector.',
        steps: [
          'Elige la capa y abre «Efectos puestos» en el panel derecho (también en textos, formas, piezas y capas de efectos).',
          'Pulsa «Añadir efecto», escribe el nombre (por ejemplo «viñeta» o «resplandor») o elige un grupo, y pulsa el que quieras.',
          'Cada efecto trae su ojo (apagarlo sin perder sus ajustes), flechas para subirlo o bajarlo (el orden cambia lo que se ve) y la X para quitarlo.',
        ],
        tips: [
          'El panel «Efectos» sigue ahí para arrastrar efectos sobre la imagen; las dos formas ponen lo mismo.',
          'Los efectos «Pro · …» (desenfoques, distorsiones, glitch, color, luz, partículas…) traen sus propios controles con nombre, como en After Effects: longitud y dirección, segmentos, centro, velocidad… «Mezcla con el original» los funde con la imagen sin efecto, y la flecha de cada uno lo deja como venía.',
          'Los barridos «Pro · Transición» (lineal, de iris, de baldosas, de píxeles y de cuadrícula) llevan una «Finalización»: a 0 todo se ve y a 100 todo se ha ido. Con «Duración del barrido» avanzan solos: en positivo la imagen se va y en negativo aparece, así que valen como transición de salida o de entrada.',
        ],
      },
      {
        title: 'Glow y brillo sin movimiento',
        about: 'Luz fija: no late ni parpadea, y se ajusta.',
        steps: [
          'Abre «Efectos»: arriba, en «Luz fija», están «Glow» y «Brillo».',
          'Arrástralo sobre un elemento para ponérselo solo a él, o a un hueco libre de arriba para afectar a todo lo de debajo.',
          'En un video o una foto, el Glow se ajusta en «Efectos puestos» (intensidad, tamaño y color) y el Brillo en «Color».',
          'En un texto, una forma o una pieza, los dos se ajustan en «Estilo».',
        ],
        tips: ['Si quieres que se mueva, anímalo: mira «Animar una propiedad».'],
      },
      {
        title: 'Quitar el fondo de una persona',
        about: 'Separa a una persona del fondo sin pantalla verde, con el pelo y las manos suaves. Sin internet ni GPU.',
        steps: [
          'Clic derecho sobre el video o la foto → «Quitar fondo…», o abre la tarjeta «Quitar fondo» en sus propiedades y elige «Persona».',
          'Pulsa «Quitar fondo». Se analiza una sola vez, en segundo plano (un video de 40 s tarda unos minutos en un portátil normal); puedes seguir editando y hay un botón para cancelar.',
          'Cuando termine, la persona se ve sola. En «Poner detrás» elige la foto o el video que quieres de fondo: el clip sube a una pista y el fondo ocupa su sitio.',
          '«Fondo quitado» lo apaga y lo enciende al instante, sin repetir el análisis.',
          'Ajusta el borde: «Contraer / expandir», «Suavizar», «Plumado» y «Quitar halo de color» (limpia el color del fondo que se cuela en el pelo).',
        ],
        tips: [
          'Es para personas: no recorta objetos sueltos.',
          'Una persona muy pequeña en el cuadro sale con el borde más basto, y la sombra del suelo a veces se incluye: contrae un poco el borde.',
          'Si cambias el video del clip (por ejemplo, lo estabilizas), hay que analizarlo otra vez.',
          'Se exporta igual que se ve; el análisis tarda más que la exportación.',
        ],
      },
      {
        title: 'Un texto que pasa por detrás de una persona',
        about: 'El texto, la forma o la pieza se ve detrás de la persona recortada, como en los anuncios con letras gigantes.',
        steps: [
          'Primero quita el fondo a la persona (mira «Quitar el fondo de una persona»). Si solo quieres usarlo para esto, apaga «Fondo quitado»: el análisis se conserva.',
          'Pon el texto, la forma o la pieza encima y elígela.',
          'En «Más», dentro de «Información», elige «Detrás de» → «La persona de abajo» (o una capa concreta).',
          'El texto se ve entero donde la persona no está y desaparece detrás de ella donde la tapa.',
        ],
        tips: ['Funciona con varias capas a la vez y con el movimiento, el zoom y los fotogramas clave del video de la persona.', 'Mientras no haya nadie analizado debajo, la lista está apagada y explica por qué.'],
      },
      {
        title: 'Quitar un fondo verde (croma)',
        steps: ['Clic derecho sobre el clip → «Quitar fondo…» → «Croma».', 'El color se detecta solo; ajusta tolerancia, borde y reflejo.', 'En «Poner detrás» elige la foto o el video que quieres de fondo.'],
        tips: ['¿Sin pantalla verde o azul? Usa «Persona», al lado de «Croma».'],
      },
      {
        title: 'Máscara con letras, a mano o varias a la vez',
        about: 'La imagen se ve dentro de un texto, de una figura dibujada o de varias formas juntas.',
        steps: [
          'Elige el video, la foto o la capa y abre «Más» → «Máscara».',
          '«Texto»: escribe la palabra, elige su letra y ajusta ancho y alto.',
          '«Libre»: pulsa «Dibujar sobre el video»; arrastra los puntos, clic para añadir y doble clic para quitar.',
          '«Añadir otra máscara» suma, resta o deja solo lo común con las anteriores.',
        ],
        tips: ['Los fotogramas clave mueven la primera máscara, también en videos y fotos.', 'El difuminado suaviza el borde de cada una.'],
      },
      {
        title: 'Máscaras, esquinas y estabilizar',
        steps: [
          'En la pestaña «Más»: «Máscara» (círculo, rectángulo, franja, estrella, corazón, texto o libre).',
          '«Esquinas»: arrastra cuatro puntos para pegar una imagen en una pantalla o un cartel.',
          '«Estabilizar y obturador» crea una copia del video; se puede volver al original.',
        ],
      },
      {
        title: 'Tapar una cara, una matrícula o una zona',
        about: 'Desenfoca o pixela una parte del video y la sigue mientras se mueve.',
        steps: [
          'Pon el cursor donde empieza a verse lo que quieres tapar y elige el video.',
          'En «Más», abre «Tapar cara o zona» y pulsa «Desenfocar» o «Pixelar».',
          'Arrastra el recuadro sobre lo que hay que tapar; su esquina le cambia el tamaño.',
          'Pulsa «Seguir»: la zona va con lo que tiene dentro hasta el final del clip.',
        ],
        tips: [
          'No reconoce caras: sigue lo que tú marcas. Revisa el recorrido entero antes de publicar.',
          'Deja el recuadro un poco más grande que lo que tapas: los bordes van suavizados.',
        ],
      },
      {
        title: 'Una máscara que sigue lo que tiene dentro',
        steps: [
          'Pon una máscara al video y colócala sobre lo que quieres seguir («Colocar» enseña el recuadro).',
          'Con el cursor donde empieza, pulsa «Seguir». «Dejarla quieta» quita el recorrido.',
        ],
      },
      {
        title: 'Pegar una imagen a una pantalla o un cartel que se mueve',
        about: 'La imagen se queda pegada a la superficie, con su giro y su perspectiva.',
        steps: [
          'Pon la imagen o el video en una pista de encima y el cursor donde empieza.',
          'En «Más» → «Esquinas», coloca las cuatro esquinas justo sobre la pantalla o el cartel.',
          'Pulsa «Seguir la superficie».',
        ],
        tips: [
          'Necesita algo dibujado en la superficie (letras, bordes, textura): una pantalla apagada y lisa no se puede seguir.',
        ],
      },
      {
        title: 'Sombra, resplandor y contorno de un video o una foto',
        about: 'Como el borde de una pegatina: rodean la silueta, no el rectángulo.',
        steps: [
          'Elige el video o la foto y, en «Más», abre «Sombra y contorno».',
          'Enciende la sombra, el resplandor o el contorno y ajusta su color, su tamaño y su fuerza.',
        ],
        tips: ['Con el fondo quitado rodean a la persona; con una máscara, lo que deja ver.', 'Los textos, las formas y las piezas tienen los suyos en «Propiedades».'],
      },
      {
        title: 'Quitar ruido, parpadeo y la curva del lente',
        steps: [
          'Elige el video y, en «Más», abre «Ruido, parpadeo y lente».',
          '«Quitar ruido» limpia el grano de los videos oscuros; «Quitar parpadeo», el de las luces; «Curva del lente» endereza lo abombado de una GoPro o un dron.',
          'Pulsa «Aplicar»: se crea una copia y el original se conserva. Con todo a cero, vuelve el original.',
        ],
      },
      {
        title: 'Video de 360 grados',
        steps: [
          'Elige el video de 360 y, en «Más», abre «Video 360».',
          'Elige «Cámara normal» o «Planeta pequeño», y hacia dónde se mira: giro, arriba y abajo y apertura.',
          'Con «Girar mientras dura», la vista gira de un lado al otro durante el clip.',
        ],
        tips: [
          'Para mirar a varios lados, divide el clip y elige una vista en cada trozo.',
        ],
      },
      {
        title: 'Reencuadrar a vertical',
        steps: ['Elige el video y, en «Más», abre «Reencuadre automático».', 'El encuadre sigue movimiento, piel y detalle.'],
        tips: ['No reconoce caras: revisa el resultado y retoca las claves.'],
      },
    ],
  },
  {
    name: 'Texto y subtítulos',
    topics: [
      {
        title: 'Añadir y dar estilo a un texto',
        steps: [
          'Pulsa Ctrl+T, o abre «Texto» y usa «+ Nuevo» en la cabecera.',
          'El buscador y el botón de filtros de la cabecera valen para todas las pestañas.',
          'Escribe en «Contenido» y arrástralo sobre el visor.',
          'En «Estilo»: letra, color, contorno, resplandor, caja y espaciado.',
          'Guárdalo como estilo propio si lo vas a repetir.',
        ],
      },
      {
        title: 'Animar un texto',
        steps: ['En «Texto → Animaciones» elige entrada, salida o en bucle.', 'Pueden ir por letra, palabra, línea o todo a la vez.', 'Arrastra la animación sobre un texto para ponérsela a ese.'],
      },
      {
        title: 'Mover y deformar un texto en el visor',
        steps: [
          'Haz clic sobre el texto en el visor: se rodea con una caja. Arrástralo para moverlo.',
          'Las esquinas cambian el tamaño, los lados de la izquierda y la derecha lo estiran, los de arriba y abajo lo inclinan y el círculo de arriba lo gira (con Mayús, de 15 en 15 grados).',
          'Doble clic (u otro clic sobre un texto ya elegido) para escribir y borrar allí mismo; Esc o un clic fuera termina, y un texto que se deja vacío se quita. Clic derecho, o la barrita de debajo, para duplicar, distorsionar las esquinas, restablecer o eliminar.',
        ],
        tips: ['Un clic en un sitio vacío suelta lo elegido; otro clic reproduce o pausa.'],
      },
      {
        title: 'Cambiar de letra',
        steps: [
          'Elige el texto y, a la derecha, en «Editor → Texto», pulsa la lista de letras que está junto al color (o la pestaña «Estilo» en el modo Avanzado).',
          'Hay las de la aplicación, las de tu Windows y unas 2.100 libres, con buscador y favoritos.',
          'Pulsa «Importar letra…» o arrastra un archivo .ttf, .otf, .woff o .woff2 al selector: queda en «Mis letras» y viaja dentro del video.',
        ],
        tips: [
          'Las letras del catálogo necesitan internet la primera vez. «Actualizar letras» vuelve a mirar las instaladas sin reiniciar.',
          'Si un video llega con una letra que falta, se avisa y ese texto se ve con otra; el video conserva su nombre hasta que la cambies (en todas las capas a la vez).',
        ],
      },
      {
        title: 'Subtítulos automáticos',
        steps: [
          'Pulsa «Subtítulos» en las herramientas.',
          'La primera vez, descarga el modelo de voz (148 MB). Después funciona sin internet.',
          'Genera y revisa el resultado.',
          'También puedes importar y guardar archivos .srt.',
        ],
        tips: ['Revísalos siempre, sobre todo con ruido o música de fondo.', 'En un equipo modesto tarda cerca de lo que dura el video.'],
      },
      {
        title: 'Subtítulos palabra por palabra',
        steps: ['En «Texto → Subtítulos» elige palabra resaltada, una grande cada vez o que vayan apareciendo.'],
      },
    ],
  },
  {
    name: 'Piezas y animación',
    topics: [
      {
        title: 'Añadir resplandor, desenfoque o brillo a una capa',
        about: 'Textos, formas y piezas admiten todas; videos y fotos, las de desenfoque, luz y color.',
        steps: [
          'Elige la capa y abre «Estilo» (en un video o una foto, «Color»).',
          'Arriba, en «Añadir propiedad…», elige Resplandor, Sombra, Desenfoque, Brillo, Contraste, Saturación o Tono.',
          'Ajusta sus deslizadores; la X la quita.',
          'Para ponerlo a varias capas a la vez, elígelas todas antes de añadirlo.',
        ],
        tips: [
          'Cada una se puede animar: mira «Animar una propiedad».',
          'En videos y fotos no hay Resplandor ni Sombra.',
          'El desenfoque y el resplandor grandes en muchas capas pueden alargar la exportación.',
        ],
      },
      {
        title: 'Animar una propiedad (resplandor, desenfoque, brillo…)',
        about: 'Hacer que cambie con el tiempo, con un clic o a mano.',
        steps: [
          'Elige la capa, abre «Estilo» y añade la propiedad.',
          'Rápido: en «Animación», elige «Sube al empezar», «Baja al empezar», «Baja al terminar», «Sube al terminar» o «Late».',
          'A mano: pon el cursor donde quieras, ajusta el número y pulsa el rombo de al lado; muévete a otro momento y cambia el número.',
          'Los botones con segundos saltan a cada clave; «Entre claves» elige cómo pasa de una a otra.',
          'Para dejarla quieta, elige «Quieta» en «Animación».',
        ],
        tips: [
          'En el timeline, las claves de propiedades son los rombos celestes de abajo; las de posición, los amarillos de arriba.',
          'Para enfocar al entrar: añade Desenfoque, súbelo y elige «Baja al empezar».',
          'Se anima una capa cada vez. La intensidad del resplandor no se anima.',
          'Mientras una propiedad cambia, esa capa se dibuja cuadro a cuadro al exportar y tarda más.',
        ],
      },
      {
        title: 'Hacer que un color cambie',
        about: 'El de un texto o una forma, el de acento de una pieza, el de la luz o el de la sombra.',
        steps: [
          'Elige la capa y abre «Estilo».',
          'Pon el cursor donde empieza el cambio.',
          'En «Añadir propiedad…», elige «Animar: color del texto» (o el que quieras).',
          'Mueve el cursor a otro momento y elige otro color: pasa de uno a otro.',
          'Para la luz o la sombra, añade la propiedad y pulsa el rombo junto a su color.',
        ],
        tips: ['Un texto con degradado pasa a un color liso mientras se anima.', 'En videos y fotos, anima Tono, Saturación o Brillo.'],
      },
      {
        title: 'Animar cualquier propiedad con su propia curva',
        about: 'Ancho, esquinas, tamaño de letra, estirado, anclaje, inclinación… cada una por separado.',
        steps: [
          'Elige la capa y abre «Animar» → «Propiedades».',
          'Escoge la propiedad y pulsa «Animar».',
          'Mueve el cursor y cambia el valor: queda otra clave.',
          'Entre dos claves, arrastra los tiradores de su curva.',
        ],
        tips: ['Los rombos celestes del timeline son estas claves.', 'Lo que no animes aquí sigue obedeciendo a los fotogramas clave.'],
      },
      {
        title: 'Mover en curva y con desenfoque de movimiento',
        steps: [
          'Pon dos claves o más con la posición (pestaña «Animar»).',
          'Con el cursor entre dos, elige la forma del recorrido o «Suavizar todo».',
          'En el visor, arrastra los dos tiradores para ajustar la curva.',
          'Marca «Girar hacia donde va» o «Desenfoque de movimiento» si lo quieres.',
        ],
        tips: [
          'El desenfoque solo se nota en lo que se mueve rápido.',
          'Los recorridos hechos, las plantillas y lo que mueve la IA ya lo traen puesto; se quita en la misma casilla.',
          'Exportar con desenfoque tarda más.',
        ],
      },
      {
        title: 'Poner un material',
        about: 'Metal, cristal, liquid glass, luz y manchas, en textos y formas.',
        steps: [
          'Abre «Materiales» en la barra de arriba.',
          'Arrastra un material sobre un texto o una forma (visor o timeline), o elígelos y haz clic. Sin nada elegido, el clic crea uno nuevo.',
          'Ajusta colores, relieve y reflejos en la pestaña «Estilo».',
        ],
        tips: ['El cristal y el liquid glass necesitan algo detrás.', '«Quitar el material» lo deja como era.'],
      },
      {
        title: 'Montar una pantalla de aplicación',
        about: 'Componentes de interfaz con un tema común y gestos ya hechos.',
        steps: [
          'En «Materiales» o «Gráficos», pulsa «Tema e interfaz».',
          'Elige un tema (claro, oscuro, vidrio, arena, noche o menta) y añade los componentes que necesites.',
          'Cambia sus textos y colócalos; cada parte es una capa con nombre «Componente: parte».',
          'Con clic derecho en una capa: «Gesto de interfaz…» para el clic, el toque, escribir, desplazar, acercar, abrir, cerrar, un mensaje, el interruptor o un aviso.',
        ],
        tips: [
          'Al cambiar el tema cambian todos los componentes a la vez; lo que pintaste a mano no se toca.',
          'Un gesto dura entre 0,2 y 0,5 s y deja fotogramas clave normales: se puede retocar todo.',
          'En «Plantillas» están «Chat en el móvil» y «Panel web» como ejemplo.',
        ],
      },
      {
        title: 'Animar desde el módulo Animaciones',
        steps: [
          'Elige la capa y abre «Animaciones».',
          'Elige «Al entrar» o «Al salir» y pulsa una ficha.',
          'Recorridos y animaciones de capa valen para cualquier capa; las de texto y letra a letra, para textos (y, enteras, para formas y piezas); las de formas, para formas.',
          'También puedes arrastrar una ficha de texto o de letra a letra sobre un texto del timeline.',
        ],
        tips: ['Sin nada elegido, las de texto y formas crean una capa nueva.', 'Un recorrido sustituye las claves que hubiera.'],
      },
      {
        title: 'Hacer que las letras se muevan una a una',
        about: 'Como los animadores de texto de After Effects: un cambio que se reparte por las letras, las palabras, las líneas o el bloque entero.',
        steps: [
          'Elige un texto y abre «Animar». Arriba están «Entrada», «Salida» y «Mientras dura»: se eligen ahí mismo.',
          'Más abajo, «Animadores de letras»: pulsa «Letra a letra», «Palabra a palabra», «Girar»… o «Animador vacío».',
          'En cada animador cambia «Cuándo actúa» (mientras pasa el selector, al entrar, al salir o sin parar), «Por» (letra, palabra, línea o todo) y qué cambia (mover, tamaño, girar, estirar, espaciado, color del relleno y del contorno…).',
          'Cada número tiene un rombo: púlsalo para animarlo con fotogramas clave.',
        ],
        tips: [
          'Se pueden sumar varios, subirlos, bajarlos y duplicarlos.',
          'Con «Editar sus números» la entrada, la salida o el bucle de la lista se convierten en un animador con todos sus valores. Las que usan una fórmula propia (azar, parpadeos, volteos) solo cambian de unidad, orden y duración.',
          'Las formas y las piezas también entran, salen y se repiten, enteras: no tienen letras que repartir.',
          '«Moverse a su aire» hace temblar cada letra por su cuenta.',
        ],
      },
      {
        title: 'Dibujar y transformar figuras con la pluma',
        steps: [
          'Elige una forma. Un rectángulo o un círculo: pulsa «Convertir a puntos».',
          'Pulsa «Editar puntos» y arrástralos en el visor.',
          'Añade, quita o curva puntos desde el panel.',
          'Para que se transforme: «Animar la figura», muévete en el tiempo y cambia los puntos.',
        ],
        tips: ['Con la figura animada no se pueden añadir ni quitar puntos.', 'En «Animar» → «Propiedades» → «Deformar» hay temblor, dientes, retorcer y abultar.'],
      },
      {
        title: 'Poner cristal de verdad',
        about: 'Lo que hay detrás se ve desenfocado.',
        steps: [
          'Elige una forma o un texto con caja.',
          'En «Estilo», sube «Cristal: desenfocar lo de detrás».',
          'Dale un color translúcido para que se note el vidrio.',
        ],
        tips: ['Las piezas y los materiales de cristal ya desenfocan solos.', 'Sin nada detrás no hay qué desenfocar.'],
      },
      {
        title: 'Recortar un trazo y repetir una forma',
        about: 'Líneas que se dibujan solas y hileras o abanicos de copias.',
        steps: [
          'Elige una forma y abre «Animar» → «Propiedades».',
          'En «Trazo», anima «Recortar: final» de 0 a 100 para que se dibuje.',
          'En «Repetidor», sube «Copias» y ajusta separación, giro y tamaño de cada una.',
        ],
        tips: ['«Recortar: desplazar» animado hace que el trazo dé vueltas.', 'Para ver solo el trazo, pon la forma sin relleno.'],
      },
      {
        title: 'Que una IA haga lo que hacen los botones',
        about: 'Con el servidor «primecut» conectado, tu asistente puede editar, subtitular, narrar, estabilizar y exportar.',
        steps: [
          'Conecta el asistente como explica agent/README.md.',
          'Pídele lo que quieras: «quita los silencios y ponle subtítulos al último video».',
          'Vuelve al inicio antes, si el video lo tienes abierto: al guardarse solo, pisaría sus cambios.',
          'Abre el video para revisar. La versión anterior queda al lado, terminada en «.antes».',
        ],
        tips: ['Exportar solo debería hacerlo cuando se lo pidas.', 'La IA no oye: sí puede leer lo que se dice, escuchando con el modelo de voz.'],
      },
      {
        title: 'Hacer que una capa siga a otra',
        about: 'Como el padre de After Effects: se mueve, crece y gira con ella.',
        steps: [
          'Elige la capa que va a seguir y abre «Más» → «Información».',
          'En «Seguir a» elige la otra capa.',
          'Anima la otra: las que la siguen van con ella.',
          '«Seguir a → Nada» la suelta.',
        ],
        tips: ['Una capa casi invisible sirve de guía para mover muchas a la vez.', 'Duplicar una capa enlazada puede mantener el enlace: revísalo.'],
      },
      {
        title: 'Recortar una capa con la forma de otra',
        about: 'Un degradado dentro de unas letras, una foto dentro de una figura.',
        steps: [
          'Elige la capa que quieres recortar (texto, forma o pieza) y abre «Más».',
          'En «Recortar con» elige la forma o el texto que hace de ventana.',
          '«Cómo»: «Dentro de ella», «Fuera de ella», «Unir» (las dos figuras se funden en una, del color de esta) o «Excluir» (solo lo que no se solapa).',
          '«Por luminosidad» recorta por lo claro de la otra capa: lo blanco deja ver, lo negro tapa y lo gris deja ver a medias.',
        ],
        tips: ['La capa que recorta deja de verse sola.', 'Con «Unir» y «Excluir» haces formas combinadas, como en After Effects.', 'Con videos y fotos usa «Máscara».'],
      },
      {
        title: 'Expresiones: una fórmula en vez de claves',
        about: 'Como en After Effects: la propiedad se calcula en cada cuadro. Temblar, repetir la animación o girar sin parar.',
        steps: [
          'Elige la capa y, en «Propiedades», la que quieres mover.',
          'Pulsa «Añadir expresión» y escribe la fórmula; se aplica al salir del campo o con Intro.',
          'Ejemplos: wiggle(2, 0.05) tiembla; loopOut() repite las claves; value + time * 90 gira sin parar.',
          'Bórrala y pulsa Intro para quitarla.',
        ],
        tips: ['value es lo que dan las claves en ese instante y time, el segundo.', 'Pasa el ratón por el campo para ver todas las funciones.', 'Si la fórmula está mal escrita, te dice por qué y no cambia nada.'],
      },
      {
        title: 'Cambiar la curva de una animación',
        steps: [
          'En «Animar», con dos o más claves, pon el cursor entre dos.',
          'Arrastra los dos tiradores de la curva o pulsa una de las listas.',
          '«Como las demás» quita la curva propia de ese tramo.',
        ],
        tips: ['Una línea empinada es rápido; plana, despacio.'],
      },
      {
        title: 'Ver cómo está hecho un video en capas',
        about: 'Las plantillas «(en capas)» no usan piezas: cada cosa es una forma o un texto en su capa.',
        steps: [
          'Ábrelo desde «Plantillas». El nombre de cada capa se ve en el timeline.',
          'Elige una capa: en «Estilo» están sus medidas y colores, y en «Animar», sus fotogramas clave.',
          'Cámbiala, quítala o duplícala sin tocar las demás.',
          'Para renombrar una capa: «Más» → «Información» → «Nombre de la capa».',
        ],
        tips: ['La ficha de cada uno, capa por capa, está en docs/recetas.'],
      },
      {
        title: 'Añadir una pieza animada',
        about: 'Fondos, cristal, notificaciones, mensajes, llamadas, carruseles, datos, mapas y más.',
        steps: ['Abre «Gráficos» y elige una categoría, o usa el buscador.', 'Un clic la pone en el cursor; también se arrastra al timeline.', 'Cambia los textos en «Contenido» y los colores y el tamaño en «Estilo».'],
        tips: ['Un fondo va debajo de todo; sin grabaciones, queda sobre el fondo negro que ya viene.', 'Las piezas entran y salen animadas; se cambia en la pestaña «Animar» o en Configuración → Edición.'],
      },
      {
        title: 'Poner mi logo',
        steps: [
          'En una intro o pieza con marca: elígela y pulsa «Reemplazar logo…» en «Logo» (en «Contenido»). Toma también los colores del logo: su color de acento y un fondo y un texto que lo dejen leer.',
          'Más rápido: arrastra una imagen de la biblioteca encima de la pieza, en el visor o en el timeline.',
          'En todo el video: Configuración (la rueda dentada) → Video → «Importar logo», o «En todo el video» en «Logo».',
          'Si hace falta, píntalo de un color.',
        ],
        tips: ['Sirven SVG, PNG, WebP, AVIF y JPG.', 'Si no quieres que cambien los colores, apaga «Tomar los colores del logo»; «Sus colores» los vuelve a tomar cuando quieras.'],
      },
      {
        title: 'Usar mis fotos en una pieza',
        steps: [
          'Elige la pieza: en «Contenido» se ven numeradas las fotos que enseña, también las de ejemplo.',
          'Pulsa una y elige un archivo, una de tu biblioteca o una de ejemplo.',
          'Para ordenarlas o encuadrarlas, «Elegir fotos…».',
          '«Fotos de ejemplo» deja la pieza como venía.',
        ],
        tips: ['Se cambia una pieza cada vez.'],
      },
      {
        title: 'Rellenar una forma con una foto',
        steps: [
          'Elige la forma, abre «Estilo» y pulsa «Rellenar con una foto».',
          'En «Contenido», elige un archivo, una de tu biblioteca o una de ejemplo.',
          '«Acercar» y los dos deslizadores de posición eligen qué parte se ve.',
        ],
        tips: ['Si varias capas llevan la misma foto, se cambian todas juntas; desmarca la casilla para cambiar solo una.'],
      },
      {
        title: 'Cambiar el icono de una pieza',
        steps: ['Elige la pieza y abre «Contenido».', 'Pulsa otro dibujo en «Icono», o en «Aplicación» si es un aviso.'],
        tips: ['Aparece en las piezas que llevan icono.'],
      },
      {
        title: 'Convertir una pieza en capas editables',
        about: 'Para cambiar a mano un texto o una figura de una pieza del catálogo.',
        steps: [
          'Elige la pieza y pon el cursor en un momento en que se vea entera.',
          'En sus partes, pulsa «Capas editables».',
        ],
        tips: [
          'Las capas salen quietas, como se ven en el cursor. Lo que no es texto ni figura sencilla se queda como pieza, y el resultado te lo dice.',
        ],
      },
      {
        title: 'Doblar una imagen con puntos (marioneta)',
        steps: [
          'Elige un video o una foto y abre «Marioneta».',
          'Pulsa «Poner puntos» y clava en el video los que quieras.',
          'Mueve el cursor del tiempo y arrastra un punto: la imagen se dobla con él y queda animada. Los que no muevas la sujetan.',
        ],
        tips: [
          'Al exportar hay que recodificar y no conserva la transparencia.',
        ],
      },
      {
        title: 'Separar las partes de una pieza',
        steps: ['Elige la pieza → pestaña «Más» → «Ver las partes».', 'Oculta, cambia de color o reescribe cada parte.', '«Sacar a su capa» o «Separar todas en capas» para moverlas por separado.'],
        tips: ['La forma de una parte y el recorrido de su animación no se pueden cambiar.'],
      },
      {
        title: 'Modelos 3D',
        about: 'Un objeto con volumen de verdad, que gira, se ilumina y refleja.',
        steps: [
          'En Medios pulsa «3D», o arrastra un .glb, .gltf, .obj o .stl a la ventana. Entra donde está el cursor.',
          'En el panel de la derecha cambia el giro, la inclinación, la luz, los reflejos y el acabado (mate, brillante, metal o cromo).',
          'Para que gire solo, sube «Grados por segundo». Para marcar sus vueltas, escribe en «Giro en el tiempo» cada segundo con sus grados: 0:0 2:180.',
        ],
        tips: ['El modelo se guarda dentro del video. Puede pesar hasta 80 MB y tener 400.000 triángulos.', 'Si viene comprimido (Draco), expórtalo sin comprimir. Las animaciones que traiga el modelo no se reproducen.'],
      },
      {
        title: 'Mapas',
        steps: ['«Gráficos → Mapas».', 'A la derecha: lugares, colores y estilo del dibujo.', 'Un lugar es un país, una ciudad de la lista o Nombre|18.47, -69.9.'],
        tips: ['Los contornos necesitan internet la primera vez.', 'Los planos de calles son inventados, no tu barrio real.'],
      },
      {
        title: 'Notificaciones y mensajes',
        steps: ['«Gráficos → Notificaciones» o «Mensajes».', 'La app se elige en «Contenido» y el aspecto en «Estilo».', 'Si lleva varios avisos, cada línea es app|quién|mensaje.'],
      },
      {
        title: 'Armar un video sin saber de animación',
        about: '«A mi manera» monta fondos, escenas, cortinas, sonidos y música.',
        steps: ['«Plantillas → A mi manera».', 'Elige un punto de partida y cambia los textos de cada escena.', 'Elige formato, colores y ritmo y pulsa «Crear video».'],
      },
      {
        title: 'Construir desde cero con formas',
        steps: [
          'En «Formas», elige figuras, líneas libres o figuras libres.',
          'Rellénalas con color, degradado, esfera, mármol o cristal.',
          'Anímalas con fotogramas clave.',
          '«Guardar como elemento» las deja en «Gráficos → Mis elementos».',
        ],
        tips: ['A mano no se pueden hacer transformaciones de una forma en otra, partículas ni cosas en 3D.'],
      },
      {
        title: 'Animar sin fotogramas clave',
        steps: ['Elige un video, foto, logo o texto y abre «Animar».', 'Escoge «Entrada», «Salida» o «Mientras dura».', 'Ajusta intensidad, duración y comportamiento.'],
        tips: ['Para que vaya con la música: pulsa Ctrl+M en cada golpe y luego «Golpes en las marcas».'],
      },
      {
        title: 'Efectos VFX para una persona recortada',
        about: 'Como los paquetes de presets de Premiere y After Effects: la persona (u objeto) recortada salta encima del plano con un golpe visual.',
        steps: [
          'Pon el video o la foto en una pista de arriba y quítale el fondo (clic derecho, «Quitar fondo…»).',
          'Abre «Animar» → «Entrada» (o «Salida») y elige el grupo «VFX de recorte».',
          'Prueba Warp desde abajo, Warp brillante, Warp lateral, Tirones, Tornado, Persianas, Partículas, Crece líquido, Burbuja psicodélica, Pegatina con destello, Viaje en el tiempo, Glitch de datos, Fantasma, Clones o Brillo que se apaga.',
          'Ajusta la intensidad y la duración: entre 0,3 y 0,5 s se siente como en los reels.',
        ],
        tips: [
          'Para que golpee de verdad, corta al plano siguiente justo cuando la persona llega: el mismo gesto en dos planos.',
          'Enciende el desenfoque de movimiento en «Animar» para que la estela se vea más real.',
          'La salida es la misma animación al revés: «Warp lateral» de salida se va estirada hacia el otro lado.',
        ],
      },
      {
        title: 'Fotogramas clave y seguimiento',
        steps: [
          'En «Animar», marca posición, escala, giro u opacidad; muévete en el tiempo y cambia lo que quieras.',
          'Los rombos del timeline son las claves.',
          '«Seguimiento» pega un texto o imagen a algo que se mueve en el video.',
        ],
      },
      {
        title: 'Pantalla dividida y cortes al ritmo',
        steps: ['Elige dos o más videos o fotos.', 'En el panel de la derecha: columnas, filas o cuadrícula, o que todos duren lo mismo.'],
      },
    ],
  },
  {
    name: 'Sonido',
    topics: [
      {
        title: 'Música y efectos',
        steps: ['Abre «Audio»: los sonidos salen por categorías y con buscador.', 'Escucha con ▶ y añade con +, doble clic o arrastrando.', 'En la cabecera, «Acciones» reúne añadir, editar, marcar el ritmo y tu biblioteca.', '«Añadir a mi biblioteca…» guarda tus audios para otras veces.'],
        tips: ['Tu biblioteca es Documentos\\Prime Cut Pro\\Sonidos, una carpeta por categoría.', 'Revisa los derechos de un sonido antes de usarlo en algo comercial.'],
      },
      {
        title: 'Fundidos y volumen',
        steps: ['Elige el clip y, en la pestaña «Audio», ajusta volumen y fundidos.', 'Alt+clic sobre la onda pone un punto de volumen; doble clic lo quita.', '«Igualar volumen» hace que varios suenen parecido.'],
      },
      {
        title: 'Mezclador: volumen, balance, graves y agudos por pista',
        steps: ['Pulsa el botón del mezclador en la barra del timeline: sale una fila por pista, con su medidor de nivel.', 'Cada fila tiene silenciar, «S» (solo: solo suenan las pistas con «S»), el volumen de toda la pista (0 a 200 %), el balance y los graves y agudos (±12 dB).', 'Abajo, «Maestro» es el volumen de todo el video, y el botón de la esquina restablece el mezclador.', 'Doble clic en un deslizador lo devuelve a su sitio. Para un solo clip, el balance está en «Sonido» del panel de la derecha.'],
        tips: ['Lo que ajustas en el mezclador se suma a lo del clip; lo que oyes es lo que se exporta.', 'Para subir todo a un nivel fijo, usa «Sonoridad» al exportar.'],
      },
      {
        title: 'Pasar el sonido de un lado al otro',
        steps: [
          'Elige el clip, pon el cursor donde empieza y, en «Sonido», pulsa «Punto de balance».',
          'Ve a otro momento y mueve «Balance»: se pone otro punto y el sonido pasa poco a poco del uno al otro.',
        ],
        tips: ['«Quitar los de balance» lo deja fijo otra vez.'],
      },
      {
        title: 'Pegar atributos y fundido cruzado',
        steps: ['Copia un clip (Ctrl+C), elige los que quieras cambiar y, con clic derecho, «Pegar aspecto» (color, efectos, mezcla, movimiento) o «Pegar volumen y sonido».', 'Para fundir dos sonidos que se pisan en pistas conectadas, elígelos y pulsa «Fundido cruzado del sonido» con clic derecho.'],
        tips: ['Lo que el clip copiado no tiene se quita de los demás: así quedan iguales.'],
      },
      {
        title: 'Cambios de plano y quitar la voz',
        steps: ['En el menú de Audio, «Cambios de plano del video» pone una marca «Escena N» en cada corte del video elegido (o del que está bajo el cursor).', 'En «Voz y EQ», «Quitar la voz» y «Realzar la voz» trabajan sobre el centro del estéreo.'],
        tips: ['Quitar la voz es aproximado: quita también lo que esté al centro y no hace nada en un sonido mono. No separa voz y música con inteligencia artificial.'],
      },
      {
        title: 'Sincronizar el audio con el video',
        steps: ['Pon la grabadora en una pista de audio, elige el video y, con Ctrl, el audio (o varios: una cámara y varias grabadoras, o varias cámaras a la vez).', 'Pulsa «Sincronizar por el sonido» (en el panel de la derecha o con clic derecho): el de la principal se queda quieto y los de las pistas de encima se mueven hasta que suenen a la vez; el que no se parezca no se mueve.', 'El audio sustituye al de la cámara, que queda en silencio.'],
        tips: ['Funciona comparando el sonido de los dos: los dos deben haber oído lo mismo (una palmada, una voz). Si la coincidencia es dudosa, te avisa.'],
      },
      {
        title: 'Que la música baje cuando alguien habla',
        steps: ['Una música de más de 15 segundos lo trae activado.', 'Ajusta cuánto baja en el panel de la derecha.'],
        tips: ['Detecta la voz por volumen: un ruido fuerte en otra pista también la baja.'],
      },
      {
        title: 'Voz en off y narrador',
        steps: ['«Voz en off» (o el micrófono de las herramientas) graba desde el cursor.', '«Narrar un texto…» lo lee una voz instalada en Windows, sin internet.'],
      },
      {
        title: 'Cambiar la voz y limpiar el sonido',
        steps: ['«Voz, ecualizador y compresor»: grave, aguda, robot, radio, eco y más. Pulsa «Aplicar».', '«Quitar siseos» baja las eses de una voz, la «Compuerta de ruido» calla el soplido entre frases, «Cortar retumbo» quita el viento y los golpes de mesa, y «Más volumen sin saturar» sube hasta 12 dB con un limitador.', '«Reducir ruido» crea una copia limpia.'],
        tips: ['Se crea una copia: el original no se toca.'],
      },
      {
        title: 'Usar plugins VST',
        steps: [
          'Elige un clip con sonido y abre «Sonido» → «VST» en el panel derecho.',
          '«Añadir plugin…» enseña los efectos VST3 instalados. Puedes encadenar hasta ocho; la flecha cambia el orden.',
          'El botón de ajustes abre sus deslizadores; «Abrir su ventana» enseña la del propio plugin y guarda al cerrarla.',
          'Pulsa «Aplicar». «Quitar los plugins» vuelve al sonido sin ellos.',
        ],
        tips: [
          'Solo en Windows, con efectos VST3 de 64 bits. Los instrumentos y los VST2 antiguos no.',
          'Si tus plugins están en otra carpeta, añádela con «Carpeta».',
          'Se crea una copia: el original no se toca. Cada plugin corre aparte: si falla, el editor sigue.',
        ],
      },
      {
        title: 'Marcar los golpes de la música',
        steps: ['Elige el audio y pulsa «Marcar picos o ritmo» (el botón de la onda).', 'Lo que muevas se pega a esas marcas.'],
      },
      {
        title: 'Sonido de las piezas',
        steps: ['Al añadir una pieza entra también su efecto, atado a ella.', 'En la pestaña «Animar» → «Sonido» se escucha, se cambia o se quita.'],
        tips: ['Se apaga para las siguientes en Configuración → Edición → «Piezas con sonido».'],
      },
    ],
  },
  {
    name: 'Exportar',
    topics: [
      {
        title: 'Elegir cómo exportar',
        steps: [
          '«Sin recodificar» es el más rápido: copia el video y rehace solo los bordes de cada corte (un H.264 con el mismo tamaño).',
          '«Instantáneo» no recodifica nada; el corte se amplía hasta el fotograma clave cercano.',
          '«Recodificar» vale para todo: textos, piezas, efectos, otro formato o mezcla de videos.',
        ],
      },
      {
        title: 'Formatos y preajustes',
        steps: ['Video: MP4, MOV, MKV, WebM, AVI, MXF o GIF.', 'Audio: MP3, M4A, WAV, FLAC u Opus.', 'Preajustes para YouTube, Reels/TikTok, cuadrado y solo audio.'],
        tips: ['Nunca se sobrescribe un archivo: si el nombre existe, se numera.', 'En Configuración → Exportación eliges el preajuste y la carpeta de siempre.'],
      },
      {
        title: 'Exportar un tramo o varios videos',
        steps: ['Marca entrada (I) y salida (O) y activa «Solo el tramo marcado».', '«Añadir a la cola» permite exportar varios seguidos; la cola se conserva al cerrar.'],
      },
      {
        title: 'Sonido 5.1',
        steps: [
          'En «Exportar», elige «5.1» en «Canales».',
          'En el mezclador, di por dónde suena cada pista: delante, centro (voces), detrás, alrededor o subgrave.',
        ],
        tips: [
          'En la vista previa se oye en estéreo.',
        ],
      },
      {
        title: 'Conservar el HDR al exportar',
        steps: [
          'Con videos HDR en el montaje, marca «Conservar HDR» en «Exportar». Sale en HEVC de 10 bits.',
        ],
        tips: [
          'Los textos, las piezas y las capas van encima sin perder el HDR.',
          'Los tramos con filtros, efectos, movimiento, fusiones o cristal sobre el video salen en color normal. El visor siempre enseña color normal.',
        ],
      },
      {
        title: 'La exportación tarda mucho',
        steps: ['Los efectos en movimiento, las capas, el croma y las máscaras se calculan cuadro a cuadro.', 'Pon «Mientras está» en «quieta» en las piezas que no necesiten moverse.', 'Cierra programas pesados.'],
      },
      {
        title: 'Lottie: importar y exportar',
        about: 'El JSON de animación que usan las webs y las apps; no es un video.',
        steps: [
          'Para importar: en Medios, «Lottie», o arrastra un .json o .lottie a la ventana. Entra en el cursor y se deshace de una vez.',
          'Para exportar: «Exportar» → «Guardar como Lottie…», o clic derecho sobre las capas elegidas → «Guardar como Lottie…».',
          'Antes de guardar sale la lista de lo que Lottie no puede llevar. Si aceptas, se guarda el resto.',
        ],
        tips: ['Viajan formas, textos, imágenes incrustadas, transformaciones con sus curvas, precomposiciones y máscaras sencillas.', 'No viajan video, audio, efectos, filtros, croma, cristal, piezas por código ni transiciones.'],
      },
      {
        title: 'Capa HTML animada',
        about: 'HTML, CSS y JavaScript dentro del video, cuadro a cuadro: @keyframes, transiciones, GSAP, anime.js, lienzos…',
        steps: [
          'En Elementos, pon «HTML animado».',
          'En su pestaña de contenido, escribe el HTML y su <style>, y pulsa «Aplicar HTML».',
          'Se escribe para 1080 de alto: en 16:9 el lienzo mide 1920 × 1080 y en 9:16, 608 × 1080.',
        ],
        tips: [
          'Cada cuadro congela las animaciones en su segundo: se ve y se exporta igual en cualquier equipo.',
          'Las letras del catálogo se ponen solas por su nombre en font-family.',
          'Los <script> corren con el reloj del video: el tiempo, los temporizadores, requestAnimationFrame y Math.random van con el segundo de la capa, así que el mismo segundo sale siempre igual.',
          'Bibliotecas como GSAP o anime.js, con <script src> desde cdn.jsdelivr.net, unpkg.com o cdnjs.cloudflare.com: se bajan una vez y van dentro.',
          'El guion corre aislado: no ve la aplicación, ni tus archivos, ni internet. Los marcos (<iframe>) se quitan.',
        ],
      },
      {
        title: 'Módulo «Código»',
        about: 'Escribe el video en código dentro de la aplicación y míralo en el visor.',
        steps: [
          'Pulsa «Código» en la barra de módulos: trae un ejemplo listo.',
          'Cambia lo que quieras y pulsa «Ver» (Ctrl+Intro). La primera vez crea un video nuevo; después rehace ese mismo.',
          '«Abrir» y «Guardar» (Ctrl+S) trabajan con archivos .mjs. Con uno abierto, «Ver» lo guarda antes, y sus fotos y videos se buscan en su carpeta.',
        ],
        tips: ['Nunca toca otro video abierto, y Ctrl+Z vuelve a lo de antes.', 'Si el código tiene un error, lo dice debajo sin cambiar nada.', 'La primera vez se descarga Node solo: tarda un momento.'],
      },
      {
        title: 'Video escrito en código',
        about: 'Un archivo .mjs describe el video y se convierte en capas que puedes editar.',
        steps: [
          'Escribe un .mjs que exporte { formato, segundos, capas: [...] } con las capas de primecut_capas, también capas HTML.',
          'En la aplicación, con el módulo «Código»; o en una consola: node agent/cli.ts codigo intro.mjs. Sale intro.primecut a su lado.',
          'Con --vigilar se rehace cada vez que guardas y se ve en la ventana abierta (con Agentes encendido).',
          'Con --tabla datos.csv sale un video por fila.',
        ],
        tips: ['Si cambias el video en la aplicación, el código no lo pisa: pide «sobrescribir» o pasa el cambio al .mjs.', 'La guía completa: primecut_guia, tema «codigo».'],
      },
    ],
  },
  {
    name: 'Agentes y consola',
    topics: [
      {
        title: 'Pedir un video a un agente',
        about: 'Claude Code, Gemini CLI, Codex, OpenCode, Cursor o VS Code.',
        steps: [
          'Abre con tu agente la carpeta del código de Prime Cut Pro: ya trae el servidor MCP y la skill.',
          'Pide el video: formato, duración, textos y logo.',
          'El agente crea un archivo .primecut.',
          'Ábrelo en la aplicación para verlo, retocarlo y exportarlo.',
        ],
        tips: ['El agente no ve ni exporta el video.', 'La guía completa está en agent/README.md.'],
      },
      {
        title: 'Usar la consola',
        steps: ['Necesitas Node.js 24.', 'En la carpeta del código: node agent/cli.ts ayuda', 'Crea videos, usa plantillas, añade piezas, textos y archivos y ábrelos.'],
      },
    ],
  },
  {
    name: 'Si algo falla',
    topics: [
      {
        title: 'Un archivo sale en rojo o «sin encontrar»',
        steps: ['Se movió, cambió de nombre o se borró.', 'En «Medios», pulsa «Localizar…» y elígelo.'],
        tips: ['Sus clips se conservan mientras tanto.'],
      },
      {
        title: 'La vista previa va a saltos',
        steps: ['Cierra programas pesados (navegadores, otros editores).', 'Varias capas de video y efectos en movimiento exigen más.'],
        tips: ['La exportación sale completa aunque la vista previa salte.', 'Con videos grandes, edita con copias ligeras: Configuración → Edición → «Copias ligeras (proxies)» → «Siempre».'],
      },
      {
        title: 'No se oye',
        steps: ['Comprueba el altavoz de cada pista en el timeline.', 'Mira que el clip no esté silenciado (M) y su volumen.'],
      },
      {
        title: 'No puedo importar o exportar',
        steps: ['Hace falta FFmpeg instalado en el equipo.', 'Comprueba que hay sitio en el disco de destino.', 'Si «Sin recodificar» no se deja elegir, la ventana dice por qué: usa «Recodificar».'],
        tips: ['Si la ventana se cae al exportar, vuelve sola con tu video: cierra otros programas o exporta a menos tamaño.'],
      },
      {
        title: 'Una plantilla suena distinto o no suena',
        steps: ['Su audio está en tu carpeta de sonidos, en «Audio original».', 'Configuración → General → «Abrir carpeta de sonidos».'],
        tips: ['Si falta, suena con efectos de repuesto.'],
      },
      {
        title: 'Liberar espacio',
        steps: ['La caché está en %LOCALAPPDATA%\\Prime Cut Pro\\Cache.', 'Se puede borrar con la aplicación cerrada sin perder nada.'],
      },
      {
        title: 'Mandar un informe del problema',
        steps: [
          'Configuración → General → «Guardar informe»: se guarda un archivo y se abre su carpeta.',
          'Queda copiado: pégalo en tu mensaje, o adjunta el archivo, desde primecutpro.app/soporte.',
        ],
        tips: ['Lleva tu equipo, las versiones, FFmpeg, la tarjeta gráfica y los últimos errores; nunca tus videos ni los nombres de tus archivos.'],
      },
    ],
  },
]
