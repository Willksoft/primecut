# Materiales, máscaras y transiciones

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
- **En videos y fotos** (y en la principal): `correccion` {exposicion, contraste, saturacion, temperatura, tinte, tono: -1 a 1; curvas {todo|rojo|verde|azul: [[entrada, salida]…] de 0 a 1}}, `mascara` {forma, x, y, ancho, alto, giro, difuminado, invertir; ver «Máscaras»}, `croma` {color, tolerancia, suavidad, reflejo}, `recorte` [izq, arriba, der, abajo], `rellenar`, `velocidad`, `curvaDeVelocidad`, `fundidoEntrada`, `fundidoSalida`. Curvas de velocidad hechas (catálogo `curvasDeVelocidad`), con las rampas bruscas de los reels: `whipstop` (Latigazo y frenazo), `valley` (Valle), `doublehit` (Doble golpe) y `takeoff` (Despegue). Las propias admiten `curvatura` por tramo en `guardarCurva`.
- **Sombra, resplandor y contorno** de un video o foto (siguen su silueta): `"estiloDeCapa":{"sombra":true,"resplandor":{"color","fuerza","tamano"},"contorno":{"color":"#fff","grosor":0.012}}`. **Sonido de un lado al otro:** `"balanceClaves":[[0,-1],[3,1]]`.
- **Marioneta** (foto, video o capa dibujada): `marioneta` {puntos: [{x, y, claves?: [[en, x, y]]}]}, x e y de 0 a 1 de la capa; un punto sin claves sujeta y con claves dobla la imagen (pon varios quietos y mueve uno o dos).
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
  - **VFX de recorte** (persona recortada con `primecut_quitar_fondo` que salta encima del plano, como los presets de Premiere): `vfx-warpup`, `vfx-warpbright`, `vfx-warpleft`/`vfx-warpright`, `vfx-warpzoom`, `vfx-twitch`, `vfx-tornado`, `vfx-shutter`, `vfx-particles`, `vfx-growliquid`, `vfx-lsd`, `vfx-sticker`, `vfx-stickerflash` (silueta blanca que parpadea), `vfx-timetravel`, `vfx-datamosh`, `vfx-ghost`, `vfx-clone`, `vfx-glow` (lista entera en `animacionesDeClip`). Van bien en 0,3–0,5 s con `curva` `brake`.
  - **Barrido de píxeles** (bloques con borde dentado y algunos de color): entrada o salida `"animacion":{"entrada":{"animacion":"pw-upright","color":"#e6f53c"}}` (`pw-right`, `pw-left`, `pw-down`, `pw-up`, `pw-upright`, `pw-downright`; `cantidad` es el tamaño del bloque; `bordes`, `suavidad` y `tinte` van de 0 a 1 (borde dentado, borde difuminado y cuántos bloques llevan el color) y `curva` cambia el ritmo, p. ej. `smooth`; recorre solo la caja de la capa y sale hacia el mismo lado) y transición `k-pw-…` entre clips de la principal.
  - **Cuadrícula** (baldosas que crecen una tras otra): `"animacion":{"entrada":{"animacion":"gw-spiral","cantidad":1,"bordes":0.2,"suavidad":0.4}}` con `gw-row`, `gw-column`, `gw-snake`, `gw-diagonal`, `gw-antidiagonal`, `gw-random`, `gw-spiral`, `gw-checker`, `gw-center` y `gw-edges`. `cantidad` elige la cuadrícula (0 = 2×2, 0,33 = 3×3, 0,67 = 4×4, 1 = 5×3), `bordes` separa las baldosas y `suavidad` les redondea las esquinas (0 a 1); al salir se va en el mismo orden. Entre clips de la principal: `k-gw-3x3-spiral` (`2x2`, `3x3`, `4x4`, `5x3`). El plugin `cuadricula` lo pone de un golpe.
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

