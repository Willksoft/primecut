# Materials, masks and transitions

- **Materials** (texts and shapes; they replace the color): `"material":{"tipo":"metal","acabado":"oro","relieve":0.015}`.
  - `metal`: finishes cromo, plata, oro, oro-rosa, cobre, grafito; `cepillado` and `grano` give texture.
  - `cristal`: tinted translucent (`color`, `color2`), with `desenfoque` of what is below.
  - `liquido` (liquid glass): almost transparent, a lit edge that **bends what is underneath** (`refraccion`, `relieve`).
  - `iridiscente`: dark background with flowing colors and a glowing edge (`color`, `color2`, `color3`, `interior` 0 to 1).
  - `desenfocado`: only the blurred background with a veil, no border (`color` white or black, `interior` how much it tints, `desenfoque`).
  - `borde`: dark on one side, tinted toward the light and with a thin rim (`color`, `color2` of the rim, `color3` of the background).
  - `manchas`: moving color blotches (`color` base, `color2`, `color3`).
  - `degradado`: the light gradients (`diseno`: brasa, lima-iris, esmeralda, orquidea, capsula, horizonte, aurora-verde, cupula-azul…; catalog `materiales`). `color` main, `color2` second, `color3` background; `reflejos` is the edge shine (0 removes it) and `cepillado` the dot pattern. `"movimiento":0` makes it static.
  - Gradients and orbs **follow the shape**: they wrap each letter and each irregular figure (`adaptar` 0 to 1; on rectangles and circles it defaults to 0 because the box already is the shape). Also valid in `iridiscente` and `manchas`.
  - All: `reflejos`, `luz` (degrees), `movimiento` (0 = still). Changing one setting keeps the others; `"material":null` removes it.
  - **Animating the material:** `"materialClaves":{"relieve":[[0,0.005],[1,0.03]],"color":[[0,"#ff0000"],[1,"#00ff00"]]}`.
- **On videos and photos** (and on the main track): `correccion` {exposicion, contraste, saturacion, temperatura, tinte, tono: -1 to 1; curves {todo|rojo|verde|azul: [[entrada, salida]…] from 0 to 1}}, `mascara` {forma, x, y, ancho, alto, giro, difuminado, invertir; see “Masks”}, `croma` {color, tolerancia, suavidad, reflejo}, `recorte` [izq, arriba, der, abajo], `rellenar`, `velocidad`, `curvaDeVelocidad`, `fundidoEntrada`, `fundidoSalida`. Ready-made speed curves (catalog `curvasDeVelocidad`), with the sharp ramps of reels: `whipstop` (Whip and brake), `valley` (Valley), `doublehit` (Double hit) and `takeoff` (Takeoff). Custom ones accept `curvatura` per segment in `guardarCurva`.
- **Shadow, glow and outline** of a video or photo (they follow its silhouette): `"estiloDeCapa":{"sombra":true,"resplandor":{"color","fuerza","tamano"},"contorno":{"color":"#fff","grosor":0.012}}`. **Sound from side to side:** `"balanceClaves":[[0,-1],[3,1]]`.
- **Puppet** (photo, video or drawn layer): `marioneta` {puntos: [{x, y, claves?: [[en, x, y]]}]}, x and y from 0 to 1 of the layer; a point without keyframes pins and one with keyframes bends the image (place several still ones and move one or two).
- **Removing a person's background and putting layers behind them** (see “People: background removal”): `"sinFondo":{"activo":true,"contraer":0,"suavizar":0,"plumado":0,"halo":0}` on an already analyzed video or photo, and `"detras": true` (or the name of the cut-out layer) on a text, shape, piece, photo or video that must pass behind the person.
- **Masks** (videos, photos, shapes, texts and pieces): shapes ellipse, rect, half, band, star, heart, **text** and **free**.
  - Text: the image is seen only inside the letters: `"mascara":{"texto":"VERANO","fuente":"impact","ancho":0.9,"alto":0.4}` (`\n` makes lines).
  - Free (pen): `"mascara":{"puntos":[[-0.5,-0.5],[0.5,-0.2],[0,0.5]],"suave":true}`, points inside its box.
  - Several: `"mas":[{"forma":"ellipse","x":0.5,"y":0.5,"ancho":0.2,"alto":0.3,"modo":"subtract"}]` — `add` adds, `subtract` subtracts, `intersect` keeps what is common. Animation (`mascaraAncho`…) moves only the first.
