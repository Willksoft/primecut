# Exportar, proyectos por script y motion graphics

## 6. Exportar

- **La exportación con el motor es lenta con muchas capas animadas**: cada capa se procesa aparte a unos **4 cuadros por segundo**. Un video de 41 s con ≈ 150 capas tardaba más de 25 minutos sin terminar. `primecut_estimar` **se queda muy corto** en esos casos (decía 95 a 252 s).
- **Ruta rápida**: con **tres o más capas de gráficos** (también con videos debajo) la interfaz compone cada cuadro con el código del visor y el motor solo codifica: ese video, **1 min 49 s**; un tramo marcado también. Va sola; si falla avisa y sigue con el motor. Con tablas de color `.cube`, GIF, otra forma de cuadro o cola, sigue el motor.
- Para medir una exportación lenta: variable `PRIMECUT_TRACE=<ruta>` apunta cada llamada a ffmpeg con su duración.
- **Disco**: los intermedios sin pérdida de los planos de video (gbrap) ocupan **varios GB**: con 2,5 GB libres falló (`No space left on device`) tras 12 minutos. Mira el espacio **antes** (`df -h`) y exporta a 720×1280 si el original es de 720.
- **No cortes una exportación a medias**: deja en la carpeta de salida un `.primecut-<id>` de **gigas** (2,7 GB la primera vez). Bórralo tú si ya no sirve.
- `--carpeta` relativa se resuelve **desde la carpeta del proyecto**, no desde donde ejecutas (una vez la salida acabó dentro de una carpeta con el mismo nombre). Usa siempre rutas absolutas.
- Pasa `--minutos` generoso (por defecto se agota). Si pide «No se exportó. Falta <archivo>», la ruta del medio apunta a algo que ya no existe: mira `media` en el `.primecut`.
- Mira cuadros **del archivo exportado** (hoja de contactos con FFmpeg) y mide su audio antes de darlo por bueno.
- **Si te quedas sin disco**, borra solo lo tuyo (intermedios y cachés que se regeneran), nunca datos de la persona; ojo: borrar archivos enlazados con otros no libera espacio.

## 7. Proyectos generados por script

- Para un video con muchas capas, un **script** que arme la lista de capas y las aplique con `primecut_capas` es mejor que editar a mano: se rehace con un cambio. Crea el proyecto con `nuevo` + `ajustes` (`fps`) y aplica las capas con `capas`.
- `capas --reemplazar` **no limpia la lista `media`**: acumula entradas viejas (rutas de copias de trabajo ya borradas). Para un proyecto limpio, bórralo y créalo de nuevo.
- El análisis del recorte deja una copia de seguridad `.primecut.antes` junto al proyecto: no hace falta guardarla.
- **El video de la persona puede traer cortes propios**: búscalos antes de elegir `desde`, o se cuela la toma anterior.
- Fotos de ejemplo `muestra:` / `cara:` (catálogo `fotos`) donde el original tenga fotos de personas; di cuáles sustituyes. Marcas y nombres ajenos, genéricos.

## Motion graphics (piezas, textos animados, interfaces; con o sin video)

Todo lo anterior vale también cuando **no hay una persona ni una toma**: un video de pura animación se recrea con las mismas reglas (medir a 10 cuadros por segundo o más, comparar cuadros reales, decir lo que quedó distinto). Lo propio de los motion graphics:

