# Lecciones: errores que ya se cometieron y cómo evitarlos

Aquí están los fallos reales de montar, recrear y exportar videos con Prime Cut Pro, cada uno con lo que lo causó y lo que funciona. Léelo **antes de empezar** un video de referencia, y vuelve a mirar la sección que toque cuando algo salga raro. Los números son medidas de verdad (portátil de 4 núcleos, sin GPU), no suposiciones.

## Prompt maestro (pégalo al empezar un trabajo)

> Vas a recrear o montar un video con Prime Cut Pro (`primecut_*` o la consola `primecut.mjs`). Antes de tocar nada lee `primecut_guia` (método y unidades), `estandares`, **`lecciones`** y, según el caso, `piezas` (el catálogo de motion graphics) y `formato` (cómo es un archivo `.primecut`). Reglas:
>
> 1. **Mide, no supongas.** Cuadros a 10 por segundo como mínimo y, en cada entrada de texto, cambio de plano o transición, cada cuadro seguido (24 o 30 por segundo). Colores con píxeles reales, no a ojo; tipografías comparando medidas (grosor del trazo / altura) y formas, no por fama.
> 2. **Recrea lo que pidió la persona, entero**: sus textos, su audio (el de la toma si usa otra toma; el del ejemplo si recrea el ejemplo), con los efectos, transiciones y piezas del ejemplo. Si algo no se puede, dilo al principio.
> 3. **Mira dónde está la persona antes de colocar texto.** Mídelo con el recorte (`primecut_quitar_fondo`) y calcula alturas por plano. Palabras grandes **detrás** (`detras: true`) con la base en lo alto de la cabeza y los hombros; palabras pequeñas **delante**, bajo la barbilla, **nunca sobre la cara**; paneles y tarjetas pegados encima de la cabeza.
> 4. **Comprueba cada cambio con cuadros reales** (`primecut_ver_cuadros` / `comparar`) a un ancho que se lea (≥ 300 px) en los momentos justos y en mitad de cada gesto. Busca: algo sobre la cara, textos que se pisan, textos cortados, nada alineado.
> 5. **Exporta solo si te lo piden**, con rutas absolutas, con disco libre de sobra (≥ 3 veces el tamaño de un intermedio) y sin cortar la exportación a medias. Mira cuadros **del archivo exportado**, no solo del proyecto.
> 6. **Di la verdad**: qué quedó distinto, qué no pudiste comprobar (el sonido no se oye; que suene a tiempo solo se comprueba midiendo). No digas «verificado» de algo que no miraste.
> 7. **Replica siempre las tipografías del video**: cada texto lleva una fuente elegida con medidas (no la de por defecto). Usa `comparar-fuentes.py` y la sección «Tipografías» de `lecciones`; di cuáles son exactas y cuáles aproximadas.
> 8. Habla en el idioma de la persona (la aplicación está en español). Si pidió que no uses subagentes, no los uses.

## 1. Medir el video de referencia

