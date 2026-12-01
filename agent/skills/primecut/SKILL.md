---
name: primecut
description: Crea y edita proyectos de video de Prime Cut Pro (.primecut) y recrea videos de referencia en capas editables, con formas, textos, fotos, piezas animadas, fotogramas clave y sonido, mediante el servidor MCP `primecut` o la consola `node agent/cli.ts`. Úsala cuando pasen un video para recrearlo, o pidan un video, anuncio, promo, intro, reel, carrusel, notificaciones animadas o cambios en un proyecto de Prime Cut Pro.
---

# Prime Cut Pro para agentes

Prime Cut Pro es un editor de video para Windows. Tú montas el proyecto (`.primecut`), miras cómo queda y lo corriges; la persona lo retoca y lo exporta en la aplicación.

## Cómo se usa

Con el servidor MCP `primecut` conectado, usa sus herramientas `primecut_*`. Sin MCP, usa la consola desde la raíz del repositorio (`node agent/cli.ts ayuda`). Hace falta Node 24 o posterior; para analizar videos, FFmpeg; para ver cuadros, la aplicación compilada.

| MCP | Consola |
|---|---|
| `primecut_guia` | `guia` |
| `primecut_catalogo` | `catalogo "texto" [--que grupos\|estilos\|apps\|filtros\|sonidos\|formas\|animaciones\|fuentes\|fotos\|rellenos\|curvas\|materiales\|transiciones\|fusiones\|mascaras\|animacionesDeClip\|curvasDeVelocidad]` |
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
| `primecut_abrir` | `abrir <proyecto>` |

En la consola, las listas se separan con `|` y `\n` es un salto de línea.

## Recrear un video de referencia

Necesitas poder ver imágenes. Trabaja en una carpeta de la persona, no en una temporal.

1. **Analiza:** `primecut_analizar_video`. Mira la hoja entera. Si lo que interesa va dentro de un marco (un teléfono, una maqueta), repite con `recorte` y usa ese mismo recorte siempre.
2. **Apunta el guion:** una línea por escena con su segundo de inicio y fin, qué se ve y qué se mueve. Los `cortes` ayudan; los `golpesDeSonido` suelen coincidir con las entradas.
3. **Mide escena por escena:** `primecut_cuadros_video` con `cada: 0.1` y un `ancho` grande. Colores con `primecut_color`.
4. **Crea el proyecto** con el formato del video (`primecut_nuevo`) y pon su audio: `primecut_audio_del_video` y una capa `sonido`.
5. **Monta una escena cada vez** con `primecut_capas`: fondo primero, encima lo demás. Pon `nombre` a cada capa. Que cada escena termine justo donde empieza la siguiente (caben 32 capas a la vez).
6. **Compara** esa escena con `primecut_comparar` (`desde`, `hasta`). Corrige posiciones, tamaños, colores y tiempos con `editar`, y vuelve a comparar. Al menos una vuelta de corrección por escena.
7. **Revisa entero:** `primecut_comparar` con segundos repartidos, `primecut_ver` (nada en `faltan`) y ofrece `primecut_abrir`.
8. **Cuenta la verdad:** di qué quedó distinto. No digas que has visto algo que no miraste, ni que suena a tiempo: no puedes oírlo.

Reglas: cambia marcas, logos y nombres reales por genéricos; las personas y portadas, por fotos de ejemplo o del usuario; escribe los textos en el idioma que pida la persona. El audio del video es de quien lo hizo: sirve para uso propio.

## Unidades

- `en`, `hasta`: segundos del video.
- `x`, `y`: **centro** de la capa, de 0 a 1 del ancho y del alto del cuadro (x=0.5, y=0.5 es el medio).
- `ancho`, `alto` de una forma y `letra` de un texto: **fracción del ALTO del cuadro** (así un círculo sale redondo). El ancho completo del cuadro es 0.5625 en 9:16, 0.8 en 4:5, 1 en 1:1 y 1.778 en 16:9.
- Para pasar de píxeles de un cuadro de `W×H`: `x = px/W`, `y = py/H`, `ancho = anchoPx/H`, `alto = altoPx/H`, `letra ≈ altura de las mayúsculas × 1.35 / H`.

## Formato de las capas (`primecut_capas`)

Cada capa nueva lleva `tipo`, `en` y `hasta` (o `segundos`). Todas admiten `nombre`, `pista`, `opacidad`, `claves`, `curva`, `efectos`, `filtro`.

| tipo | Además |
|---|---|
| `forma` | `material`, `forma` (rect, circle, heart, free, …), `ancho`, `alto`, `x`, `y`, `color`, `color2`, `color3`, `relleno` (degradado, radial, cristal, …), `angulo`, `esquinas` (0 a 1), `borde` (color), `grosor`, `vacia`, `puntos` ([x,y] de -0.5 a 0.5), `suave`, `giro`, `foto`, `acercar`, `fotoX`, `fotoY`, `movimiento` |
| `texto` | `material`, `subtitulo`, `texto`, `letra`, `x`, `y`, `color`, `negrita`, `cursiva`, `mayusculas`, `fuente`, `alineacion`, `espaciado`, `entrelineado`, `contorno`, `grosorContorno`, `degradado`, `caja`, `entrada`, `salida`, `bucle`, `tiempoAnim`, `estilo` |
| `pieza` | `pieza` (tipo del catálogo), `diseno` (variante: ver `primecut_pieza`), `texto`, `segundoTexto`, `colores`, `tamano`, `velocidad`, `valor`, `fotos`, `logo`, `colorLogo`, `app`, `x`, `y` |
| `foto` / `video` | `archivo`, `x`, `y`, `escala`, `giro`; video: `desde`, `volumen` |
| `sonido` | `archivo`, `desde`, `volumen` |
| `ajuste` | afecta a todo lo que tiene debajo: `efectos`, `filtro`, `propiedades` |