- **Las tipografías también se replican.** En un texto suelto, `fuente` en la capa `texto`. En una **pieza** (`tx-*`, botones, tarjetas, notificaciones…) la letra de todos sus textos se fija con `fuente` en la capa `pieza` (`web:…`, del catálogo o `sys:`; vacío = la de la pieza). Cada pieza del catálogo trae su letra de fábrica: si el original usa otra, cámbiala; si no sabes cuál es, identifícala con `comparar-fuentes.py` (sección «Tipografías»). `primecut_ver` con `capa` te dice la `fuente` que tiene.
- **Mide cada gesto cuadro a cuadro**: posición, tamaño, giro y opacidad en cada cuadro de la entrada. Con esos números saca la curva: pasa la posición a avance de 0 a 1 y compárala con las del catálogo (`primecut_catalogo` con `que: "curvas"`; las habituales: entra frenando `[0.16,1,0.3,1]`, sale acelerando, lo que rebota se pasa `[0.34,1.56,0.64,1]`). Casi nada es lineal. Escalona las entradas de 0,05 a 0,15 s.
- **Prefiere los animadores a trocear a mano**: «cada letra, palabra o línea» se hace con `animadores` (unidad, orden, entrada o salida atadas, bucles), no con una capa por letra.
- **Capas sueltas y con nombre «Grupo: parte»** (formas y textos, no piezas empaquetadas cuando se pueda): así cada grupo entra solo en la biblioteca, que es lo que se pide de todo proyecto. Piezas solo para lo que no se dibuja con formas (motas, iconos, partículas, botones animados).
- **Cristal**: para paneles de cristal usa `material` (`cristal` o `desenfocado`); `relleno: 'cristal'` en una forma casi no pinta con poco alfa.
- **Cristal líquido**: también desenfoca lo que hay detrás (1,8 % del alto de fábrica; en proyectos guardados con el valor de antes, 0,4 %, se sube solo). Si quieres menos, baja «Desenfoque de lo de debajo» en el material; a 0 es un plástico transparente y no parece cristal.
- **Fluidez**: desenfoque de movimiento en lo que se mueve y una transición (capa de ajuste) en cada cambio de pantalla; si el original corta en seco, corta en seco.
- **Cada escena termina donde empieza la siguiente** (caben 64 capas a la vez) y las capas hijas (`sigue`) empiezan con el padre.
- **Lo que no se puede copiar**: fotos y renders 3D que no están en el catálogo (se sustituyen por `muestra:`/`cara:` o formas), mosaicos de puntos de mano o casa, códigos QR legibles, cursiva dibujada. Dilo al principio. Con eso, la fidelidad medida de los videos recreados fue de 0,4 a 0,8 (SSIM): lo más alto, texto sobre fondo liso.
- **Recreas el video, no el logo ni el nombre**: marcas y nombres de personas ajenos, genéricos, salvo uso propio con los archivos que dé la persona.

## 8. Cómo trabajar con la persona

- Hazlo **entero** y a la primera: cada parte y cada cantidad que pidió. Lo que no se pueda, al principio.
- Escucha lo que **señala**: «los textos de colores tienen un filtro» era una pista, y se midió antes de contestar. Si no encuentras lo que ve, dilo y ofrece probar.
- Si pidió **no usar subagentes**, hazlo tú. Si los usas, **comprueba tú** lo que entregan (se les escaparon el esquema de una herramienta y rutas absolutas).
- **No exportes** salvo que lo pida, y no publiques ni compartas nada sin que lo pida.
- Responde en español, corto, con lo hecho, lo no verificado y **una** pregunta si hace falta algo.

## Recrear reels de Instagram sin personas (tools/instagram)

- Cada reel tiene su generador `tools/instagram/<código>.mjs` (usa `lib.mjs`): estilos de texto con letra, color, degradado, fusión y entrada; eventos `txt(...)` con tiempos medidos a 10+ cuadros por segundo; y `transicion(...)` para los cambios de plano (capa de ajuste «Transición X: efecto» más un velo opcional).
- Se guarda como proyecto listo en `ui/src/model/instagram/<código>.json|.ts` y se registra en `index.ts` (el más nuevo primero). La biblioteca saca de ahí, sola, los textos (con su modo de fusión), las transiciones, los fondos y las animaciones.
- Las capas llamadas «Guía: …» no pasan a la biblioteca; las de «Transición …» van a la categoría Transiciones.
- Tamaños: `tf: 1.5` y ajustar cada texto comparando anchos con el original. El OCR de Windows falla con letras con estilo: transcribe a mano desde las hojas de cuadros.
- Las personas se omiten y los fondos son degradados de color, no la grabación.
- Lo que sale de un reel (textos con fusión, transiciones, elementos) se puede guardar también como biblioteca propia (`primecut_biblioteca`: `guardarTransicion`, `guardarElemento`, `guardarEstiloDeTexto`…), sin registrar nada en el código, y pasarlo con `exportar` / `importar`. Si el reel trae un efecto de cámara o de luz que no está, se puede definir como **efecto nuevo con fórmulas** (`guardarEfectoNuevo`) sobre los números del motor (`numerosDeEfecto`) en vez de pedir código; las fotos de la plantilla viajan como `mi-img:…` y los videos y sonidos, en el paquete `.zip` (`exportar` a un archivo `.zip`).
