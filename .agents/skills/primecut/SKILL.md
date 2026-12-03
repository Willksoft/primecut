---
name: primecut
description: Crea y edita proyectos de video de Prime Cut Pro (.primecut) y recrea videos de referencia en capas editables, con formas, textos, fotos, piezas animadas, fotogramas clave y sonido, mediante el servidor MCP `primecut` o la consola `node agent/cli.ts`. Úsala cuando pasen un video para recrearlo, o pidan un video, anuncio, promo, intro, reel, carrusel, notificaciones animadas o cambios en un proyecto de Prime Cut Pro.
---

# Prime Cut Pro para agentes

Prime Cut Pro es un editor de video para Windows. Tú montas el proyecto (`.primecut`), miras cómo queda, lo corriges y, si te lo piden, lo exportas; la persona puede retocarlo en la aplicación. Puedes trabajar de dos maneras: sobre un **archivo** o sobre la **aplicación que tiene abierta**.

## Cómo se usa

Con el servidor MCP `primecut` conectado, usa sus herramientas `primecut_*`. Sin MCP, usa la consola desde la raíz del repositorio (`node agent/cli.ts ayuda`). Hace falta Node 24 o posterior; para analizar videos, FFmpeg; para ver cuadros, la aplicación compilada.

| MCP | Consola |
|---|---|
| `primecut_guia` | `guia [--tema estandares\|lecciones\|piezas\|formato\|problemas\|herramientas]` |
| `primecut_diagnostico` | `diagnostico` |
| `primecut_catalogo` | `catalogo "texto" [--que grupos\|estilos\|apps\|filtros\|sonidos\|formas\|animaciones\|fuentes\|fotos\|rellenos\|curvas\|materiales\|transiciones\|fusiones\|mascaras\|animacionesDeClip\|curvasDeVelocidad\|propiedadesAnimables\|recorridos\|animacionesDeLetras\|animadores\|biblioteca]` |
| `primecut_pieza` | `pieza <tipo>` |
| `primecut_plantillas` / `primecut_desde_plantilla` | `plantillas` / `plantilla <id> <proyecto>` |
| `primecut_nuevo` | `nuevo <proyecto> --formato 9:16 --segundos 15` |
| `primecut_analizar_video` | `analizar <video> [--recorte x,y,ancho,alto]` |
| `primecut_cuadros_video` | `cuadros <video> --desde 1 --hasta 2 --cada 0.1` |
| `primecut_color` | `color <video> <segundo> --puntos "0.5,0.5\|0.1,0.1"` |
| `primecut_audio_del_video` | `audio <video> <destino.m4a>` |
| `primecut_capas` | `capas <proyecto> <capas.json> [--reemplazar]` |
| `primecut_ver` | `ver <proyecto> [--capa 3]` |
| `primecut_ver_cuadros` | `mirar <proyecto> --segundos "1\|2.5\|4"` |
| `primecut_comparar` | `comparar <proyecto> <video>` |
| `primecut_agregar_pieza` | `agregar <proyecto> <tipo> --en 2 --segundos 4` |
| `primecut_agregar_texto` | `texto <proyecto> "Hola" --en 0 --y 0.8` |
| `primecut_agregar_medio` | `medio <proyecto> <archivo> --donde principal\|encima\|audio [--desde 3]` |
| `primecut_cambiar` / `primecut_quitar` | `cambiar <proyecto> <capa> …` / `quitar <proyecto> <capa>` |
| `primecut_logo` / `primecut_duracion` / `primecut_ajustes` | `logo <proyecto> <logo.svg>` / `duracion <proyecto> 20` / `ajustes <proyecto> --fps 30` |
| `primecut_proyectos` | `proyectos [texto]` |
| `primecut_paquete` | `paquete <info\|exportar\|importar> [--proyecto ruta.primecut --archivo paquete.primecutpack]` |
| `primecut_acciones` | `acciones <proyecto> <acciones.json>` |
| `primecut_exportar` | `exportar <proyecto> [--carpeta .. --nombre .. --preajuste reels]` |
| `primecut_abrir` | `abrir <proyecto>` |
| `primecut_en_vivo` | `vivo <orden> [--x … --y … --nombre …]` |
| `primecut_variantes` | `variantes <proyecto> <tabla.csv>` |
| `primecut_revisar` | `revisar <proyecto>` |
| `primecut_fidelidad` | `fidelidad <proyecto> <video> [--cuantos 12]` |
| `primecut_versiones` | `versiones <proyecto> [listar\|guardar\|restaurar\|comparar] [--version 1 --con 2 --etiqueta ..]` |
| `primecut_traer` | `traer <url> [--nombre .. --carpeta ..]` |
| `primecut_marca` | `marca [listar\|ver\|guardar\|aplicar\|borrar] <nombre> [--colores a\|b --fuente .. --logo .. --proyecto ..]` |
| `primecut_estimar` | `estimar <proyecto>` |
| `primecut_quitar_fondo` | `fondo <proyecto> [estado\|quitar\|analizar\|ponerFondo\|ajustar\|descartar] [--capa 2 \| --principal 1] [--contraer .. --suavizar .. --plumado .. --halo ..]` |
| `primecut_lote` | `lote [--proyectos a\|b --carpeta ..]` |

En la consola, las listas se separan con `|` y `\n` es un salto de línea. En la aplicación instalada (sin el código), la consola es `node "%LOCALAPPDATA%\Programs\Prime Cut Pro\agent\primecut.mjs"` en lugar de `node agent/cli.ts`.

## Trabajar sobre la aplicación abierta

Viene encendido de fábrica en **Configuración → Agentes → «Permitir que una IA use esta aplicación»** (la persona lo apaga cuando quiera). Si no está, las órdenes lo dicen: pídeselo, o trabaja sobre un archivo.

