# Recrear un video: detalle y método

## Recrear un video de referencia

**Al empezar, lee SOLO `primecut_guia` con `tema: "recrear"`** (`agent/skills/primecut/recrear.md`): el recorrido corto, las unidades, las trampas y lo prohibido. Las demás guías se consultan cuando hagan falta.

**Nada de recortes, capturas ni fotogramas del video de referencia** como imágenes, logos, interfaces ni texturas: todo se reconstruye con textos, formas, piezas, materiales y fotos del catálogo para que se pueda editar. Si el catálogo no tiene una pieza, **créala** con `primecut_crear_pieza` (guía `crear`): un guion corto que se guarda en el proyecto, se edita y se exporta igual. `FALTA: …` queda solo para lo que ni así se puede (deformar el video de debajo, generar sonido…). Antes de fabricar una textura, busca la pieza con `primecut_muestrario`.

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

**Consúltalos cuando algo salga raro:** `primecut_guia` con `tema: "lecciones"` (consola: `guia --tema lecciones`). Otros temas: `piezas` (el catálogo de motion graphics por grupos, con su letra de fábrica), `formato` (cómo es un archivo `.primecut`) y `problemas`. Trae un **prompt maestro** para pegar al empezar y la lista de fallos reales con su arreglo: dónde va el texto respecto a la persona (grande detrás, en lo alto de la cabeza y los hombros; pequeño delante, bajo la barbilla, nunca sobre la cara), cómo medir colores, degradados y tipografías en vez de suponerlos, audio y texto de la toma, unidades que hacen que los textos se pisen, quitar fondo, exportar sin quedarse sin disco ni esperar una hora, rutas del proyecto, fusiones de git y pruebas de la aplicación.

### Calidad: los estándares

Que un video salga como nuestras plantillas depende de tiempos, entradas y composición concretos. Están con números en `agent/skills/primecut/estandares.md` (por MCP: `primecut_guia` con `tema: "estandares"`): **consúltalos al montar** y, mejor aún, **abre una plantilla** con `primecut_desde_plantilla` y mira sus capas con `primecut_ver` y `capa`: te las cuenta con las mismas palabras que usas tú.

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

## Pantalla grabada (un portátil o un móvil filmados)

Si `primecut_analizar_video` o el borrador traen `pantallaGrabada`, todo pasa dentro de su `zona` y los cortes que cuentan son `cortesDentro`. El borrador ya monta el decorado quieto (`Fondo 1` y los `Decorado N`) y una `Pantalla N` por escena: **no lo rehagas**. Trabaja escena a escena DENTRO de la zona, encima de su `Pantalla N`: fotos del catálogo, piezas o piezas propias (`foto`, `linea`), con su entrada animada como en el video. Mira de cerca con el `recorte` en `primecut_cuadros_video` y `primecut_comparar`.
