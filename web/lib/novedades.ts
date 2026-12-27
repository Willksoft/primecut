/**
 * Historial de versiones de Prime Cut Pro, de la más nueva a la más vieja. Sale de las etiquetas y los commits del
 * repositorio; al publicar un instalador nuevo, se pone su fecha y pasa a ser la primera publicada.
 */
export interface Version {
  numero: string
  /** Fecha de publicación (AAAA-MM-DD); sin fecha, la versión aún está en preparación. */
  fecha?: string
  cambios: string[]
}

/** La última versión que se puede descargar. */
export const publicada = () => versiones.find((v) => v.fecha)?.numero ?? '0'

export const versiones: Version[] = [
  {
    numero: '1.10.1',
    cambios: [
      'Las mascotas con gafas, antifaz o parche miran a los lados sin que los ojos se salgan.',
      'Si se corta la conexión, la descarga de los subtítulos automáticos sigue sola donde iba.',
      'Si se corta la conexión, la descarga de los subtítulos automáticos sigue sola donde iba.',
    ],
  },
  {
    numero: '1.10.0',
    fecha: '2026-12-26',
    cambios: [
      'Clips cortos: de un video largo salen sus mejores momentos, en vertical y con captions, listos para Reels, TikTok y Shorts.',
      'Video al ritmo: elige una canción y tus videos y fotos cambian de plano en cada golpe.',
      'Prime Cut Pro ya está en la Microsoft Store, gratis.',
      'Se actualiza sola: baja la versión nueva mientras trabajas y la instala al cerrarla. Se elige en Configuración → General, «Actualizar sola».',
      'Capa «HTML animado» (Elementos): escribe HTML, CSS y JavaScript y sale dentro del video, cuadro a cuadro, con @keyframes, GSAP, anime.js o lienzos y las letras del catálogo.',
      'Módulo «Código»: escribe el video en código, pulsa «Ver» (Ctrl+Intro) y se monta en el visor al momento. Abre y guarda archivos .mjs.',
      'Video con código: un archivo .mjs con formato, duración y capas se convierte en un proyecto que se retoca como cualquier otro. Con una tabla sale un video por fila, y con «--vigilar» se rehace cada vez que guardas.',
      'Las animaciones salen desde donde pusiste la capa: encoge un video, llévalo a una esquina y anímalo ahí.',
      '«Quitar fondo», a la vista: con clic derecho sobre el clip o en sus propiedades, para personas o con croma. En «Poner detrás» eliges la foto o el video del fondo nuevo.',
      'Espacios: ordena tus videos en proyectos y carpetas, por portadas o en columnas. Cada uno lleva su estado, su cliente y su fecha, y se ve quién hizo cada cambio.',
      'Espacios de equipo: invita una vez y todos ven los mismos proyectos y videos, con permiso para editar o solo mirar.',
      'Proyectos compartidos por tu Google Drive: se edita por turnos y los cambios se suben solos.',
      'Envía el video a tu cliente: lo ve y lo comenta en su navegador, y lo aprueba desde ahí.',
      'Traducir subtítulos: pasa los que ya tienes a otro idioma con la IA que conectes, con el mismo estilo y los mismos tiempos.',
      'Deshacer en un solo clip (Ctrl+Alt+Z o clic derecho): vuelve atrás sus últimos cambios y deja el resto como está.',
      'Macros: graba lo que haces en un clip y repítelo en otros con un toque. Vienen ocho listos: entradas suaves, cámara que se acerca, look de cine, cámara lenta…',
      'Los tres puntos de cada video, carpeta y proyecto reúnen abrir, cambiar nombre, duplicar, mover y borrar.',
      'Exportar solo un tramo respeta las animaciones: cada una sigue por donde iba.',
      'Espacios, compartir, sincronizar y macros, siempre a mano arriba a la izquierda del editor.',
      'Descarga e instalación más ligeras, y casi la mitad de memoria al abrir.',
      'Elegir varios clips con un recuadro azul, también arrastrando desde el espacio de debajo de las pistas.',
      'Efectos y materiales más estables en proyectos con muchas capas, en el visor y al exportar.',
      'El video se reproduce también en equipos sin altavoces ni auriculares, o por escritorio remoto.',
      'Los agentes ven las capas «HTML animado» al mirar los cuadros del proyecto.',
      'Pantalla Agente: «Denunciar contenido», debajo de cada respuesta, y otro encargo en cuanto termina el anterior.',
      'El agente tiene cara: un orbe con los colores de la marca que mira, bota y celebra. Al exportar salta a la isla y, si el video tarda, sale a curiosear, rebota por la ventana y vuelve mareado.',
      'Tu agente, a tu gusto: 98 mascotas —gatito, llama, unicornio, angelito, DJ…— y formas, colores y atuendos para mezclar la tuya. Orejas, alas y gorros flotan sueltos: pásales el ratón y verás.',
      'Ponle nombre a tu mascota: al volver a tu video sale a saludarte y puedes contestarle. ¿La prefieres sin mascota? Se apaga con un interruptor.',
      'Textos más limpios en toda la aplicación, sin comillas alrededor de cada botón.',
      'Ocho tutoriales en video nuevos: efectos, velocidad, un video encima de otro, formas y cristal, cámara, contador, notificaciones y volumen.',
      'Web: páginas de «Clips cortos» y «Espacios», y las mascotas del agente para probarlas ahí mismo.',
      'En Mac se abre sin el aviso de que está dañada.',
      'En Mac ya no hay que instalar nada más: importar, exportar y los subtítulos automáticos vienen listos.',
      'Espacios, compartir y el módulo «Código», también en Mac y Linux.',
      'En Mac se actualiza sola, igual que en Windows.',
      'Estabilizar un video y cambiar la voz, también en Mac.',
      'En Linux exporta con cualquier versión de FFmpeg.',
      'Estabilizar un video y cambiar la voz, también en Mac.',
      'En Linux exporta con cualquier versión de FFmpeg.',
    ],
  },
  {
    numero: '1.9.1',
    fecha: '2026-12-10',
    cambios: [
      'Instalador nuevo para Windows: un asistente con bienvenida, elección de carpeta, barra de progreso y «Abrir Prime Cut Pro» al terminar, en español o inglés y con tema claro u oscuro según tu Windows. Se instala encima de la versión que tengas, si algo falla deja la que había y se quita desde «Aplicaciones» como cualquier programa.',
      'Todos los avisos salen en la isla de arriba y en ningún otro sitio: lo que está en marcha, los resultados, los errores y los que llevan un botón. Se acabaron los avisos de la esquina. En el inicio, en el agente o con un diálogo abierto, la isla flota arriba. Se estira a lo ancho, en una sola línea, sin ganar altura ni tapar los botones.',
    ],
  },
  {
    numero: '1.9.0',
    fecha: '2026-12-10',
    cambios: [
      'Elegir la mejor toma («Audio» → «Acciones»): pon varias tomas seguidas y encuentra las frases que repetiste, propone la mejor de cada una (completa, sin trabarse ni muletillas) y monta el video. Con tu guion pegado, las ordena y te avisa de las que faltan. Se escucha en tu equipo, sin internet.',
      'Modelos 3D: importa un .glb, .gltf, .obj o .stl desde «Medios» → «3D» (o arrástralo) y gira, inclina e ilumina un objeto con volumen de verdad, con sus texturas, reflejos y acabado mate, brillante, metal o cromo. Va dentro del proyecto.',
      'Sombra, resplandor y contorno en videos y fotos («Más» → «Sombra y contorno»): siguen la silueta, así que con el fondo quitado rodean a la persona, como una pegatina.',
      'Balance animado: con «Punto de balance» el sonido pasa de un lado al otro mientras suena.',
      'Conservar el HDR al exportar también con textos, piezas y capas encima. Solo pasan a color normal los tramos con filtros, efectos, movimiento, fusiones o cristal sobre el video.',
      'Subtítulos automáticos en Linux: ya no dependen del FFmpeg de cada distribución.',
      'Los tiempos de cada palabra son más exactos en proyectos con muchos clips: subtítulos, captions y «Cortar por el texto» ya no se van desviando.',
      'Web: página «Editar por el texto», siete videos nuevos hechos en la aplicación y la lista de todas las funciones por temas.',
      'Web: página «Conecta tu IA», con un texto para pegar en Codex, Claude, OpenCode, Cursor y otras: instala el programa, lo conecta por MCP y copia las skills. También las skills en ZIP y una extensión para el chat de Claude.',
      'La aplicación busca las versiones nuevas en primecutpro.app, y la guía de packs y plugins de «Mi biblioteca» vuelve a abrirse.',
      'Actualizar ya no puede romper el programa. Si una IA tenía abierto el Node de Prime Cut Pro, el instalador fallaba a mitad y lo dejaba sin interfaz; ahora lo aparta, y si algo falla deja la versión que había.',
      'Se abre directo: fuera la animación del logo al arrancar.',
      'Exportar ya no deja la ventana en «Esta página tiene problemas». Al exportar se usa bastante menos memoria (en 4K, un 40 % menos) y, si la ventana se cae de todos modos, vuelve sola con tu proyecto abierto y dice qué pasó. Si el motor ya estaba escribiendo el video, sigue hasta el final y avisa.',
      '«Añadir efecto» en las propiedades, más claro: el buscador y el grupo en su propia línea, la lista completa con el nombre de cada grupo, los ya puestos marcados y manejo con las flechas e Intro. En inglés busca también por el nombre en inglés, y en todos los desplegables de las propiedades se ve cuál se está señalando.',
      'Repaso de toda la interfaz: la pestaña elegida en las propiedades (Entrada, Ajustar, 1×…) vuelve a leerse, los deslizadores de máscara, esquinas, croma y sonido son como los demás, las muestras de color y las casillas tienen el mismo aspecto en todas partes, los diálogos ya no pegan los textos a los botones, la caja de «Narrar un texto» ocupa todo el ancho, la barra flotante de cada módulo no tapa dos filas en ventanas pequeñas y, en el tema claro, se ve el recuadro de lo elegido sobre el video. En inglés ya no quedan atajos ni medidas en español.',
      'Para los agentes: la acción `elegirTomas`, y `modelo3d`, `estiloDeCapa` y `balanceClaves` en las capas. En inglés, todas las guías, las órdenes y los mensajes de error.',
    ],
  },
  {
    numero: '1.8.0',
    fecha: '2026-12-10',
    cambios: [
      'Tapar una cara, una matrícula o lo que quieras: en «Más» → «Tapar cara o zona», «Desenfocar» o «Pixelar» pone un recuadro que colocas sobre el video y «Seguir» lo lleva con lo que se mueve. No reconoce a nadie: sigue lo que tú marcas. Cualquier máscara de un video puede seguir también lo que tiene dentro.',
      'Pegar una imagen o un video a una pantalla o un cartel que se mueve: se colocan las cuatro «Esquinas» y «Seguir la superficie» la deja pegada, con su giro y su perspectiva. Se sigue el plano entero y siempre contra el primer cuadro, así que no se va desviando.',
      '«Ruido, parpadeo y lente»: limpia el grano de los videos oscuros, quita el parpadeo de las luces y endereza la curva de una GoPro o un dron. Se hace una copia y el original se conserva.',
      'Video de 360 grados: elige hacia dónde se mira, con cámara normal o «Planeta pequeño», y haz que la vista gire mientras dura el clip.',
      'Varias líneas de tiempo en un mismo proyecto, con pestañas: la versión larga y la corta, o cada parte por separado. Una se puede poner dentro de otra como clip compuesto.',
      'Prerenderizar: el rayo de la barra del timeline calcula el tramo marcado o los clips elegidos y los deja fluidos (línea verde en la regla) hasta que los cambies. Dura mientras la aplicación está abierta.',
      'Sonido 5.1 al exportar («Canales»): en el mezclador, cada pista suena delante, en el centro, detrás, alrededor o por el subgrave.',
      'Para los agentes: acciones `taparZona`, `seguirMascara`, `seguirSuperficie`, `limpiarVideo`, `video360` y `lineaDeTiempo`; `exportar` admite `canales: "5.1"` y `mezclar`, `altavoz`. La lista entera de acciones está también en inglés.',
      'Web: «Míralo en acción», con un video de cada función nueva hecho en la aplicación, y la página «Tapar y seguir». La ayuda en inglés de la web sale ahora de los mismos textos que la aplicación, así que está siempre al día.',
    ],
  },
  {
    numero: '1.7.1',
    fecha: '2026-12-10',
    cambios: [
      'Una sola Prime Cut Pro abierta a la vez: si pulsas el icono con ella ya abierta, la que está abierta se pone delante (aunque esté minimizada) en vez de abrirse otra que pisaría el proyecto y el autoguardado. Un solo instalador: ya no hay «normal» y «completo»; el único lleva FFmpeg dentro, así que funciona en un equipo sin nada instalado.',
      'Más mezcla de audio y herramientas de edición. El «Mezclador» suma medidores de nivel, graves y agudos por pista (±12 dB), un «Maestro» con el volumen de todo el proyecto (con más de 100 % un limitador frena los picos) y «Restablecer». Al exportar, «Sonoridad» lleva todo el sonido a -14 LUFS (redes), -16 (podcast) o -23 (televisión). Clic derecho: «Pegar aspecto» y «Pegar volumen y sonido» pasan el color, los efectos y el movimiento (o el volumen, los fundidos y el balance) de un clip copiado a otros; «Fundido cruzado del sonido» funde dos sonidos que se pisan. «Cambios de plano del video» (menú Audio) marca cada corte de un video en la regla, y «Voz y EQ» suma «Quitar la voz» y «Realzar la voz», aproximadas (trabajan sobre el centro del estéreo; no son una separación con inteligencia artificial). El agente tiene `mezclar` con graves, agudos y maestro, `pegarAtributos`, `fundidoCruzado`, `marcarEscenas` y `sonoridad` al exportar.',
      'Mezcla de audio y sincronizar por el sonido. Un botón nuevo en la barra del timeline abre el «Mezclador»: una fila por pista con silenciar, «S» (solo), volumen de toda la pista (0 a 200 %) y balance de izquierda a derecha. Cada clip tiene además su propio «Balance» en Sonido. El volumen y el balance de la pista se suman a los del clip, suenan igual en la vista previa y salen igual al exportar. Y «Sincronizar por el sonido» (panel de la derecha y clic derecho) alinea clips que ya están colocados, como en Premiere: un video con su grabadora, varias cámaras, o una cámara con varias grabadoras; el de la pista principal se queda quieto y los de encima se mueven hasta que suenen a la vez, un audio deja en silencio el de la cámara y el que no se parezca no se mueve. Si la coincidencia es dudosa, lo avisa. Los agentes lo tienen en las acciones `sincronizarClips`, `mezclar` y `pista` con `solo`, y con `balance` en las capas.',
      '«Voz y EQ» suma «Quitar siseos» (baja las eses de una voz), «Compuerta de ruido» (calla el soplido entre frases), «Cortar retumbo» (viento, golpes de mesa) y «Más volumen sin saturar» (hasta 12 dB con un limitador), que se aplican en la misma copia que el ecualizador y el compresor; en las acciones, `siseos`, `compuerta`, `retumbo` y `volumen` de `sonido`.',
      'Propiedades como en After Effects: en «Efectos puestos» del inspector hay un botón «Añadir efecto» con buscador y grupos (ya no hace falta ir al panel Efectos), y cada efecto tiene su ojo para apagarlo sin perder sus ajustes y flechas para subirlo o bajarlo en la lista. Vale para videos, fotos, textos, formas, piezas y capas de efectos, y lo apagado tampoco se exporta.',
      '48 efectos nuevos «Pro · …» con controles con nombre, como los de After Effects (185 en total): desenfoque gaussiano, direccional, de zoom y de giro, tilt-shift, foco central, cambio de enfoque, mosaico, ondas, ondulación radial, lente, remolino, caleidoscopio, espejo, polares, túnel, plano en 3D, póster, semitono, bordes, cortes y bloques de glitch, aberración cromática, grano, señal analógica, temblor, estroboscopio, corrección de color, fuga y barrido de luz, partículas y más. Cada uno tiene su longitud, dirección, centro, velocidad… y una «Mezcla con el original». Salen primero en el panel Efectos, se dibujan igual en la vista previa y al exportar, y los agentes los piden con `valores` (la skill y `primecut_catalogo` los explican).',
      'Dos grupos nuevos de efectos «Pro» sacados de la documentación de After Effects. «Pro · Transición» (barrido lineal, de iris, de baldosas, de píxeles y de cuadrícula) lleva una «Finalización» de 0 a 100 como las transiciones de After Effects (a 0 todo se ve y a 100 todo se ha ido) y una «Duración del barrido» para que avance solo, hacia fuera o hacia dentro, como transición de salida o de entrada; además trae su ángulo, suavidad del borde, tamaño de bloque, columnas, filas y orden. «Pro · Perspectiva» (cilindro y esfera) enrolla la imagen con su curvatura, giro, giro continuo y perspectiva. Y «Cambio de enfoque» sube y baja el desenfoque como un enfoque que respira.',
      'Web y portada de la aplicación: Prime Cut Pro se presenta como lo que es, motion graphics (anuncios, intros, texto animado, 3D, transiciones y plugins), con el montaje como un apartado más y no como lo primero. Cinco páginas nuevas para buscarla por lo que se quiere hacer (alternativa a After Effects, texto animado, intros y logos animados, anuncios para redes, transiciones y plugins), más preguntas frecuentes y muchas más palabras de búsqueda, en español y en inglés.',
      'Web más limpia y centrada en motion graphics: la portada pierde la sección de pestañas (repetía plantillas, 3D y exportar), el recorrido «Así se hace un video» pasa de «Ajusta el ritmo» a «Anima tus textos», y ni los títulos, las descripciones ni las palabras de búsqueda hablan ya de «editor de video» ni de cortar. La página del montaje se llama ahora «Timeline» y va la última, sin atajos de cortar ni quitar silencios; «Cortar por el texto» ya no se promociona en subtítulos, el tutorial de cortar no sale en la web, y la ficha de la Microsoft Store y la portada de la aplicación dejan de mencionar el corte. En su lugar destacan los 48 efectos «Pro» con controles. Los tutoriales pasan al final de la portada y del menú, y ya no salen dos veces: se quitó el recorrido «Así se hace un video» de arriba.',
      'Web: comparativa en la portada, antes de la descarga. Prime Cut Pro (0 US$) frente a After Effects y Premiere Pro (22,99 US$ al mes), Final Cut Pro (299,99 US$, un pago) y DaVinci Resolve (gratis; Studio, 295 US$), con lo que pagas en tres años, los sistemas y doce funciones (motion graphics por capas, fotogramas clave, 3D y cámaras, animadores de texto, subtítulos en tu equipo, quitar el fondo, control por IA…). Dice también lo que Prime Cut Pro no hace todavía y que los precios son de lista en EE. UU. de diciembre de 2026.',
      'Configuración → General → «Guardar informe»: guarda un archivo con tu equipo, las versiones, FFmpeg, la tarjeta gráfica y los últimos errores (sin proyectos ni nombres de archivos), lo copia y abre su carpeta, para mandarlo desde Soporte. La aplicación lleva un registro de errores que guarda solo los últimos.',
      'La portada, la primera vez, ofrece tres caminos: «Usar una plantilla» (baja a la galería), «Proyecto en blanco» y «Ver cómo se usa» (abre la ayuda en Primeros pasos).',
      'Web: mejor posicionamiento en buscadores. Todas las páginas llevan imagen al compartirlas en redes, títulos y descripciones de la medida que enseña Google, y la documentación que aún no está en inglés ya no se ofrece como traducción. El dominio vercel.app dejó de indexarse y el sitio tiene su favicon.ico.',
    ],
  },
  {
    numero: '1.7.0',
    fecha: '2026-12-09',
    cambios: [
      'La aplicación también en inglés: sigue el idioma del sistema y se cambia en Configuración → General → Idioma. Los textos de tus videos no se tocan.',
      'Pasar montajes a Premiere, DaVinci y Final Cut en XML o EDL, y traer los suyos. Viajan los cortes, las pistas y el sonido; textos, piezas, efectos y color no, y se dice qué se quedó fuera.',
      'Color: curvas (general, rojo, verde y azul), histograma y vectorscopio, junto a las ruedas y al medidor RGB.',
      'Cámara lenta fluida: «Suavizar» crea los fotogramas intermedios para que la lentitud no vaya a saltos. Tarda un rato y el original se conserva.',
      'Copias ligeras (proxies) para editar fluido con videos grandes: solas por encima de 1080p, siempre o nunca, y en cada archivo. Al exportar se usa el original.',
      'Exportar conservando el HDR (HEVC) cuando el montaje solo lleva cortes, velocidad y sonido. El visor no puede enseñar el HDR de verdad.',
      'Una pieza del catálogo se puede convertir en «Capas editables» (textos y formas sueltas, como se ven en el cursor); lo que no se puede separar se queda como pieza.',
      'Animación de marioneta: clavas puntos en un video o una foto, los mueves y la imagen se dobla, con fotogramas clave.',
      'Plugins VST3 en el sonido (Windows): hasta ocho efectos instalados en cadena, con sus ajustes o su propia ventana. Cada plugin corre aparte y el sonido original se conserva.',
      'La isla de la cabecera: una píldora negra en el centro exacto de la barra, solo cuando hay actividad (exportar, quitar el fondo, cámara lenta, plugins, abrir un proyecto). Siempre tiene la altura de los iconos y solo cambia de ancho, con un movimiento suave: un icono con anillo de avance por tarea; se ensancha un momento al empezar, con un toque enseña todas con su tiempo restante, deja cancelar la exportación y dice «Terminado». Al salir se traga los iconos de la barra y, al retirarse, los suelta con un rebote.',
      'Plugin «Cuadrícula»: rompe la escena en baldosas (2×2, 3×3, 4×4 o 5×3) que aparecen una tras otra en el orden que elijas: fila, columna, serpiente, diagonales, aleatorio, espiral, ajedrez, del centro o de las orillas. Va de transición entre clips, o de entrada y salida con espaciado entre baldosas y esquinas redondeadas. Se ve igual en el visor y al exportar. Su ficha enseña fotos de verdad, y en el inspector (la transición de un corte y la entrada o salida de una capa) se cambian la cuadrícula, el orden, el espaciado y las esquinas.',
    ],
  },
  {
    numero: '1.6.1',
    fecha: '2026-12-08',
    cambios: [
      'El botón de reproducir queda siempre en el centro: en el visor (también en el teléfono, con el tiempo total debajo), al revisar un medio, en la vista del agente y en el reproductor de un texto.',
      'Con la biblioteca llena, guardar lo dice en vez de contestar «guardado» y perderlo.',
      'Al poner un elemento de la biblioteca con «hasta», las capas que empezaban después ya no se cuelan.',
      'La IA ya coloca bien los fotogramas clave en videos a cámara lenta o rápida: antes se movían de segundo según la velocidad.',
      'La demo de la web se ve bien en el teléfono: el video arriba, el timeline debajo, los módulos en una barra abajo y los ajustes en un panel que sube; también en horizontal.',
      'La IA ya recibe la respuesta al encender el servidor para el navegador (por MCP y por la consola llegaba vacía).',
      'En «ElevenAgents Architect», y en las piezas propias, los colores con transparencia (#rrggbbaa) ya valen: antes salía un aviso en rojo sobre el video.',
    ],
  },
  {
    numero: '1.6.0',
    fecha: '2026-12-08',
    cambios: [
      'Prime Cut Pro para Mac y para Linux (en pruebas): la misma aplicación en su propia ventana. En Linux, como AppImage y paquete .deb para x64 y ARM64.',
      '24 animaciones nuevas «VFX de recorte»: warps, brillos, rejillas de píxeles y tirones para que una capa entre o salga como en los reels.',
      'El servidor MCP y la guía para IA también en inglés (PRIMECUT_IDIOMA=en).',
      'Proyecto listo nuevo: «ElevenAgents Architect», 24 escenas en capas editables con tinta fluida, rejilla y esfera de puntos.',
      'En Mac y Linux, Node para la IA se descarga solo (el oficial, comprobado) si el equipo no lo tiene.',
      'Si el FFmpeg del equipo no puede hacer subtítulos automáticos, la aplicación lo explica en vez de fallar.',
      'Guía nueva «Cómo se crea todo con código»: videos, textos, efectos, transiciones, piezas, materiales y plugins con ejemplos.',
      'El repositorio, en español y en inglés: manual, guía para IA, contribuir, PRD, registro de cambios, packs, consola y Mac/Linux tienen su versión .en.md al lado.',
    ],
  },
  {
    numero: '1.5.0',
    fecha: '2026-12-08',
    cambios: [
      'La aplicación avisa cuando hay una versión nueva, con un botón para descargarla. Se puede apagar o buscar a mano en Configuración → General.',
      'Módulo Plugins: piezas, efectos y plantillas de otras personas en un solo archivo .pcp que se instala con doble clic.',
      'Las IA conectadas pueden buscar en internet y traer fuentes, fotos y referencias para tus videos.',
      'Prime Cut Pro llega a la Microsoft Store.',
      'Piezas nuevas: transiciones de píxeles e interfaces de reel.',
    ],
  },
  {
    numero: '1.4.0',
    fecha: '2026-12-08',
    cambios: [
      'Pantalla «Agente»: describes el video que quieres y la IA lo monta en capas, mira los cuadros, lo revisa y te lo entrega para abrirlo en el editor. Chat, pregunta antes de montar, visor que reproduce y archivos que se arrastran.',
      'Al pegar la clave del proveedor de IA, la lista de modelos sale con el logo de cada uno.',
      'Subtítulos y captions por separado, con muchos más estilos, y captions «Por palabras».',
      'Catorce intros de logo nuevas en 2D, y reemplazar el logo de una pieza con sus colores.',
      'Widgets al estilo de iOS: el tiempo, próximos eventos, música y baterías.',
      'Marca nueva en toda la aplicación y letra nueva en la interfaz.',
      'En el timeline, lo que dura la entrada ya no tapa el nombre del clip.',
    ],
  },
  {
    numero: '1.3.0',
    fecha: '2026-12-03',
    cambios: [
      'Módulo Subtítulos con 34 plantillas palabra por palabra; se cambia de plantilla sin volver a escuchar el audio.',
      'Quitar fondo: la persona se recorta una vez y los textos y capas pueden ir detrás de ella, en el visor y al exportar.',
      'Módulo Cámaras: capas en 3D, lentes, movimientos y profundidad de campo.',
      'Muchos más efectos animados y transiciones, y cuatro curvas de velocidad para reels: Latigazo y frenazo, Valle, Doble golpe y Despegue.',
      'Mi biblioteca: tus videos, sonidos, fotos, plantillas y estilos se exportan e importan en un solo archivo.',
      'Proyecto empaquetado en un solo archivo (.primecutpack) y guardado automático cada cuánto elijas.',
      'Distribuciones de la ventana: clásica, módulos a la izquierda o a la derecha, Reels, espejo y visor grande.',
      'Panel de Medios rehecho, e «Importar carpeta…» en Audio.',
      'Editor de texto sencillo con vista previa, junto al modo Avanzado con fotogramas clave.',
      'Ventana «Agentes» para conectar Claude Code, Codex, Gemini y otras IA de tu equipo.',
      'Exportación por cuadros mucho más rápida también con videos.',
    ],
  },
  {
    numero: '1.2.0',
    fecha: '2026-12-01',
    cambios: [
      'Todos los sonidos de la biblioteca en el instalador.',
      'Las IA de tu equipo pueden manejar la aplicación.',
      'Efectos de cámara y desenfoque de movimiento.',
      'Materiales, elementos de luz y cristal, y enlaces entre capas.',
      'Degradados, máscaras y botones animados.',
    ],
  },
  {
    numero: '1.1.0',
    fecha: '2026-11-30',
    cambios: [
      'Agentes que recrean videos, fotos e iconos en capas.',
      'Servidor MCP y consola para que otros agentes de IA trabajen con Prime Cut Pro.',
      'Videos en capas con propiedades animables, ajustes, guardado y ayuda.',
    ],
  },
  {
    numero: '1.0.0',
    fecha: '2026-11-30',
    cambios: ['Primera versión: el editor, las piezas animadas, las plantillas y los proyectos listos para editar.'],
  },
]

const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** «2026-12-03» → «3 de diciembre de 2026». */
export function fechaLegible(fecha: string): string {
  const [a, m, d] = fecha.split('-').map(Number)
  return `${d} de ${meses[m - 1]} de ${a}`
}