- **Cambiar el montaje:** usa las herramientas de siempre con `"proyecto":"abierto"` (en la consola, `ver abierto`, `capas abierto capas.json`). Ella lo ve al momento y cada llamada es un paso de «Deshacer». Es lo más exacto: prefiérelo a hacer clic. Si ella cambió algo mientras tanto, te dará error: vuelve a leer y repite.
- **Subtítulos y captions** (módulo «Subtítulos» de la aplicación, junto a Texto): más de 30 plantillas palabra por palabra en seis grupos (Redes: viral, impacto, una palabra fina…; Resaltado: rotulador, subrayado, neón, karaoke…; Cajas; Cine; Aparecen: máquina de escribir…; Clásicos). Catálogo `plantillasDeSubtitulos` (id, tipo `sub-<id>`, grupo, descripción). Con `primecut_acciones`: `subtitulos` {idioma, estilo, color, colorTexto, altura} escucha el video (hace falta el modelo de voz) y los pone; `ponerSubtitulos` {lineas | srt, estilo…} pone tus frases con una plantilla (las palabras se reparten por igual); `estiloSubtitulos` {estilo, color, colorTexto, altura} cambia los ya puestos conservando texto y tiempos; también valen como pieza `{"tipo":"pieza","pieza":"sub-viral","texto":"…","segundoTexto":"0.00|0.40\n0.40|0.90"}` (una línea «desde|hasta» por palabra). **No son perfectos**: lo medido con el modelo básico de voz (whisper base, 148 MB) en español con una voz sintética es un texto con errores de tildes, nombres y números y algún texto inventado en las pausas (revísalos siempre con `primecut_ver_cuadros`), frases con el inicio y el fin a unos 0,1–0,3 s de lo real, y tiempos por palabra aproximados. Escuchar tarda alrededor de 0,7 veces lo que dura el audio en una CPU de 4 núcleos (dos pasadas). Un modelo mayor mejoraría el texto pero no se baja sin permiso de la persona.
- **Quitar el fondo** (`primecut_quitar_fondo`, modelo MODNet en la CPU, sin GPU): analiza una sola vez y guarda el recorte. Lo medido en una CPU de 4 núcleos con un video vertical de 720×1280 a 24 fps: unos 0,43 s por cuadro con el detalle de siempre (352), es decir, **unos 10 s de trabajo por cada segundo de video** (6 s de video: 61 s), y unos 0,26 s por cuadro con detalle 256 (6 s: 37 s). Avisa a la persona del tiempo antes de lanzarlo en un video largo; el recorte queda guardado y no se repite.
- **Llevar un proyecto entero a otro equipo en UN archivo** (`primecut_paquete`): `exportar {proyecto, archivo}` crea un `.primecutpack` (un `.zip` normal) con `proyecto.primecut` y la carpeta `Medios` con los videos, sonidos y fotos que usa, con rutas relativas (nada de tu equipo); `info` dice cuántos archivos y cuánto ocuparía; `importar {archivo}` lo abre: saca los archivos a `Documentos/Prime Cut Pro/Paquetes` y deja el proyecto en «Tus proyectos». Solo saca el proyecto y archivos sueltos de `Medios`, nunca nada ejecutable. Desde aquí el límite es 4 GB; la persona lo hace sin límite en Configuración → Proyecto → «Exportar empaquetado» y lo abre con «Abrir archivo». Los proyectos se guardan solos (cada cuánto lo elige la persona en Configuración → Guardado: al momento, 5 s, 15 s, 30 s, 1 o 5 min). «Reunir en una carpeta» sigue existiendo para quien prefiere carpeta.
- **La ventana y sus distribuciones** (solo la vista; no cambian el proyecto ni lo que se exporta): el botón junto a «Agentes» (icono de paneles) elige cómo se reparten los paneles. `primecut_en_vivo` `distribucion` sin `id` dice la de ahora y las que hay; con `id` la cambia: `classic` (módulos arriba), `rail` y `railRight` (barra vertical de módulos a la izquierda o a la derecha, a toda la altura, con Inicio, Configuración, Importar y Guardar juntos arriba), `reels` y `reelsRight` (el visor vertical a todo lo alto a un lado, el inspector en el centro y la biblioteca al otro; el timeline queda debajo del resto), `mirror` (inspector a la izquierda y biblioteca a la derecha) y `focus` (barra lateral y paneles estrechos). `estado` dice `distribucion`. Para un reel vertical, `reels` o `reelsRight` dejan el visor grande y alto. Las categorías y subcategorías de cada módulo son desplegables (con `controles` salen como «Categoría: Todo», «Tipo: …», «Familia: …»): `pulsar` su nombre y después el de la opción (por ejemplo `pulsar` «Tipo: Todo» y luego «Cristal»). Exportar e importar la biblioteca propia, y la configuración del proyecto (nombre, formato, resolución, fotogramas, logo), están en el botón «Configuración» (junto a Inicio), en «Mi biblioteca» y «Proyecto»; con las herramientas, la biblioteca va por `primecut_biblioteca` (`exportar` e `importar`).
- **Mirar y manejar la ventana** (`primecut_en_vivo`): `captura` (la ves), `controles` (botones y campos visibles con su nombre y sitio), `pulsar` {nombre, n}, `clic`/`doble`/`derecho` {x, y}, `arrastrar` {x, y, aX, aY}, `rueda` {x, y, cuanto} para lo que no cabe, `escribir` {texto}, `tecla` {texto: «Ctrl+Z», «Space»}. Las coordenadas son puntos de la captura.
- **Vistas de cámara** (solo para mirar, no cambian el proyecto ni lo que se exporta): con alguna cámara o capa en 3D, junto a los botones de fondo sale «Vista de cámara: …» con «Cámara activa» (lo que ve la cámara encendida), «Frontal», «Atrás», «Izquierda», «Derecha», «Arriba», «Abajo» y «Personalizada» (arrastrar sobre el visor para girar). Desde los lados se mira de lejos y se dibuja un esquema: cada capa en 3D como un marco con su nombre y la cámara activa como una pirámide verde, para ver a qué profundidad está todo. Con `primecut_en_vivo`: `pulsar` «Vista de cámara» y después el nombre de la vista (por ejemplo «Izquierda»); `estado` dice `vistaCamara`. «Volver a la cámara activa» la deja como estaba.
- **El fondo del visor** (solo de la vista, no cambia el proyecto ni lo que se exporta): dos botones bajo el visor, «Fondo negro» y «Transparencia (cuadrícula)»; `pulsar` {nombre} los cambia y `estado` dice cuál está puesto (`fondoVisor`: negro o cuadricula). Con la cuadrícula se ve qué es transparente en una imagen sin fondo, una forma o un texto.
- **Moverte:** `estado`, `ir` {en}, `reproducir`, `pausar`, `seleccionar` {capas, principal}, `deshacer`, `rehacer`, `guardar`, `proyectos`, `abrir` {id}, `nuevo` {nombre}, `abrirArchivo` {ruta}.
- **Cómo hacerlo:** captura, una acción, captura. No des por hecho que un clic funcionó.
- Las fichas de la biblioteca se sueltan en el **timeline** (efectos, transiciones, filtros); los materiales, también sobre la figura en el visor.
- No puedes usar las ventanas de Windows para elegir archivos (la aplicación las bloquea si las abres): para añadir archivos, la orden `importar` {rutas} o `primecut_agregar_medio` con `"proyecto":"abierto"`; para exportar, `primecut_exportar` con `"proyecto":"abierto"`. Tampoco el apartado de la IA ni la ventana minimizada: eso es de la persona.
- **Si no hay conexión** la persona la prepara en Configuración → Agentes con botones: «Descargar» Node si falta y «Conectar» tu programa. Tú no puedes hacerlo por ella.
- Es su trabajo en vivo: no borres proyectos, no cambies sus ajustes ni exportes si no te lo pide.

## Si algo falla

- **Llama a `primecut_diagnostico`:** comprueba Node, FFmpeg, curl, la aplicación, la conexión con la ventana y las carpetas, y dice cómo arreglar lo que falla.
- **`primecut_guia` con `tema: "problemas"`** explica cada mensaje de error y qué hacer; con **`tema: "herramientas"`** da todas las órdenes con sus datos, siempre al día.
- **Las órdenes perdonan lo que no deja duda:** el nombre sin «primecut_», mayúsculas o acentos distintos (`Tamaño` vale por `tamano`), números escritos como texto («2,5»), un valor suelto donde va una lista, un JSON dentro de un texto, datos vacíos o `null`. Lo que no se puede entender se rechaza diciendo qué llegó, qué se esperaba y «¿Quisiste decir…?».
- **Un fallo de datos no cambia nada:** corrige y repite. Los proyectos se guardan de una vez al final de cada orden y antes se copia lo que había (`primecut_versiones`).
- **«falló por dentro»** es un fallo del código, no de tus datos: reintenta una vez y, si se repite, cuéntaselo a la persona con el mensaje completo.

## Revisar, medir y volver atrás

- **Antes de dar por terminado un video:** `primecut_revisar` lee las capas y dice lo que una hoja de cuadros no enseña (archivos que faltan, capas que pasan del final, textos fuera del cuadro o muy pequeños, capas repetidas, ajustes vacíos, cortes secos, entradas sin animación), cada una con su arreglo. Arregla los errores y los avisos; las notas son opinión.
- **Recrear con números:** `primecut_fidelidad` compara tu proyecto con el video de referencia (SSIM y PSNR por segundo) y señala los tres segundos peores: empieza por ellos y míralos con `primecut_comparar`. Si el original lleva fotos que no tienes, esos segundos bajan aunque el montaje esté bien.
- **Volver atrás:** cada cambio guarda antes una copia del proyecto (hasta 40, en «.versiones» junto al archivo). `primecut_versiones` las lista, guarda una con nombre antes de un cambio grande (`guardar`), compara qué capas cambiaron (`comparar`) y vuelve a una (`restaurar`; lo de ahora queda como «antes-de-restaurar»). En el proyecto abierto no hace falta: la persona deshace con Ctrl+Z.
- **Recursos de internet:** `primecut_traer` baja una foto, logo, video, sonido, fuente o tabla desde una dirección directa y te da su ruta. No baja programas, páginas ni direcciones del propio equipo. Trae solo lo que la persona pidió o permitió y di de dónde lo sacaste.
- **Marca:** `primecut_marca` guarda una vez los colores, la fuente, el logo y el tono de una marca y los aplica a cualquier proyecto. Mira si ya hay una (`listar`) antes de preguntarle los colores.
- **Cuánto tardará:** `primecut_estimar` da el orden de magnitud de la exportación sin exportar, qué capas son las más caras (los desenfoques) y cómo bajarlo. Para varios proyectos seguidos, `primecut_lote` (solo si te lo piden).