- **Fotos de ejemplo:** `muestra:nombre` o `cara:c01` (lista en el catálogo, `que: "fotos"`).
- **Propiedades:** `{"resplandor":{"color":"#ff4d66","alcance":0.02,"intensidad":2},"sombra":{"color":"#00000066","suavidad":0.02,"x":0,"y":0.03},"desenfoque":0.02,"brillo":0.2,"contraste":0,"saturacion":0,"tono":0}`. Videos, fotos y ajustes no tienen resplandor ni sombra. Brillo y resplandor quedan quietos si no se animan.
- **Fotogramas clave:** `"claves":[{"en":1,"y":0.6,"opacidad":0},{"en":1.4,"y":0.5,"opacidad":1},{"en":3,"escala":1.1}]`. `x`,`y` son el centro en ese momento; lo que una clave no diga sigue como en la anterior. `curva`: suave, constante, frena, arranca, vuelve, muelle, rebota (una por capa).
- **Curva propia por tramo** (como el editor de gráficos de After Effects): `"bezier":[x1,y1,x2,y2]` en una clave manda hasta la siguiente. Rápidas y suaves: `[0.16,1,0.3,1]` frena, `[0.87,0,0.13,1]` golpe seco, `[0.34,1.56,0.64,1]` se pasa y vuelve.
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
  - Todos: `reflejos`, `luz` (grados), `movimiento` (0 = quieto). Cambiar un ajuste deja los demás; `"material":null` lo quita.
  - **Animar el material:** `"materialClaves":{"relieve":[[0,0.005],[1,0.03]],"color":[[0,"#ff0000"],[1,"#00ff00"]]}`.
- **En videos y fotos** (y en la principal): `correccion` {exposicion, contraste, saturacion, temperatura, tinte, tono: -1 a 1}, `mascara` {forma, x, y, ancho, alto, giro, difuminado, invertir}, `croma` {color, tolerancia, suavidad, reflejo}, `recorte` [izq, arriba, der, abajo], `rellenar`, `velocidad`, `curvaDeVelocidad`, `fundidoEntrada`, `fundidoSalida`.
- **En cualquier capa visible:** `fusion` (screen, multiply, …) y `animacion` {entrada, salida, durante, desenfoqueDeMovimiento}.
- **Pista principal:** `{"principal":2, "transicion":{"tipo":"fade","segundos":0.6}}`; también admite todo lo de video y foto, `desde`, `segundos` y `quitar`.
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

## Elementos con brillo y cristal

El grupo **«Luz y cristal»** del catálogo trae etiquetas de estado (`ui-status`), botones (`ui-button`, `ui-pill`, `ui-create`, `ui-pearl`), buscador (`ui-search`), caja de preguntar (`ui-ask`), tarjeta de métrica (`ui-metric`), acceso (`ui-login`), reproductor (`ui-music`) y barra y controles liquid glass (`ui-nav`, `ui-controls`). Sus fondos: `bg-liquidblue`, `bg-tealglow`, `bg-beams`, `bg-horizon`, `bg-dotgrid`, `bg-navyglow`. El cristal desenfoca y tuerce lo que tenga debajo: pon siempre algo detrás.

Para hacer la promo de un producto lee además la skill `promo-primecut` (`agent/skills/promo-primecut/SKILL.md`).

## Montar un video desde cero

1. Aclara solo lo que cambie el resultado: formato, duración, textos, logo y fotos. Lo demás decídelo tú.
2. Mira primero `primecut_plantillas`. Si una sirve, parte de ella y cambia textos y logo.
3. Si no, busca piezas en el catálogo o monta capas propias. No inventes tipos, estilos, formas ni filtros.
4. Antes de rellenar una pieza, pide `primecut_pieza`: dice qué es cada línea de `segundoTexto` y en qué orden van los colores.
5. Deja 2 a 4 segundos por escena para que se lea.
6. Mira el resultado con `primecut_ver_cuadros` y corrige.

## Cosas que conviene saber

- **Capas:** se numeran por segundo de entrada. La numeración cambia al añadir, mover o quitar: usa nombres o vuelve a mirar.
- **Pistas:** un número mayor queda por encima; sin `pista`, cada capa nueva queda sobre las que coinciden con ella. Las negativas son de sonido.
- **Sonido de las piezas:** `primecut_agregar_pieza` pone su sonido si la persona lo tiene en `Documentos\Prime Cut Pro\Sonidos`. `primecut_capas` no añade sonidos solos.
- **Rutas:** completas, para videos, fotos y logos. Junto al `.primecut` queda la imagen de fondo y, en `revision`, las hojas que pidas.
- **Ver cuadros:** abre la aplicación fuera de la pantalla unos segundos. Máximo 40 cuadros cada vez.
- **Abrir:** cada vez que se abre, la aplicación copia el proyecto a «Tus proyectos». Los cambios hechos allí no vuelven a tu archivo.

## Lo que no se puede desde aquí

- Exportar el video: eso lo hace la persona en la aplicación.
- Oír el audio.
- Recortar personas del fondo, 3D de verdad (los materiales son un relieve sobre la silueta, no un objeto 3D), o efectos que la aplicación no tiene. Dilo en vez de aproximarlo en silencio. Con acceso al código (`ui/src`) se pueden añadir, y es otra tarea.
- Subtítulos automáticos desde la voz, voz en off, narrador, estabilizar, invertir o congelar, clips compuestos y exportar: se hacen en la aplicación.
- No sobrescribas un proyecto existente sin que lo pidan.
