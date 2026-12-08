# Técnicas de motion graphics (recetario)

Lo que más se repite en las plantillas de Envato Elements, Motion Array y Shutterstock (títulos cinéticos, transiciones, rótulos, logos y promos) y cómo se monta con capas de Prime Cut. Sirve para **reconocer** la técnica en una referencia y hacerla con nombres que existen. Los números son de partida: en una recreación manda lo medido (`primecut_cadencia`, `primecut_seguir`, `primecut_ajustar`).

## Principios → campos

| Técnica | Cómo se ve | En Prime Cut |
|---|---|---|
| Curva (editor de gráficos) | Nada va lineal: sale rápido y se posa | `"bezier":[0.16,1,0.3,1]` en la clave (manda hasta la siguiente) o `curva: "frena"`; al salir, `"arranca"` |
| Golpe seco | Casi quieto, salta y frena | `[0.87,0,0.13,1]` |
| Se pasa y vuelve | Llega, se pasa un 5–10 % y vuelve | `[0.34,1.56,0.64,1]`, `curva: "vuelve"`, `trayecto: "r-in-bounce"`; en texto, efecto `back-up` |
| Anticipación | Retrocede un poco antes de salir disparado | Una clave 0,05–0,12 s antes con un 5–10 % del recorrido al revés |
| Escalonado | Elementos iguales entran uno tras otro | 0,05–0,15 s entre capas (listas de interfaz, 40–60 ms): `primecut_organizar {accion: "escalonar", separacion: 80}`; en un texto, por palabra o letra (`up-word`, `ajustes.entrada.escalonado`) |
| Seguimiento | Lo enganchado llega después y oscila | `sigue: "Nombre"` más sus claves 2–4 cuadros tarde, o `curva: "muelle"` |
| Estirar y aplastar | Al chocar se aplasta 2–3 cuadros | `animar` `escalaX`/`escalaY` 1,15/0,85 y vuelta a 1 |
| Arcos | Lo lanzado no va recto | En la clave `"recorrido":"curva"`; `orientar: true` si mira hacia donde va |
| Desenfoque de movimiento | Estela en lo rápido | Ya viene con `claves`, `trayecto` y `sigue`; en piezas, `estela` 0–6 |
| A saltos | 12, 15 o 24 imágenes por segundo en un video de 60 | Una clave por imagen medio cuadro antes, `curva: "mantener"`, `desenfoqueDeClaves: false` |

## Tipografía cinética

- **Palabra a palabra con la voz:** la palabra que se mueve por su cuenta es su propia capa de texto con `claves`; si solo aparecen, un texto con `entrada: "pop-word"` o `{"efecto":"blur-up","por":"palabra"}`.
- **Golpe y se asienta:** aparece de golpe a 1,1–1,3 de escala y llega a 1 frenando en 0,2–0,4 s.
- **Asoma desde una línea:** efecto `rise` (`"por":"linea"` o `"palabra"`) o una `mascara` rectangular con `animar.mascaraAncho`.
- **Espaciado que se cierra** (títulos de cine): `"animar":{"espaciado":[[t,0.4],[t+1.5,0.05,[0.16,1,0.3,1]]]}` mientras la `opacidad` va de 0 a 1.
- **Máquina de escribir:** `"step|char|forward"` o `type`; el cursor, una forma `rect` fina con `bucle: "blink"`.
- **Descifrar** `scramble`, **neón** `flicker`, **sello** `stamp`, **interferencia** `glitch` (3–6 cuadros).
- **Una palabra cada vez o resaltada:** `palabra:inmobiliaria` (como en real estate), `sub-one`, `sub-karaoke`, `sub-build`, `sub-viral` y 60 más (`plantillasDeSubtitulos`), un texto animado (`texto:<id>`) o una animación de Textos (`anim:<efecto>`). Frase: `estilo:subcine`…
- **Énfasis sin salir:** `enfasis: "heartbeat"` (o `pulse`, `shake`) con `enfasisEn`.
- Lo que se lee se queda unos 0,3 s por palabra más 0,5 s, nunca menos de 1 s.

## Transiciones de plantilla

| Look | Entre clips de la principal | Entre escenas de capas |
|---|---|---|
| Latigazo | `k-whipleft`, `k-whipright`, `k-whipup`… | capa `ajuste` de 0,5 s con `a-moved` (fuerza que sube y baja) y lo nuevo entrando por `x` con estela |
| Golpe de zoom | `k-zoompunch`, `k-camflashzoom` | `ajuste` con `a-dolly` o el efecto «Zoom de impacto» |
| Glitch | `k-glitch`, `k-datamosh`, `k-vhsjump` | `ajuste` de 3–8 cuadros con «Glitch» o «Colores separados» |
| Cortinilla de color | `k-cortinaLado`, `k-persiana`, `k-shutter` | 2–3 formas `rect` de color que cruzan con `claves` en `x`, escalonadas 0,05 s, tapando el corte |
| Destello | `k-lightsweepl`, `k-lightgold` | efecto «Flash» o «Golpe de luz» 2–4 cuadros en el corte |
| Morph | — | `primecut_estados`: empareja capas por nombre y deja las claves |