## Muchas versiones de un mismo video

Con las capas bien nombradas, `primecut_variantes` hace una versión por fila de una tabla: `{"Titular":"Oferta de junio","Bajada":"Solo hoy","Titular.color":"#ff4d66","archivo":"junio"}`. La tabla va en `filas` o en un `.csv` (primera fila = nombres de capa; sirve para textos de piezas y de texto). Parte de una plantilla (`primecut_desde_plantilla`) o de tu montaje, y mira una o dos versiones con `primecut_ver_cuadros` antes de dar todas por buenas: un texto más largo puede no caber.

## Recrear un video de referencia

Necesitas poder ver imágenes. Trabaja en una carpeta de la persona, no en una temporal.

1. **Analiza:** `primecut_analizar_video`. Mira la hoja entera. Si lo que interesa va dentro de un marco (un teléfono, una maqueta), repite con `recorte` y usa ese mismo recorte siempre.
2. **Apunta el guion:** una línea por escena con su segundo de inicio y fin, qué se ve y qué se mueve. Los `cortes` ayudan; los `golpesDeSonido` suelen coincidir con las entradas.
3. **Mide escena por escena:** `primecut_cuadros_video` con `cada: 0.1` y un `ancho` grande. Colores con `primecut_color`.
4. **Crea el proyecto** con el formato del video (`primecut_nuevo`) y pon su audio: `primecut_audio_del_video` y una capa `sonido`. Trae su **fondo negro por defecto** (no es un archivo y no hace falta poner ninguno): en `primecut_ver` sale como `"fondo": true` en `principal`, crece con las capas que pongas encima y con `primecut_duracion`, y el primer video de la principal (`primecut_agregar_medio` con `donde: principal`) lo sustituye. Si necesitas fondo de otro color, pon una pieza `bg-…` debajo.
5. **Monta una escena cada vez** con `primecut_capas`: fondo primero, encima lo demás. Pon `nombre` a cada capa. Que cada escena termine justo donde empieza la siguiente (caben 32 capas a la vez).
6. **Compara** esa escena con `primecut_comparar` (`desde`, `hasta`). Corrige posiciones, tamaños, colores y tiempos con `editar`, y vuelve a comparar. Al menos una vuelta de corrección por escena.
7. **Revisa entero:** `primecut_comparar` con segundos repartidos, `primecut_ver` (nada en `faltan`) y ofrece `primecut_abrir`.
8. **Cuenta la verdad:** di qué quedó distinto. No digas que has visto algo que no miraste, ni que suena a tiempo: no puedes oírlo.

### Los errores que ya se cometieron

**Léelos antes de empezar:** `primecut_guia` con `tema: "lecciones"` (consola: `guia --tema lecciones`). Otros temas: `piezas` (el catálogo de motion graphics por grupos, con su letra de fábrica), `formato` (cómo es un archivo `.primecut`) y `problemas`. Trae un **prompt maestro** para pegar al empezar y la lista de fallos reales con su arreglo: dónde va el texto respecto a la persona (grande detrás, en lo alto de la cabeza y los hombros; pequeño delante, bajo la barbilla, nunca sobre la cara), cómo medir colores, degradados y tipografías en vez de suponerlos, audio y texto de la toma, unidades que hacen que los textos se pisen, quitar fondo, exportar sin quedarse sin disco ni esperar una hora, rutas del proyecto, fusiones de git y pruebas de la aplicación.

### Calidad: los estándares

Que un video salga como nuestras plantillas depende de tiempos, entradas y composición concretos. Están con números en `agent/skills/primecut/estandares.md` (por MCP: `primecut_guia` con `tema: "estandares"`): **léelos antes de montar** y, mejor aún, **abre una plantilla** con `primecut_desde_plantilla` y mira sus capas con `primecut_ver` y `capa`: te las cuenta con las mismas palabras que usas tú.

### Fiel a la referencia

- **Textos y letra: los del video**, mismo idioma y mismas palabras, salvo que la persona pida otra cosa. Usa la letra más parecida (`fuente`; para San Francisco, Inter o Poppins; de Google Fonts, `web:…`). **Replica siempre la tipografía:** mídela con `agent/utilidades/comparar-fuentes.py` (grosor del trazo, inclinación, familia) y sigue la sección «Tipografías» de `lecciones.md`; di cuáles son exactas y cuáles aproximadas.
- **Marcas, logos y nombres de personas ajenos:** los del video solo si es para uso propio de la persona, lo pide y te da los archivos de los logos; si no, genéricos. En lo que vaya dentro de la aplicación (plantillas, biblioteca, ejemplos que reciben otros), siempre genéricos. Di qué cambiaste.
- Personas y portadas: fotos suyas o de ejemplo. El audio del video es de quien lo hizo: uso propio.

### El método, paso a paso, para que salga bien

1. **Todo lo pedido.** Recrea el video entero y cada cantidad que pidan. Lo que no se pueda, dilo al principio, no al final.
2. **Mide antes de montar:** hojas de 10 cuadros por segundo como mínimo (4 se quedan cortos y se pierden detalles) y, en cada entrada de texto, cambio de plano, transición o gesto de cámara, cada cuadro seguido (24 o 30 por segundo, `cada` igual a un cuadro); apunta para cada elemento cuándo entra, cuándo se queda quieto, cuándo sale, dónde, de qué tamaño, qué color y con qué curva. Tiempos del video, no «más o menos».
3. **Cada gesto con su curva.** Casi nada es lineal: entra frenando (`[0.16,1,0.3,1]`), sale acelerando, y lo que rebota se pasa (`[0.34,1.56,0.64,1]`). Escalona las entradas 0,05 a 0,15 s.
4. **Los textos no se montan.** `x` se queda entre 0 y 1: para sacar algo del cuadro, usa el desplazamiento en `claves`. Revisa cada cambio de línea y que lo que sale ya no esté cuando entra lo siguiente.
5. **Fluidez:** desenfoque de movimiento en lo que se mueve y transición en los cambios de pantalla (más abajo). Si la referencia corta en seco, corta en seco.
6. **Mira de verdad:** `primecut_comparar` en los mismos instantes, y además cuadros **en mitad** de cada gesto y de cada cambio de escena. Busca textos montados o cortados, cosas tapadas, saltos y huecos. Corrige y vuelve a mirar después del último cambio.
7. **Deja piezas reutilizables:** capas nombradas «Grupo: parte». Lo que la aplicación no tenga, con acceso al código se añade como efecto, pieza o material (`agent/skills/primecut/ampliar.md`); sin acceso, dilo.
8. **Al entregar:** si exportaste (solo si lo pidieron), saca cuadros **de ese archivo** (con FFmpeg) y míralos antes de mandarlo. Cuenta qué quedó distinto y qué no comprobaste.

## Unidades

- `en`, `hasta`: segundos del video.
- `x`, `y`: **centro** de la capa, de 0 a 1 del ancho y del alto del cuadro (x=0.5, y=0.5 es el medio).
- `ancho`, `alto` de una forma y `letra` de un texto: **fracción del ALTO del cuadro** (así un círculo sale redondo). El ancho completo del cuadro es 0.5625 en 9:16, 0.8 en 4:5, 1 en 1:1 y 1.778 en 16:9.
- Para pasar de píxeles de un cuadro de `W×H`: `x = px/W`, `y = py/H`, `ancho = anchoPx/H`, `alto = altoPx/H`, `letra ≈ altura de las mayúsculas × 1.35 / H`.

## Formato de las capas (`primecut_capas`)

Con una lista grande, mándala primero con `"probar": true`: se aplica en memoria y te dice si vale o qué capa falla, sin guardar nada. Una lista con un error no cambia el proyecto (se aplica entera o no se aplica).