- **On any visible layer:** `fusion` (screen, multiply, …) and `animacion` {entrada, salida, durante, desenfoqueDeMovimiento}.
- **Main track:** `{"principal":2, "transicion":{"tipo":"fade","segundos":0.6}}`; it also accepts everything for video and photo, `desde`, `segundos` and `quitar`.
- **Fluidity:** whatever you move with `claves`, `trayecto` or `sigue` already carries motion blur (`"desenfoqueDeClaves":false` removes it). Do not leave screen changes as hard cuts:
  - Between main-track clips, transitions from the “Camera” group: `k-camleft`, `k-camright`, `k-camup`, `k-camdown`, `k-camzoom`, `k-camspin`, `k-camfish`, `k-camswirl`, `k-cambulge`, `k-camfocus`, `k-camiris`, `k-camsoft`, `k-camsoftdown`, and the shot-change ones with a trail: `k-camflashzoom` (zoom back with a flash), `k-camslices` (strip wipe) and `k-camripple` (zoom with ripple).
  - Between scenes made of layers, a half-second `ajuste` layer centered on the change, on the highest track, with `"efectos":[{"efecto":"a-dolly","fuerza":1}]` and `"animar":{"fuerza:a-dolly":[[corte-0.25,0],[corte,1],[corte+0.25,0]]}` (or `a-moved` for a sideways sweep).
  - There are 1,394 own transitions (1,442 with FFmpeg's), each with its own choreography: groups “Crashes”, “Zoom”, “Spins”, “Masks”, “Lights”, “Textures”, “Fluids”, “Cinema” and “Special” (ids like `k-golpeIzq`, `k-cortinaLado`, `k-firmaMosaico`), plus the classic `k-cam…`, `k-zoom…`, `k-whip…` and the “Mil · …” ones with finishes. All start and end with both images at rest.
  - Entrances and exits of a clip (`animacion`): `cam-zoom`, `cam-pan`, `cam-tilt`, `cam-spin`, `cam-fish`, `cam-focus`.
  - **Cutout VFX** (a person cut out with `primecut_quitar_fondo` who jumps over the shot, like Premiere presets): `vfx-warpup`, `vfx-warpbright`, `vfx-warpleft`/`vfx-warpright`, `vfx-warpzoom`, `vfx-twitch`, `vfx-tornado`, `vfx-shutter`, `vfx-particles`, `vfx-growliquid`, `vfx-lsd`, `vfx-sticker`, `vfx-stickerflash` (white silhouette that flickers), `vfx-timetravel`, `vfx-datamosh`, `vfx-ghost`, `vfx-clone`, `vfx-glow` (full list in `animacionesDeClip`). They work well at 0.3–0.5 s with `curva` `brake`.
  - **Pixel wipe** (blocks with a jagged edge and some colored): entrance or exit `"animacion":{"entrada":{"animacion":"pw-upright","color":"#e6f53c"}}` (`pw-right`, `pw-left`, `pw-down`, `pw-up`, `pw-upright`, `pw-downright`; `cantidad` is the block size; `bordes`, `suavidad` and `tinte` go from 0 to 1 (jagged edge, soft edge and how many blocks carry the color) and `curva` changes the rhythm, e.g. `smooth`; it sweeps only the layer's box and exits toward the same side) and transition `k-pw-…` between main-track clips.
  - **Grid** (tiles that grow one after another): `"animacion":{"entrada":{"animacion":"gw-spiral","cantidad":1,"bordes":0.2,"suavidad":0.4}}` with `gw-row`, `gw-column`, `gw-snake`, `gw-diagonal`, `gw-antidiagonal`, `gw-random`, `gw-spiral`, `gw-checker`, `gw-center` and `gw-edges`. `cantidad` picks the grid (0 = 2×2, 0.33 = 3×3, 0.67 = 4×4, 1 = 5×3), `bordes` separates the tiles and `suavidad` rounds their corners (0 to 1); on exit it leaves in the same order. Between main-track clips: `k-gw-3x3-spiral` (`2x2`, `3x3`, `4x4`, `5x3`). The `cuadricula` plugin sets it up in one go.
- **Change or remove:** `{"editar":"Título","y":0.3}` or `{"editar":4,"quitar":true}`. Only what you say changes. `primecut_ver` with `capa` tells a layer in these same words.

Example:

```json
[
  {"tipo":"forma","nombre":"Fondo","en":0,"hasta":3,"forma":"rect","ancho":0.82,"alto":1.02,"color":"#060305"},
  {"tipo":"texto","nombre":"Título","en":0.4,"hasta":3,"texto":"Hola","letra":0.08,"y":0.45,"negrita":true,"entrada":"fade-word",
   "claves":[{"en":0.4,"escala":0.8,"opacidad":0},{"en":0.7,"escala":1,"opacidad":1}],"curva":"frena"},
  {"tipo":"forma","nombre":"Portada","en":1,"hasta":3,"forma":"rect","ancho":0.3,"alto":0.36,"y":0.7,"esquinas":0.15,"foto":"muestra:lago-montana",
   "propiedades":{"sombra":{"color":"#00000066","suavidad":0.02,"y":0.03}}}
]
```