El *whoosh* empieza 0,1 s antes del corte y el golpe cae en el corte. Nada de cortes secos salvo que el original los tenga.

## Rótulos, logos y llamadas

- **Rótulo inferior:** piezas `low-bar`, `low-box`, `low-line`, `low-glass`, `low-tag`. A mano: la barra crece con `animar.escalaX` de 0 a 1 desde su borde (`"valores":{"anclaX":…}`, en fracciones del ancho del cuadro desde el centro de la capa: el borde izquierdo es −ancho·0,889 en 9:16 y −ancho·0,281 en 16:9); el texto entra 0,1 s después (`up-word`) y sale al revés, más rápido (0,25–0,35 s).
- **Intro de logo:** `primecut_intro_logo` monta una entera (grupo «Intros de logo», `li-…`, 2D moderno de colores planos: círculos, confeti, líquido, pincelada, anillo, marco, píldoras, rebote, sombra larga, puntos, trazo, minimal, franjas y glitch) con tu logo al lado del nombre, el lema, el acabado (`diseno`: original, blanco o color) y su sonido; con logo y sin `colores` toma los del logo (cambiar luego el logo de todas: `primecut_logo` con `coloresDelLogo`). Sin `estilo` elige uno distinto de los últimos: no repitas siempre el mismo y, si no sabes cuál quiere, propón dos o tres.
- **Logo:** `pn-logo`, `mf-logo` (un trazo que se vuelve tu logo), `mo-logoburst`, `logo`, `ct-logo`; `primecut_logo` pone la marca en todas las piezas. Con nombre, `pn-logo` y las piezas de la promo de Prime Cut (`pc-open`, `pc-end`, `pn-reveal`, `pn-end`) ponen la marca como en la web: el isotipo **al lado** del nombre (nunca encima) y un «Pro» al final del nombre sale como la etiqueta holográfica; con tu logo, el nombre se escribe tal cual. A mano: el trazo se dibuja (`vacia` y `animar.recorteFin` de 0 a 1), entra el relleno, se asienta pasándose un poco y cierra con `enfasis: "pulse"`; el golpe de sonido, en el asiento. **Un logo en JPG o con fondo** pasa antes por `primecut_logo_sin_fondo` (PNG transparente y recortado, sus colores y sobre qué fondo se lee): nunca con su recuadro; si el fondo es una foto, dentro de una forma o tarjeta.
- **Llamadas y cifras:** `cta`, `counter`, `mo-odometer`, `progress`, `wf-progress`; en contadores de texto, `cifras: true` para que no bailen.
- **Subrayados:** `underline`, `mo-marker`, `sub-subrayado`, o una línea con `animar.recorteFin`.

## Fondos y profundidad

- **Degradado que se mueve:** pieza `bg-g-…` (`velocidad`; 0 lo deja quieto) o `material` `degradado`; para copiar uno, `primecut_ajustar {que: "degradado"}`.
- **Paralaje:** en un mismo paneo, lo de detrás recorre menos (0,3–0,7 del recorrido) que lo de delante: profundidad sin 3D.
- **Profundidad de campo:** `propiedades.desenfoque` en lo de detrás, o «Centro borroso» y «Orillas borrosas».
- **Partículas:** `fx-emitter`, `dots`, `nv-dotfield`, `bubbles`, `bg-dotgrid` (súbeles `estela`).
- **Cristal:** `relleno: "cristal"` o `material` `cristal`, siempre con algo detrás.
- **Temblor al impacto:** «Temblor» o «Zoom con temblor» 0,2–0,3 s en una capa `ajuste`; en una sola capa, `trayecto: "r-shake"`.
- **Telón que se abre** (de una escena a otra por una figura que crece): la escena nueva va debajo; la vieja, encima, con `"mascaraDeCapa":{"capa":"Figura","invertir":true}`. Varias capas pueden compartir la misma máscara (fondo y textos de la vieja).
- **Ecos y túneles:** la misma pieza propia en varias capas, cada una con sus `controles`: las de detrás, más grandes, más borrosas y más tenues, y se encienden después.

## Reconocerlo en la referencia

- Mira la hoja de cuadros del gesto (los `cuadros` de la cadencia): si la posición salta sin estela, va a saltos; si deja estela, lleva desenfoque de movimiento.
- Si algo pasa de su sitio y vuelve en 4–10 cuadros, es «se pasa y vuelve»: mide el pico con `primecut_seguir` y ajusta la `bezier`.
- Elementos iguales que entran con el mismo hueco: escalonado; cuenta los cuadros entre uno y otro.
- Un fondo que se estira o se desplaza entero: `primecut_ajustar` `degradado` con varios cuadros, que ya da las claves.