Cada capa nueva lleva `tipo`, `en` y `hasta` (o `segundos`). Todas admiten `nombre`, `colorTarjeta`, `pista`, `opacidad`, `claves`, `curva`, `efectos`, `filtro`.

- **Color de tarjeta:** `colorTarjeta` pinta la tarjeta en el timeline (no cambia el video): `rojo`, `naranja`, `amarillo`, `verde`, `turquesa`, `azul`, `morado` o `rosa`; vacío o `sin color` la deja como siempre. Se lee igual al mirar una capa.

| tipo | Además |
|---|---|
| `forma` | `material`, `forma` (rect, circle, heart, free, …), `ancho`, `alto`, `x`, `y`, `color`, `color2`, `color3`, `relleno` (degradado, radial, cristal, …), `angulo`, `esquinas` (0 a 1), `borde` (color), `grosor`, `vacia`, `puntos` ([x,y] de -0.5 a 0.5), `suave`, `giro`, `foto`, `acercar`, `fotoX`, `fotoY`, `movimiento`, `entrada`, `salida`, `bucle`, `tiempoAnim`, `animadores` |
| `texto` | `material`, `subtitulo`, `texto`, `letra`, `x`, `y`, `color`, `negrita`, `cursiva`, `mayusculas`, `caso`, `peso`, `subrayado`, `tachado`, `fuente`, `alineacion`, `espaciado`, `espaciadoPalabras`, `anchoBloque`, `entrelineado`, `contorno`, `grosorContorno`, `degradado`, `anguloDegradado`, `caja`, `entrada`, `salida`, `bucle`, `tiempoAnim`, `ajustes`, `estilo` |
| `pieza` | `pieza` (tipo del catálogo), `diseno` (variante: ver `primecut_pieza`), `texto`, `segundoTexto`, `fuente` (la letra de todos sus textos: catálogo, `web:` o `sys:`; vacío = la de la pieza), `colores`, `tamano`, `velocidad`, `valor`, `fotos`, `logo`, `colorLogo`, `app`, `x`, `y`, `entrada`, `salida`, `bucle`, `tiempoAnim`, `animadores` |
| `foto` / `video` | `archivo`, `x`, `y`, `escala`, `giro`; video: `desde`, `volumen`; `sinFondo` (ajusta el recorte de una persona ya analizada) |
| `sonido` | `archivo`, `desde`, `volumen` |
| `ajuste` | afecta a todo lo que tiene debajo: `efectos`, `filtro`, `propiedades` |

- **Fotos de ejemplo:** `muestra:nombre` o `cara:c01` (lista en el catálogo, `que: "fotos"`).
- **Propiedades:** `{"resplandor":{"color":"#ff4d66","alcance":0.02,"intensidad":2},"sombra":{"color":"#00000066","suavidad":0.02,"x":0,"y":0.03},"desenfoque":0.02,"brillo":0.2,"contraste":0,"saturacion":0,"tono":0}`. Videos, fotos y ajustes no tienen resplandor ni sombra. Brillo y resplandor quedan quietos si no se animan.
- **Fotogramas clave:** `"claves":[{"en":1,"y":0.6,"opacidad":0},{"en":1.4,"y":0.5,"opacidad":1},{"en":3,"escala":1.1}]`. `x`,`y` son el centro en ese momento; lo que una clave no diga sigue como en la anterior. `curva`: suave, constante, frena, arranca, vuelve, muelle, rebota (una por capa).
- **Curva propia por tramo** (como el editor de gráficos de After Effects): `"bezier":[x1,y1,x2,y2]` en una clave manda hasta la siguiente. Rápidas y suaves: `[0.16,1,0.3,1]` frena, `[0.87,0,0.13,1]` golpe seco, `[0.34,1.56,0.64,1]` se pasa y vuelve.
- **Cualquier propiedad con su curva:** `"animar":{"recorteFin":[[0,0],[1.2,1,[0.16,1,0.3,1]]],"escalaX":[[0,0.2],[0.5,1]]}` — segundo del video, valor y, si quieres, la curva hasta la siguiente. Cada una va por su cuenta (lo que no esté ahí sigue a `claves`). Fijas: `"valores":{"copias":8,"copiasX":0.05,"inclinacion":10}`. La lista, con sus límites: catálogo `que: "propiedadesAnimables"`.
  - Capas: `x`,`y` (desplazamiento desde su sitio), `escala`, `escalaX`, `escalaY`, `giro`, `opacidad`, `anclaX`, `anclaY` (desde dónde crece y gira), `inclinacion` (texto y formas).
  - Formas: `ancho`, `alto`, `esquinas`, `grosor`, `recorteInicio`/`recorteFin`/`recorteDesplazamiento` (el trazo se dibuja solo), repetidor `copias`, `copiasX`, `copiasY`, `copiasGiro`, `copiasEscala`, `copiasOpacidad`.
  - Textos: `letra`, `espaciado`, `entrelineado`.