| Error | Qué pasó | Qué hacer |
|---|---|---|
| Medir a 4 cuadros por segundo | Se perdieron entradas, cambios y gestos que duran 2 o 3 cuadros | 10 por segundo en todo el video y cuadro a cuadro en cada gesto (`primecut_cuadros_video` con `cada` = un cuadro). |
| Suponer que el color rosa «tiene un modo de fusión» | Se cambió el fondo y el rosa no cambió: era un degradado opaco | Para saber si es mezcla u opaco, mide el color de las letras sobre fondos muy distintos (cielo claro, árbol oscuro) **en el mismo cuadro**. Si no cambia, es opaco. Mide también arriba y abajo de la letra: el degradado real iba de rosa empolvado arriba (#ddb5bb) a casi blanco abajo (#f3e0e6); el agente lo había puesto **al revés** y más saturado. |
| Elegir la tipografía a ojo | «Cursiva» era un didone **recto inclinado**, no una cursiva dibujada | Recorta la palabra a tamaño real, compara con candidatas renderizadas, y mide el grosor del trazo respecto a la altura de la «I» (Playfair Display 700 = 0,225, igual que el ejemplo). Fíjate en los pies planos en «n», «p», «i» y en que las «f» no bajan de la línea: es señal de recto inclinado. Dilo si no puedes asegurar la tipografía exacta. |
| Fiarse de `primecut_fidelidad` (SSIM) | Con otra persona y otro lugar da 0,3: no dice nada de lo bueno del montaje | Úsalo para posiciones y tiempos; mide en RGB (en luminancia salía 0,88 donde RGB daba 0,63). Lo que manda es mirar y comparar. |

Medir dónde está la persona en una toma (con el recorte ya hecho; `generados/…fondo….mp4`):

```python
import subprocess, numpy as np, glob
m = glob.glob('generados/*fondo*.mp4')[0]; w, h = 72, 128
raw = subprocess.run(["ffmpeg","-v","error","-i",m,"-vf",f"scale={w}:{h},format=gray","-f","rawvideo","-"],capture_output=True).stdout
a = np.frombuffer(raw, dtype=np.uint8).reshape(-1, h, w)
for i in range(0, len(a), 12):
    ys, xs = np.where(a[i] > 128)
    print(i/24, ys.min()/h, ys.max()/h, xs.min()/w, xs.max()/w)   # arriba, abajo, izquierda, derecha
```

(En Windows con Git Bash, Python no ve `/tmp`: usa rutas de Windows o `cygpath -w`.)

## Tipografías: replicarlas siempre

Cada texto del video de referencia tiene que salir con **su tipografía** (o la más parecida, dicho con claridad). Nunca dejes la de por defecto «porque no sé cuál es». Método que funciona:

1. **Saca el texto limpio**: un cuadro donde la palabra esté **entera, quieta y grande** (no a mitad de la entrada con desenfoque) y recórtalo ajustado (`ffmpeg -ss <s> -i video -frames:v 1 -vf "crop=ancho:alto:x:y" recorte.png`). Si el texto va sobre un fondo muy cargado, busca otro momento.
2. **Mide el color de las letras** (varios píxeles, sobre fondos distintos) y pásalo a la utilidad.
3. **Compara con candidatas**: `python comparar-fuentes.py recorte.png "Texto" --color "#e4babd" --fuentes playfair-display dm-serif-display bodoni-moda poppins` (está en la carpeta `utilidades` junto a la consola; hace falta Python con Pillow y numpy y, la primera vez, internet para bajar las letras de Google Fonts; sin Python, compara a ojo con `primecut_comparar` siguiendo los demás pasos). Da, por cada forma, el parecido, la inclinación probada y el **grosor del trazo** (grosor de la «I» ÷ su altura), y deja una hoja con tu recorte, la máscara que dedujo y las mejores. El parecido es **orientativo** (con ruido sobrestima el peso); **mira la hoja**.
4. **Decide el peso con el grosor**: mide lo mismo en el ejemplo (ancho de un tallo a media altura ÷ altura de la mayúscula) y elige el peso cuyo número coincida (Playfair Display: 400 = 0,13 · 700 = 0,225 · 900 = 0,29; el ejemplo daba 0,225 → 700).
5. **Mira si es cursiva de verdad o un recto inclinado**: pies planos en «n», «p», «i» y «f» que no bajan de la línea = recto inclinado. La aplicación solo **inclina** (`cursiva: true`); no tiene la cursiva dibujada: usa la familia recta y `cursiva`, y dilo si el original era una cursiva dibujada.
6. **Pon la fuente en el proyecto**: las de la aplicación salen de `primecut_catalogo` con `que: "fuentes"`; las de Google Fonts se pasan como `web:<familia>:latin:<pesos>:<Nombre>` (p. ej. `web:playfair-display:latin:400-700:Playfair Display`). `sys:<nombre>` solo existe en este equipo: no la uses en nada que se comparta.
7. **Comprueba en pantalla** con `primecut_comparar` en el mismo instante (anchura, remates, inclinación) y ajusta `letra`.
8. **Déjalo escrito**: en el `LEEME` del proyecto, qué fuente se usó para qué y si es exacta o aproximada (y por qué), para que quien siga la repita sin medir otra vez.

Equivalencias habituales cuando el original usa una tipografía de pago o del sistema (aproximadas: confirma con la hoja):

| Si el original parece… | Prueba |
|---|---|
| SF Pro, Helvetica Neue, Segoe UI | Inter |
| Gilroy, Circular, Proxima Nova | Poppins, Montserrat, DM Sans |
| Futura | Jost |
| Avenir | Nunito Sans |
| Didot, Bodoni | Bodoni Moda, Playfair Display |
| Playfair y similares | Playfair Display (la aplicación solo inclina: `cursiva`) |
| Serif de titular con trazo muy marcado | DM Serif Display, Abril Fatface, Gloock |
| Serif editorial fino | Instrument Serif, Cormorant |
| Mono de código | JetBrains Mono, IBM Plex Mono |

Candidatas habituales: didones (Playfair Display, DM Serif Display, Bodoni Moda, Abril Fatface, Gloock, Instrument Serif), geométricas (Poppins, Montserrat, DM Sans, Inter) y de pantalla (Inter, SF Pro → Inter). En la prueba con «Luxury» del ejemplo la utilidad dio Playfair Display con inclinación 0,2–0,3 (correcto) pero con peso 900: con un recorte ruidoso el parecido sobrestima el peso, y el grosor (0,29 frente a 0,225 medido) lo corrigió a 700.

## 2. Dónde va cada texto respecto a la persona

Es lo que más se falló. Como en el ejemplo:

- **Palabras grandes: detrás de la persona** (`detras: true`, capa «Detrás: …»), con su **base en lo alto de la cabeza y los hombros**; ella las tapa en parte («Luxury», «different», «Effort», «Clients»).
- **Palabras pequeñas: delante**, una a una, **bajo la barbilla** (cuello y pecho; «comes», «to me», «same»). **Nunca sobre la cara.** Blanco sobre camisa blanca se lee solo con sombra suave: no te pases de pequeño.
- **Paneles y tarjetas: encima de la cabeza**, casi tocándola, no sobre la cara ni el cuerpo. Una tarjeta de Instagram solo sale si lo que dice la persona la pide.
- **Calcula las alturas por plano**, no a ojo: con la persona medida (cabeza arriba, barbilla, hombros) y la transformación de cada plano (`poner` = dónde cae la cara de la toma). Para la toma de la agente: plano general (cara en 0,33): grande 0,28 · detrás pequeño 0,315 · delante 0,435; plano medio (cara en 0,42): grande 0,355 · detrás pequeño 0,385 · delante 0,555.
- **Lo que se queda tapado a medias se tiene que seguir leyendo.** Si la cabeza se come la palabra clave entera, muévela al hombro (derecha o izquierda) o súbela un poco; no la dejes en la frente. El rosa pálido sobre cielo azul pálido no se ve: sube el tono (el ejemplo tiene fondos oscuros).
- **Un texto que cruza un cambio de plano** se mueve con las claves **escondido bajo el efecto del corte** (la cabeza cambia de altura de un plano a otro).
- **Un plano muy cerrado** (zoom ≥ 2) deja a la persona enorme: los textos «detrás» quedan casi tapados. Usa planos generales o medios (1,0 a 1,7) para los textos grandes.

Errores que salieron: palabras en el cielo, lejos de la cabeza (no daban el efecto de estar detrás); paneles sobre la cara en los planos cerrados; textos en el centro de la imagen sobre el pecho blanco, ilegibles.

## 3. Audio y texto: de dónde salen

- «Usa **el propio audio** del video original y **lo que ella dice**» = el audio de **la toma** y su transcripción, con los efectos del ejemplo. `primecut_acciones` con `{"accion":"transcribir","idioma":"auto"}` da cada palabra con su segundo; agrupa palabras de relleno («I see a») y separa las que mandan. La duración la marca la toma (no la del ejemplo).
- Si recreas el ejemplo con su audio, los labios no coinciden con otra toma: díselo a la persona.
- Cada plano de la toma con `volumen: 1` y `desde` = `en`: así el audio sigue continuo entre cortes. Comprueba el resultado midiendo: correlación cruzada con el audio original (0,97 con desfase 0 ms es lo esperado) y volumen medio igual. **El sonido no se oye**: no digas que suena bien.

## 4. Unidades y solapes

- `x`, `y`: centro, de 0 a 1 **del ancho y del alto**. `letra`, `ancho`, `alto`: fracción del **alto**. En 9:16 el cuadro mide 0,5625 de ancho: un texto de ancho `a` (en alto) ocupa `a / 0,5625` del ancho.
- Esa mezcla de unidades hizo que **dos textos de una cápsula se pisaran** (se calcularon centros como si fueran de alto). Calcula el ancho de cada texto, cuenta mitades y deja margen entre centros.
- `x` e `y` de una capa se quedan entre 0 y 1: para sacarla del cuadro usa el desplazamiento en `claves`.
- Quita los espacios de principio y fin de cada línea de un texto (los no separables `\u00a0` sí se conservan).
- Una capa con `sigue` mide su movimiento contra el del padre **en el instante en que ella empieza**: empieza a la vez que el padre y entra o sale solo con opacidad.
- Caben **64 capas simultáneas** (la skill decía 32). Haz que cada escena termine justo donde empieza la siguiente.
- El texto real no mide `letra`: en 16:9 ancho ≈ 0,62 × letra por carácter (≈ 0,7 en negrita); en 9:16 sale ~18 % más estrecho. Calíbralo con un cuadro.

## 5. Quitar fondo (recortar a la persona)

- `primecut_quitar_fondo` analiza **una vez** por video (≈ 0,4 s por cuadro en un portátil de 4 núcleos; 8 min para 40 s a 30 cuadros) y los demás clips del mismo video reutilizan el recorte. Con el equipo ocupado tarda más del doble: no lances otra cosa pesada a la vez.
- `analizar` deja la imagen entera (para «detrás de la persona»); `quitar` la deja recortada. Para textos detrás usa `analizar` y `detras: true` en la capa.
- **Volver a aplicar capas con `--reemplazar` borra el recorte**: vuelve a analizar. Los proyectos generados por script llevan un paso `--fondo` para eso.
- El análisis **guarda rutas completas** en el proyecto: relativízalas a la carpeta del proyecto (el recorte queda en `generados/`). Si analizas en una carpeta que luego se borra, el proyecto apunta a un sitio que ya no existe.
- Es un modelo de retrato: no se ha probado con objetos, animales ni grupos. Hay un resplandor fino del cielo en el contorno de la cabeza y algo de ruido en pantalones y pies (ajuste «halo»).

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
