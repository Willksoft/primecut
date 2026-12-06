# Formato de las capas (lo esencial)

## Formato de las capas (`primecut_capas`)

Con una lista grande, mándala primero con `"probar": true`: se aplica en memoria y te dice si vale o qué capa falla, sin guardar nada. Una lista con un error no cambia el proyecto (se aplica entera o no se aplica).


Cada capa nueva lleva `tipo`, `en` y `hasta` (o `segundos`). Todas admiten `nombre`, `colorTarjeta`, `pista`, `opacidad`, `claves`, `curva`, `efectos`, `filtro`.

**Pistas:** `pista` es una preferencia. Sin ella, o si está ocupada o fuera de rango, la capa va sola a la pista libre cercana y la respuesta trae un `aviso` de una línea. El orden de apilado se dice con el orden de la lista (la primera debajo), con `encima: true` / `debajo: true`, o con el nombre o número de otra capa: `encima: "Título"`, `debajo: "Fondo"`.

- **Color de tarjeta:** `colorTarjeta` pinta la tarjeta en el timeline (no cambia el video): `rojo`, `naranja`, `amarillo`, `verde`, `turquesa`, `azul`, `morado` o `rosa`; vacío o `sin color` la deja como siempre. Se lee igual al mirar una capa.

| tipo | Además |
|---|---|
| `forma` | `material`, `forma` (rect, circle, heart, free, …; `icon-…`: 2.000 iconos de línea como `icon-phone-call`, se buscan en `primecut_catalogo` con `que: formas`; su grosor sigue al tamaño, no pongas `grosor` salvo para engrosar), `ancho`, `alto`, `x`, `y`, `color`, `color2`, `color3`, `relleno` (degradado, radial, cristal, …), `angulo`, `esquinas` (0 recto, 1 píldora; no es fracción del alto), `borde` (color), `grosor`, `vacia`, `puntos` ([x,y] de -0.5 a 0.5), `suave`, `giro`, `foto`, `acercar`, `fotoX`, `fotoY`, `movimiento`, `entrada`, `salida`, `bucle`, `tiempoAnim`, `animadores` |
| `texto` | `material`, `subtitulo`, `texto`, `letra`, `x`, `y`, `izquierda` / `derecha` (en vez de `x`: donde empieza o acaba el texto, que crece hacia el otro lado; `x` es el centro del bloque y `alineacion` solo alinea sus líneas entre sí), `color`, `negrita`, `cursiva`, `mayusculas`, `caso`, `peso`, `subrayado`, `tachado`, `fuente`, `alineacion`, `espaciado`, `espaciadoPalabras`, `cifras` (cifras de ancho fijo para contadores y relojes: `true` = 0,6 del alto de la letra, el de Geist; o el ancho que se diga; Inter 0,65), `anchoBloque`, `entrelineado`, `contorno`, `grosorContorno`, `degradado`, `anguloDegradado`, `caja`, `entrada`, `salida`, `bucle`, `tiempoAnim`, `ajustes`, `estilo` |
| `pieza` | `pieza` (tipo del catálogo), `diseno` (variante: ver `primecut_pieza`), `texto`, `segundoTexto`, `fuente` (la letra de todos sus textos: catálogo, `web:` o `sys:`; vacío = la de la pieza), `colores`, `tamano`, `velocidad`, `estela` (desenfoque de movimiento: 0 a 6, 1 normal; en fondos y para partículas, súbelo), `valor`, `fotos`, `logo`, `colorLogo`, `app`, `fondoDeLaPieza` (false: sin su fondo; en `nv-appicon` queda el dibujo solo y `colores[0]` lo tiñe), `x`, `y`, `entrada`, `salida` (sustituyen la llegada y despedida de fábrica; `ninguna` las quita), `bucle`, `tiempoAnim`, `animadores` |
| `foto` / `video` | `archivo`, `x`, `y`, `escala`, `giro`; video: `desde`, `volumen`; `sinFondo` (ajusta el recorte de una persona ya analizada) |
| `sonido` | `archivo`, `desde`, `volumen` |
| `ajuste` | afecta a todo lo que tiene debajo: `efectos`, `filtro`, `propiedades` |

- **Fotos de ejemplo:** `muestra:nombre` o `cara:c01` (lista en el catálogo, `que: "fotos"`).
- **Propiedades:** `{"resplandor":{"color":"#ff4d66","alcance":0.02,"intensidad":2},"sombra":{"color":"#00000066","suavidad":0.02,"x":0,"y":0.03},"desenfoque":0.02,"brillo":0.2,"contraste":0,"saturacion":0,"tono":0}`. Videos, fotos y ajustes no tienen resplandor ni sombra. Brillo y resplandor quedan quietos si no se animan.
- **Fotogramas clave:** `"claves":[{"en":1,"y":0.6,"opacidad":0},{"en":1.4,"y":0.5,"opacidad":1},{"en":3,"escala":1.1}]`. `x`,`y` son el centro en ese momento; lo que una clave no diga sigue como en la anterior. `curva`: suave, constante (lineal), frena, arranca, vuelve, muelle, rebota, mantener (quieta hasta la clave siguiente: animación a saltos) (una por capa).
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