- **Trayectorias curvas:** en una clave, `"recorrido":"curva"` (hasta la siguiente; también `curva2`, `ese`, `recta`; `"suave"` en cualquiera suaviza todo el recorrido) o sus tiradores `[salidaX,salidaY,llegadaX,llegadaY]` desde cada clave, en fracciones del cuadro. En la capa: `"orientar":true` la gira hacia donde va y `"desenfoqueDeClaves":true` le pone desenfoque de movimiento.
- **Cristal:** una forma o la caja de un texto desenfocan lo de detrás con `"valores":{"desenfoqueDetras":0.025}` (el relleno `cristal` ya lo hace). Pon siempre algo debajo.
- **Pluma:** una forma libre (`puntos`) admite `"tiradores"` (uno por punto: `[x1,y1,x2,y2]` desde el punto, o `null` en las esquinas). `"figuraClaves":[[0,puntos],[1,otrosPuntos,tiradores,curva]]` la transforma de una figura a otra (mismos puntos en todas).
- **Deformar formas** (en `valores` o `animar`): `abultar`, `retorcer`, `dientes`/`dientesCuantos`, `temblor`/`temblorDetalle`/`temblorVelocidad`, `redondear`.
- **Cámara y desenfoques por zonas:** efectos «Ojo de pez», «Hundido», «Abombado», «Remolino», «Zoom borroso», «Giro borroso», «Movido de lado», «Aberración de color», «Cámara de acción»; y «Orillas borrosas», «Centro borroso», «Borroso hacia abajo» (arriba, izquierda, derecha), «Franja nítida (maqueta)», «Orillas que se desvanecen», «Se desvanece hacia abajo», «Zoom borroso en las orillas». En vez del nombre puede ir `{"efecto":"Orillas borrosas","fuerza":0.8,"zona":{"forma":"radial","x":0.5,"y":0.4,"desde":0.3,"suavidad":0.4,"invertir":false,"desvanecer":0.5}}` (`forma` todo, lineal, radial o franja; `x`, `y` de 0 a 1; `angulo` en grados, 90 = hacia abajo; `desde` y `suavidad` en altos del cuadro). Van sobre la propia capa o en una capa `ajuste` para todo lo de debajo.
- **3D de verdad (eje Z y cámara):** cualquier capa gana profundidad con `valores` o `animar`: `profundidad` (alturas del cuadro; más es más lejos, negativo se acerca), `inclinacion3D` y `giro3D` (grados). Una capa con alguna de ellas es 3D: se ve con perspectiva y por una **cámara** que se pone como capa `ajuste` con `"camara":true` (dura lo que dure; la de la pista más alta manda). La cámara usa las mismas propiedades para moverse: `x`, `y` (desplazarse), `profundidad` (acercarse o alejarse, para el «dolly»), `inclinacion3D` y `giro3D` (hacia dónde mira), y además `enfoque` (a qué distancia está lo nítido, 3 es el plano `profundidad: 0`) y `apertura` (0 = todo nítido; de 1 a 8, el desenfoque de campo: lo lejos del foco se ve borroso). Sin cámara, las capas 3D se ven con la de siempre. Ejemplo: `{"tipo":"ajuste","camara":true,"en":0,"hasta":5,"valores":{"enfoque":3,"apertura":4},"animar":{"profundidad":[[0,0],[5,1.5]],"giro3D":[[0,0],[5,18]]}}` y tarjetas con `"valores":{"profundidad":1.2,"giro3D":-20}`. Los textos, formas, fotos, videos y piezas valen; el desenfoque es gaussiano, no un bokeh con forma.
- **Cámaras como en After Effects (tipos, lentes, movimientos y profundidad de campo):** `primecut_catalogo` con `que: "camaras"` lista todo con su id. Una cámara es una capa `ajuste` con `"camara": true`; además acepta `"camara": "un-nodo"` o `"dos-nodos"` (también `"nodos": 1` o `2`), `"lente"`, `"movimiento"`, `"campo"` y `"activa"`.
  - **Un nodo** se coloca (`x`, `y`, `profundidad` = acercarse) y se le dice hacia dónde mira (`inclinacion3D`, `giro3D`). **Dos nodos** mira siempre a un punto de interés: `objetivoX`, `objetivoY` (fracciones del cuadro desde el centro) y `objetivoZ` (profundidad); no tiene inclinación ni giro propios (si los pides, la respuesta lo dice).
  - **Lente** (`"lente": 35`, `"35mm"` o `"Gran angular"`; de 10 a 300 mm, 50 es la de siempre) y propiedad animable `lente`: cambia la perspectiva de verdad (gran angular 24 mm: abarca mucho y exagera; teleobjetivo 135 mm: aplana) sin cambiar el tamaño de lo que está en `profundidad: 0`. Por eso animar la lente solo, de 24 a 135, es el efecto vértigo (dolly zoom). Para acercar de verdad, usa `profundidad`.
  - **Movimientos hechos** (`"movimiento": "orbita-derecha"`, o una lista, p. ej. `["dolly-acercar","mano-suave"]`): ponen fotogramas clave normales sobre lo que dura la capa (usa `hasta` para decidir cuánto dura el movimiento; en la aplicación, 4 s). Después se editan con `animar`. Se suman si tocan propiedades distintas; si no, el último sustituye. Ids: `dolly-acercar`, `dolly-alejar`, `travelling-derecha`, `travelling-izquierda`, `orbita-derecha`, `orbita-izquierda` (dos nodos), `grua-arriba`, `grua-abajo` (dos nodos), `vertigo-clasico`, `vertigo-inverso`, `mano-suave`, `mano-nerviosa`, `rack-cerca-a-lejos`, `rack-lejos-a-cerca`, `paneo-derecha`, `paneo-izquierda`, `inclinar-arriba`, `inclinar-abajo`, `empuje-final` (arranca despacio y se lanza), `empuje-paneo` (avanza girando unos grados) y `retroceso-lento` (se aleja con mano suave).
  - **Profundidad de campo** (`"campo": "retrato"`): `retrato`, `fondo-suave`, `macro`, `todo-nitido` (ponen `apertura` y `enfoque`; `enfoque: 3` es el plano `profundidad: 0`, con cualquier lente).
  - **Quién manda:** en cada instante, la cámara **encendida** de la pista más alta que dure entonces. `"activa": false` la apaga (queda en el timeline pero no cuenta). Sin ninguna encendida, las capas 3D se ven con la cámara de siempre. `primecut_revisar` avisa (nota) de dos cámaras encendidas a la vez y de una cámara sin capas 3D. `primecut_ver` las muestra con `camara`, `lente` y `activa`; con `capa` se leen con las mismas palabras (`animar` lleva `{"curva","claves"}` cuando la curva no es la suave de siempre, y vale volver a pasarlo).
  - Ejemplo: `{"tipo":"ajuste","camara":"dos-nodos","lente":"35mm","movimiento":"orbita-derecha","campo":"fondo-suave","en":0,"hasta":6}` y capas con `"valores":{"profundidad":1.5,"giro3D":-15}`. Una capa de ajuste sin `camara` no admite `lente`, `movimiento` ni `campo`.
- **3D y volumen (efectos):** «Girar en 3D», «Inclinar hacia atrás», «Giro 3D continuo», «Balanceo en 3D», «Voltear como carta», «Cilindro», «Esfera» (y sus versiones quietas), «Ondulación radial», «Doblar» y «Bandera ondeando». Giran, enrollan u ondulan el cuadro de la capa (en una capa `ajuste`, de toda la escena). Se ajustan con `tune` (`ry` giro, `rx` inclinación, `cyl` y `sph` radio, `cylturn` y `sphturn` vuelta, `rip` ondulación, `bendy` doblar) y su fuerza se anima con `fuerza:<id>`.
- **Más efectos animados (339 en total):** además de los de cámara, 3D y anuncio, hay grupos «Cámara», «Impactos», «Zoom», «Giros», «Glitch», «Retro», «Luz», «Ondas», «Espejos», «Dibujo» y «Ambiente», cada uno con su propia curva. Los nuevos números ajustables son `kaleido` (caleidoscopio), `mirrorx`/`mirrory` (espejos), `blocks` (desplazamiento por bloques), `poster` (posterizado), `halftone` (semitono), `contour` (contorno), `tunnel` (túnel), `skew` (inclinar), `dither` (tramado), `vslice`/`vbands` (tiras verticales) y `polar` (coordenadas polares). Se ponen por nombre o con `{"efecto":"a-…"}` y su fuerza se anima con `fuerza:a-…`.
- **Máscara y efectos animados:** en textos, formas y piezas, `"mascara"` y `"animar":{"mascaraAncho":[[0,0],[1,1]]}` (en videos y fotos la máscara no se anima). `"animar":{"fuerza:a-…":[[0,0],[1,1]]}` anima la intensidad de un efecto que se mueve.
- **Materiales hechos:** `"material":"metal-oro"` (o `degradado-brasa`, `liquido`, `velo-negro`, `borde-cian`…; catálogo `materiales`).
- **Fondos de degradado:** una pieza `bg-g-<diseño>` (`bg-g-brasa`, `bg-g-cupula-azul`…) llena el cuadro; `colores` [fondo, principal, segundo], `velocidad` 0 lo deja fijo y `diseno` "puntos" le pone trama.
- **Recorridos hechos** para cualquier capa: `"trayecto":"r-in-left"` (catálogo `recorridos`).
- **Entrada, salida y bucle** (texto, forma y pieza): `"entrada":"grow|word|forward"` (efecto|unidad|orden; unidad char, word, line o all; orden forward, reverse, center, edges o random) o `{"efecto":"fade","por":"palabra","orden":"azar"}`; `"salida"` igual, `"bucle":"wave"`, `"tiempoAnim":0.8`. En una forma o una pieza actúan enteras. **Énfasis**: `"enfasis":"heartbeat"` (uno de los bucles, pero se hace una vez con el texto quieto), `"enfasisEn":1.5` (segundo en que empieza; sin decir, justo tras la entrada) y `"enfasisDura":1`. **Anclaje** (texto): `"anclaje":"abajoIzquierda"` (centro, arriba, abajo, izquierda, derecha y las cuatro esquinas): el punto alrededor del que giran y crecen. `"alineacion":"justificar"`. **Ajustes sencillos** (los mismos del editor de texto, valen para cualquier animación): `"ajustes":{"entrada":{"intensidad":1.5,"distancia":2,"retraso":0.3,"escalonado":0.05,"curva":"elastic-out","desenfoque":0.6}}` (también `salida`, `bucle` —con `repeticiones`— y `enfasis`; las curvas están en el catálogo `curvasDeMovimiento`; `peso` 100 a 900, `caso` minusculas o capitalizar). Catálogo `animaciones` (`efectos` dice cuáles se pueden pasar a números).
- **Animadores** (como en After Effects; texto, forma y pieza): `"animadores":["an-rise"]`, `[{"ajuste":"an-fade","modo":"salida"}]` o descritos: `[{"por":"letra","forma":"ola","fin":0.3,"y":-0.5,"color":"#ffd60a"}]`. `por`: letra, palabra, linea o todo; `orden`: adelante, atras, centro, bordes, azar (con `semilla`); `cuando`: selector (por dónde pasa), entrada, salida o sinParar (con `"repetir":{"velocidad":0.5,"retraso":1,"forma":"respira"}`). Lo que cambia: `x`, `y`, `escala`, `escalaX`, `escalaY`, `giro`, `opacidad`, `desenfoque`, `inclinacion`, `espaciado`, `barrido`, `asomar`, `color` (relleno) y `contorno`; el reparto: `inicio`, `fin`, `recorrido`, `suavizado`, `curvaDelReparto`; atado a entrada o salida: `reparto`, `curva` (frena, recta, sePasa, muelle, bota), `deGolpe`, `descifrar`, `opacidadAntes`. Cada número se anima con fotogramas clave: `"animar":{"recorrido1":[[0,-0.3],[1.5,1]],"estirarAncho2":[[0,1],[3,2]]}` (el número del final es el del animador, desde 1; nombres en el catálogo `propiedadesAnimables`). Para ver y cambiar número a número lo que la capa ya tiene puesto: `"animadores":[{"deEntrada":true},{"deBucle":true}]` (o `deSalida`); si esa animación usa fórmula propia, lo dice. Lista y palabras: catálogos `animacionesDeLetras` y `animadores`.
- **Enlazar capas:** `"sigue":"Nombre"` hace que se mueva, crezca y gire con esa capa (como el padre de After Effects). `"mascaraDeCapa":{"capa":"Nombre","invertir":false}` la recorta con otra forma, texto o pieza, que deja de verse sola. Se pueden nombrar capas de la misma lista.
- **Propiedades y colores que cambian:** `"propiedadClaves":{"desenfoque":[[0,0.03],[0.5,0]]}`, `"colorClaves":{"color":[[0,"#8c1f33"],[0.5,"#111012"]]}` (también `color2`, `resplandor`, `sombra`, `acento`).
- **Materiales** (textos y formas; sustituyen al color): `"material":{"tipo":"metal","acabado":"oro","relieve":0.015}`.
  - `metal`: acabados cromo, plata, oro, oro-rosa, cobre, grafito; `cepillado` y `grano` dan textura.
  - `cristal`: translúcido teñido (`color`, `color2`), con `desenfoque` de lo de debajo.
  - `liquido` (liquid glass): casi transparente, canto con luz que **tuerce lo que hay debajo** (`refraccion`, `relieve`).
  - `iridiscente`: fondo oscuro con colores que fluyen y canto encendido (`color`, `color2`, `color3`, `interior` 0 a 1).
  - `desenfocado`: solo el fondo borroso con un velo, sin borde (`color` blanco o negro, `interior` cuánto tiñe, `desenfoque`).
  - `borde`: oscuro por un lado, teñido hacia la luz y con un filo fino (`color`, `color2` del filo, `color3` del fondo).
  - `manchas`: manchas de color que se mueven (`color` base, `color2`, `color3`).
  - `degradado`: los degradados de luz (`diseno`: brasa, lima-iris, esmeralda, orquidea, capsula, horizonte, aurora-verde, cupula-azul…; catálogo `materiales`). `color` principal, `color2` segundo, `color3` fondo; `reflejos` es el brillo del canto (0 lo quita) y `cepillado` la trama de puntos. `"movimiento":0` lo deja fijo.
  - Degradados y orbes **siguen la forma**: envuelven cada letra y cada figura irregular (`adaptar` 0 a 1; en rectángulos y círculos viene en 0 porque la caja ya es la forma). También vale en `iridiscente` y `manchas`.
  - Todos: `reflejos`, `luz` (grados), `movimiento` (0 = quieto). Cambiar un ajuste deja los demás; `"material":null` lo quita.
  - **Animar el material:** `"materialClaves":{"relieve":[[0,0.005],[1,0.03]],"color":[[0,"#ff0000"],[1,"#00ff00"]]}`.
- **En videos y fotos** (y en la principal): `correccion` {exposicion, contraste, saturacion, temperatura, tinte, tono: -1 a 1}, `mascara` {forma, x, y, ancho, alto, giro, difuminado, invertir; ver «Máscaras»}, `croma` {color, tolerancia, suavidad, reflejo}, `recorte` [izq, arriba, der, abajo], `rellenar`, `velocidad`, `curvaDeVelocidad`, `fundidoEntrada`, `fundidoSalida`. Curvas de velocidad hechas (catálogo `curvasDeVelocidad`), con las rampas bruscas de los reels: `whipstop` (Latigazo y frenazo), `valley` (Valle), `doublehit` (Doble golpe) y `takeoff` (Despegue). Las propias admiten `curvatura` por tramo en `guardarCurva`.
- **Quitar el fondo de una persona y poner capas detrás de ella** (ver «Personas: quitar el fondo»): `"sinFondo":{"activo":true,"contraer":0,"suavizar":0,"plumado":0,"halo":0}` en un video o foto ya analizado, y `"detras": true` (o el nombre de la capa recortada) en un texto, forma, pieza, foto o video que debe pasar por detrás de la persona.
- **Máscaras** (videos, fotos, formas, textos y piezas): formas ellipse, rect, half, band, star, heart, **text** y **free**.
  - De texto, la imagen se ve solo dentro de las letras: `"mascara":{"texto":"VERANO","fuente":"impact","ancho":0.9,"alto":0.4}` (`\n` hace líneas).
  - Libre (pluma): `"mascara":{"puntos":[[-0.5,-0.5],[0.5,-0.2],[0,0.5]],"suave":true}`, puntos dentro de su caja.
  - Varias: `"mas":[{"forma":"ellipse","x":0.5,"y":0.5,"ancho":0.2,"alto":0.3,"modo":"subtract"}]` — `add` suma, `subtract` resta, `intersect` deja lo común. La animación (`mascaraAncho`…) mueve solo la primera.
- **En cualquier capa visible:** `fusion` (screen, multiply, …) y `animacion` {entrada, salida, durante, desenfoqueDeMovimiento}.
- **Pista principal:** `{"principal":2, "transicion":{"tipo":"fade","segundos":0.6}}`; también admite todo lo de video y foto, `desde`, `segundos` y `quitar`.
- **Fluidez:** lo que mueves con `claves`, `trayecto` o `sigue` ya lleva desenfoque de movimiento (`"desenfoqueDeClaves":false` lo quita). No dejes los cambios de pantalla en corte seco:
  - Entre clips de la principal, transiciones del grupo «Cámara»: `k-camleft`, `k-camright`, `k-camup`, `k-camdown`, `k-camzoom`, `k-camspin`, `k-camfish`, `k-camswirl`, `k-cambulge`, `k-camfocus`, `k-camiris`, `k-camsoft`, `k-camsoftdown`, y los del cambio de plano con estela: `k-camflashzoom` (zoom atrás con destello), `k-camslices` (barrido en franjas) y `k-camripple` (zoom con ondulación).
  - Entre escenas hechas con capas, una capa `ajuste` de medio segundo centrada en el cambio, en la pista más alta, con `"efectos":[{"efecto":"a-dolly","fuerza":1}]` y `"animar":{"fuerza:a-dolly":[[corte-0.25,0],[corte,1],[corte+0.25,0]]}` (o `a-moved` para un barrido de lado).
  - Hay 1.394 transiciones propias (1.442 con las de FFmpeg), cada una con su coreografía: grupos «Choques», «Zoom», «Giros», «Máscaras», «Luces», «Texturas», «Fluidos», «Cine» y «Especiales» (ids como `k-golpeIzq`, `k-cortinaLado`, `k-firmaMosaico`), además de las clásicas `k-cam…`, `k-zoom…`, `k-whip…` y las «Mil · …» con acabados. Todas empiezan y acaban con las dos imágenes en reposo.
  - Entradas y salidas de un clip (`animacion`): `cam-zoom`, `cam-pan`, `cam-tilt`, `cam-spin`, `cam-fish`, `cam-focus`.
- **Cambiar o quitar:** `{"editar":"Título","y":0.3}` o `{"editar":4,"quitar":true}`. Solo cambia lo que digas. `primecut_ver` con `capa` cuenta una capa con estas mismas palabras.

Ejemplo:

```json
[
  {"tipo":"forma","nombre":"Fondo","en":0,"hasta":3,"forma":"rect","ancho":0.82,"alto":1.02,"color":"#060305"},
  {"tipo":"texto","nombre":"Título","en":0.4,"hasta":3,"texto":"Hola","letra":0.08,"y":0.45,"negrita":true,"entrada":"fade-word",
   "claves":[{"en":0.4,"escala":0.8,"opacidad":0},{"en":0.7,"escala":1,"opacidad":1}],"curva":"frena"},
  {"tipo":"forma","nombre":"Portada","en":1,"hasta":3,"forma":"rect","ancho":0.3,"alto":0.36,"y":0.7,"esquinas":0.15,"foto":"muestra:lago-montana",
   "propiedades":{"sombra":{"color":"#00000066","suavidad":0.02,"y":0.03}}}
]
```

## Personas: quitar el fondo

La aplicación separa a una persona del fondo (pelo, manos y telas finas con transparencia suave, estable de un cuadro al siguiente), **sin internet y sin GPU**. Sirve para quitar fondos, para poner a la persona sobre otro y, lo más valioso, para que **un texto, una forma, una pieza o un fondo pase por detrás de ella**.

1. **Analiza una vez:** `primecut_quitar_fondo` con `accion: "quitar"` y `capa` o `principal` (en la consola: `fondo <proyecto> quitar --principal 1`). Lo hace la aplicación en segundo plano: **un video de 40 s a 30 cuadros tarda de 5 a 15 minutos** en un portátil normal (una foto, segundos). Con `accion: "analizar"` se analiza pero la imagen se ve entera (para solo usar «detrás»). El análisis queda junto al proyecto (carpeta «generados») y no se repite. `accion: "estado"` dice qué clips están analizados (y si el modelo está: `primecut_diagnostico`).
2. **Ajusta el borde** (sin volver a analizar): `ajustar` con `contraer` (−100 a 100: negativo come borde, positivo lo ensancha), `suavizar` (redondea), `plumado` (difumina) y `halo` (limpia el color del fondo que se cuela en el pelo). `ponerFondo` vuelve a ver el fondo original y `descartar` borra el análisis. También con `primecut_capas`: `{"principal":1,"sinFondo":{"contraer":15,"halo":60}}`.
3. **Detrás de la persona:** en la capa que debe pasar por detrás, `"detras": true` (toda la persona recortada que haya debajo en ese momento) o `"detras": "Nombre"` (solo esa capa). Ejemplo: video con la persona en la principal, analizado, y `{"tipo":"texto","texto":"HOLA","letra":0.2,"en":1,"hasta":5,"detras":true}`: el texto sale por detrás de ella y se ve entero donde ella no está. Funciona con varias capas, y con el movimiento, el zoom y las claves del clip. Un fondo o un video puesto encima del de la persona también puede ir `detras`.
4. **Mira el resultado** con `primecut_ver_cuadros` en varios segundos, sobre todo en las manos que se mueven y el pelo; si hay un borde de color claro, sube `halo`; si come pelo, baja `contraer`. `primecut_revisar` avisa si una capa pone «detras» y no hay nadie analizado debajo, o si el clip cambió (p. ej. se estabilizó) y el recorte ya no vale.
5. **Qué queda mal, dilo:** una persona muy pequeña en el cuadro (de cuerpo entero y lejos) sale con el borde más basto; la sombra que cae al suelo a veces se incluye; pelo muy fino sobre un fondo del mismo color pierde hebras; manos muy rápidas dejan un borde un poco borroso; un video de fotogramas variables (de móvil) puede ir un cuadro desfasado. Es para personas, no para cualquier objeto.

## La biblioteca de los proyectos

Todo lo de cada proyecto listo se puede reutilizar (catálogo `que: "biblioteca"`):

- **Elementos y fondos:** `{"elemento":"prism-ventana","en":2}` pone todas sus capas; luego se cambian con `editar` por su nombre.
- **Estilos de texto:** `{"estiloDeProyecto":"…","texto":"Hola","en":0,"hasta":3}`.
- **Estilos de dos textos** (carteles, pósteres, neón…; quietos o con `"animado":true`): `{"estiloDeDosTextos":"neon-berlin","texto":"Roma","segundoTexto":"Tipografía popular","en":0,"hasta":3}`. Salen dos capas, «Nombre: título» y «Nombre: texto», que luego se editan por su nombre. Están en el catálogo `biblioteca`.
- **De una imagen de referencia a un diseño**: `primecut_referencia {imagen}` lee la imagen y devuelve la paleta, el fondo, el acento, dónde está la luz y el degradado de la biblioteca que más se le parece, con su `material` listo para una capa; con `"guardar":"Mi degradado"` lo deja en tu biblioteca. La tipografía se recrea mirando la imagen y buscando en el catálogo `fuentes`.
- **Biblioteca propia** (sin tocar el código): `primecut_biblioteca` guarda, en UN archivo JSON (versión 2) que se exporta e importa, materiales y acabados (`guardarMaterial`, `guardarAcabado`), estilos de texto con su modo de fusión (`guardarEstiloDeTexto`, se pide con `estiloDeProyecto`), estilos de varios textos (`guardarEstiloDeTextos`), **elementos y transiciones** (`guardarElemento`, `guardarTransicion {nombre, proyecto, capas}`: sus capas de texto, forma, pieza y ajuste; se ponen con `{"elemento":"mi-…","en":segundo}`), movimientos de entrada (`guardarMovimiento`, salen como `trayecto`), efectos (`guardarEfecto`), preajustes de clip (`guardarPreajuste`), curvas de velocidad (`guardarCurva {nombre, puntos}`, se piden con `curvaDeVelocidad: "mi-…"`), **efectos nuevos sin código** (`guardarEfectoNuevo {nombre, parametros}`: cada número del efecto con una fórmula en `t` y `a`, p. ej. `{"zoom":"1 + 0.3 * a * beat(t, 0.7, 5)"}`; los números y funciones están en el catálogo `numerosDeEfecto`; vale en la vista previa y la exportación como los de fábrica y se pone con `{"efecto":"a-mi-…"}`), **fotos propias** (`guardarImagen {nombre, archivo}`, se piden con `foto: "mi-img:…"` y viajan dentro del archivo) y **plantillas** (`guardarPlantilla {nombre, proyecto}`: el proyecto entero con lo dibujado, sus fotos y sus **videos y sonidos**, que se copian a la carpeta `medios` de la biblioteca; sale en `primecut_plantillas` y `primecut_desde_plantilla` lo monta entero, con tracks, formato y medios). `guardarMedio {nombre, archivo}` guarda un video, sonido o foto suelto. `exportar {archivo}` deja todo para pasarlo: con `.zip` (o `.primecutlib`) sale un **paquete** con `biblioteca.json` y `medios/` con los videos, sonidos y fotos (un zip normal, se abre con cualquier programa); con `.json`, solo la biblioteca (avisa de lo que no lleva). `importar {archivo}` suma el de otra persona o IA, `.json` o `.zip` (extrae sus medios a la carpeta `medios`, solo archivos planos de ahí); `listar` y `quitar` la gestionan. Sale en los catálogos y, con la aplicación abierta y Agentes encendido, en Texto, Materiales, Animaciones y Proyectos (su biblioteca; las plantillas, las primeras de la lista). Lo que entra por fuera se revisa: sin fotos, videos ni rutas de tu equipo. Viaja todo: textos, elementos, transiciones, efectos (incluidos los nuevos con fórmulas), curvas, fotos, videos, sonidos y plantillas. La aplicación lee el JSON y el paquete (sin copiar sus videos: eso lo hace `primecut_biblioteca importar`, que le dice dónde están) y abre una plantilla con medios desde Proyectos. Lo único que sigue siendo código es un efecto que necesite un dibujo nuevo en el sombreador (`ampliar.md`): casi todo lo demás se arma con fórmulas sobre los números que ya mueve el motor.
- **Acabados y movimientos:** salen en `materiales` y `recorridos` (grupo «De proyectos») y se usan con `material` y `trayecto`.

**Al recrear un video:** los textos que en el original pasan por detrás de la persona se nombran «Detrás: palabra» (capas normales por ahora; cuando la aplicación recorte a la persona basta pasarlas a «detrás de la persona»). Nombra las capas «Grupo: parte» (`Tarjeta 1: fondo`, `Tarjeta 1: texto`). Así cada grupo entra solo en la biblioteca como elemento. Lo que la aplicación no pueda hacer (un material, una animación, un tipo de partícula) se añade como pieza reutilizable, no pegado a ese video.

## Partículas

El **emisor** `fx-emitter` (grupo «Motion»): `diseno` `chispas`, `fuente`, `nieve`, `burbujas` u `orbita`; `valor` es la cantidad de motas (10 a 500) y `colores` [primero, segundo]. Transparente: ponlo sobre un fondo. Para que el movimiento no pare, déjalo toda la escena.

La pieza `tx-swarm` (grupo «Efectos de texto») forma el `texto` con motas: `diseno` `formar`, `deshacer` o `nube`; `colores` [primero, segundo]; `velocidad`.

## Botones animados

El grupo **«Botones»** del catálogo: píldora con halo (`btn-generate`), barra que se abre (`btn-tabs`), mancha que pasa (`btn-blob`), borde degradado (`btn-outline`), aurora (`btn-aurora`), borde arcoíris (`btn-rainbow`), luces suaves (`btn-embers`), nebulosa (`btn-nebula`), neón (`btn-neon`), luz en el centro (`btn-core`), relleno que sube (`btn-liquid`), con clic (`btn-click`), descarga (`btn-download`), interruptor (`btn-switch`) y redondos (`btn-round`). Van como capas `pieza`:

- `texto`, `colores` [principal, segundo, texto].
- `icono` (nombre de Lucide en inglés, `punto`, o `none` para quitarlo), `ladoDelIcono` (izquierda, derecha) y `movimientoDelIcono` (quieto, desliza, vuela, rebota, gira, late, sacude).
- En `btn-tabs` y `btn-round`, `segundoTexto` es una línea «icono|texto» por botón y `cada` los segundos entre cambios.

## Elementos con brillo y cristal

El grupo **«Luz y cristal»** del catálogo trae etiquetas de estado (`ui-status`), botones (`ui-button`, `ui-pill`, `ui-create`, `ui-pearl`), buscador (`ui-search`), caja de preguntar (`ui-ask`), tarjeta de métrica (`ui-metric`), acceso (`ui-login`), reproductor (`ui-music`) y barra y controles liquid glass (`ui-nav`, `ui-controls`). Sus fondos: `bg-liquidblue`, `bg-tealglow`, `bg-beams`, `bg-horizon`, `bg-dotgrid`, `bg-navyglow`. El cristal desenfoca y tuerce lo que tenga debajo: pon siempre algo detrás.

Para hacer la promo de un producto lee además la skill `promo-primecut` (`agent/skills/promo-primecut/SKILL.md`).

## Montar un video desde cero

1. Aclara solo lo que cambie el resultado: formato, duración, textos, logo y fotos. Lo demás decídelo tú.
2. Mira primero `primecut_plantillas`. Si una sirve, parte de ella y cambia textos y logo. `tpl-lanzamiento` (vertical), `tpl-botones` (4:5) y `tpl-producto` (apaisado) vienen en capas con degradados y botones.
3. Si no, busca piezas en el catálogo o monta capas propias. No inventes tipos, estilos, formas ni filtros.
4. Antes de rellenar una pieza, pide `primecut_pieza`: dice qué es cada línea de `segundoTexto` y en qué orden van los colores.
5. Deja 2 a 4 segundos por escena para que se lea.
6. Mira el resultado con `primecut_ver_cuadros` y corrige.

## Lo que hace la aplicación (`primecut_acciones`)

La aplicación se abre fuera de la pantalla, hace las acciones en orden con las mismas funciones que sus botones y guarda el proyecto. Si una falla, no se guarda nada; la versión anterior queda en `<proyecto>.antes`. `capa` es un número de `primecut_ver` o su nombre; `principal`, el número de clip de la pista principal (la numeración vale para el momento de cada acción).

```json
[
  {"accion":"quitarSilencios","minimo":0.5},
  {"accion":"subtitulos","idioma":"es","estilo":"sub-one","color":"#c6f432"},
  {"accion":"estabilizar","principal":1,"suavizado":30},
  {"accion":"exportar","preajuste":"reels","nombre":"Final"}
]
```

| Para | Acciones |
|---|---|
| Saber qué se dice (tú no oyes) | `transcribir` |
| Subtítulos | `subtitulos`, `ponerSubtitulos` (`lineas` o `srt`), `leerSubtitulos`, `guardarSubtitulos` |
| Cortar | `quitarSilencios`, `quitarPalabras` (muletillas, pausas), `cortar`, `recortarInicio`, `recortarFinal`, `borrarTramo`, `borrar`, `duplicar` |
| Voz y sonido | `voces`, `narrar`, `quitarRuido`, `igualarVolumen`, `sonido`, `bajarMusica`, `separarAudio`, `marcarRitmo` |
| Imagen | `estabilizar`, `invertir`, `congelar`, `seguirObjeto`, `reencuadrarVertical`, `pantallaDividida`, `quitarFondo` (mejor con `primecut_quitar_fondo`) |
| Organizar | `compuesto`, `deshacerCompuesto`, `agrupar`, `sincronizarAudio`, `camara`, `pista` |
| Sacar el video | `exportar` (o `primecut_exportar`) |

- Los datos de cada una están en la descripción de `primecut_acciones`.
- Subtítulos y `transcribir` necesitan el modelo de voz: si falta, pide a la persona que lo descargue en Texto → Subtítulos.
- Tardan: transcribir, cerca del doble de lo que dura el video.
- **Exporta solo cuando te lo pidan.** Nunca sobrescribe: numera.
- Lo que crea la aplicación (voz, video al revés, fotos congeladas) queda en `generados`, junto al proyecto. No borres esa carpeta.

## Cosas que conviene saber

- **Dentro de un compuesto:** `primecut_ver` y `primecut_capas` admiten `dentro` (número o nombre de su capa, o `principal:N`): se ven y se cambian sus capas como en un proyecto, con sus propios números. En `primecut_ver` salen marcados con `compuesto`. En la consola: `--dentro 3`.
- **Capas:** se numeran por segundo de entrada. La numeración cambia al añadir, mover o quitar: usa nombres o vuelve a mirar.
- **Pistas:** un número mayor queda por encima; sin `pista`, cada capa nueva queda sobre las que coinciden con ella. Las negativas son de sonido.
- **Sonido de las piezas:** `primecut_agregar_pieza` pone su sonido si la persona lo tiene en `Documentos\Prime Cut Pro\Sonidos`. `primecut_capas` no añade sonidos solos.
- **Rutas:** completas, para videos, fotos y logos. Junto al `.primecut` queda la imagen de fondo y, en `revision`, las hojas que pidas.
- **Ver cuadros:** abre la aplicación fuera de la pantalla unos segundos. Máximo 40 cuadros cada vez.
- **Abrir:** cada vez que se abre, la aplicación copia el proyecto a «Tus proyectos». Los cambios hechos allí no vuelven a tu archivo: búscalo con `primecut_proyectos` y sigue sobre ese.

## Lo que no se puede desde aquí

- Oír el audio (sí puedes leer lo que se dice con `transcribir`).
- Recortar objetos que no son personas del fondo (las personas sí: ver «Personas: quitar el fondo»), objetos 3D con volumen (hay capas en 3D con profundidad y cámara, pero los materiales son un relieve sobre la silueta, no un objeto 3D), o efectos que la aplicación no tiene. Dilo en vez de aproximarlo en silencio. Con acceso al código (`ui/src`) se pueden añadir, y es otra tarea.
- Grabar con el micrófono, crear sonidos nuevos con ElevenLabs, descargar el modelo de voz y cambiar las preferencias: lo hace la persona.
- Manejar la ventana si la persona no lo ha encendido en Configuración → Agentes.
- No sobrescribas un proyecto existente sin que lo pidan.
