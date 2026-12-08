# Prime Cut Pro como estudio de motion graphics: lo que hay y lo que falta

Revisión del 2026-12-07, pensando en intros y animaciones de logo al nivel de lo que se vende en Envato Elements y Shutterstock («logo reveal», «logo sting», «logo intro»).

## Lo que se vende (estudio del género)

Lo más popular en Envato («Animación de logotipos», orden «Popular») y Shutterstock («logo reveal», ~18.800 clips) se agrupa en estas familias. No se copia ninguna plantilla (son de pago y con derechos): se toman las **técnicas**, que son del oficio.

| Familia | Qué hace | Cómo está en Prime Cut |
|---|---|---|
| Partículas | El logo se forma con miles de puntos que llegan, o se deshace en polvo | **Nuevo:** `li-particulas` (llegan en espiral y forman el logo) |
| Luz y destello | Barrido de brillo sobre el logo, destello de lente, rayos detrás | **Nuevo:** `li-brillo` (barrido y destello) y `li-rayos` (rayos de luz) |
| Dorado / metal | Logo con acabado de oro o cromo y reflejo que pasa | **Nuevo:** acabados «oro» y «cromo» en todas las intros (`li-brillo` sale en oro) |
| Arena / polvo | El logo se forma con arena que trae el viento | **Nuevo:** `li-polvo` |
| Glitch / tecnológico | Cortes RGB, franjas desplazadas, ruido digital | **Nuevo:** `li-glitch` |
| Cristal / se rompe | Trozos de cristal que vuelan y encajan | **Nuevo:** `li-cristales` |
| Tinta / líquido | Mancha que crece y descubre el logo | **Nuevo:** `li-tinta` |
| 3D limpio | Logo con volumen que gira y se asienta | **Nuevo:** `li-volumen` (extrusión por capas) |
| Trazo que se dibuja | El contorno del logo se dibuja y se rellena | **Nuevo:** `li-trazo` |
| Minimal | Líneas y formas geométricas que lo enmarcan | **Nuevo:** `li-minimal` |
| Neón | Se enciende con parpadeo y resplandor | **Nuevo:** `li-neon` |
| Humo / onda expansiva | Golpe con onda y humo | **Nuevo:** `li-onda` |
| Rebanadas / dinámico | Franjas que entran de lados alternos | **Nuevo:** `li-rebanadas` |
| Píxeles / mosaico | Bloques que se resuelven | **Nuevo:** `li-pixeles` |
| Papel, tela, paso de página | Simulación física de papel o tela | **Falta** (necesita simular una malla; ver abajo) |
| Fuego, espacio, galaxia | Fondos y partículas con fluidos | **Falta** a ese nivel (hay emisor de partículas, no fluidos) |

## Lo que ya tenía la aplicación (no hace falta hacerlo)

Fotogramas clave con curvas en cualquier propiedad, trayectorias, desenfoque de movimiento, cámara 3D con profundidad de campo, eje Z por capa, máscaras animadas en textos y formas, animadores de texto con selector, recortar trazos, repetidor, pluma y transformación de figuras, deformadores, emisor de partículas, efectos de cámara y de zona, transiciones, croma, quitar el fondo a personas, seguimiento de movimiento, SVG y Lottie como capas, exportar con transparencia (ProRes 4444 y WebM), piezas propias en código (`primecut_crear_pieza`), sonidos de interfaz y efectos.

## Lo que se hizo en esta tanda

1. **`primecut_logo_sin_fondo`**: un logo en JPG o con fondo liso sale en PNG transparente, recortado, con orilla suave y sin halo; dice sus colores y sobre qué fondo se lee.
2. **Grupo «Intros de logo»**: catorce intros que toman **tu logo** (o, sin logo, el nombre de la marca dibujado como logo), cada técnica una vez, con color, fondo y acabado en los ajustes.
3. **`primecut_intro_logo`**: monta una intro entera (fondo en la principal, la intro con el logo, el lema y el golpe de sonido) en un estilo; sin estilo, elige uno distinto de los últimos usados. El agente ya no repite siempre lo mismo.
4. El agente pregunta (estilo, colores, lema, duración) antes de una intro si no lo sabe y propone dos o tres estilos.

## Lo que falta para estar al nivel de After Effects + plantillas de stock

Por orden de impacto en intros y animación de marca:

1. **Mate de pista (track matte)**: usar una capa como alfa o luminancia de otra (el brillo que solo se ve dentro del logo, un video dentro de las letras). Hoy solo lo hacen las piezas por dentro. Pide cambio en el motor (visor `gl.ts` y exportación `Renderer.cs`).
2. **Logo vectorial desde una imagen**: convertir un PNG en trazados (como «Auto-trace») para que cualquier forma, trazo o morph lo use como figura. Hoy el trazo de `li-trazo` sale del borde de la imagen, no de vectores editables.
3. **Simulación de papel y tela** (página que pasa, tela que se retira, papel arrugado): malla con física sencilla en la tarjeta gráfica.
4. **Fluidos y humo de verdad** (tinta, fuego, humo, galaxia): hoy son aproximaciones en 2D.
5. **3D real con modelos** (extrusión de verdad con biselado, luces y reflejos, como Element 3D): hoy el volumen es por capas.
6. **Expresiones** (wiggle, loopOut, enlazar propiedades) y **marioneta** (deformar por puntos).
7. **Operaciones booleanas** entre formas (unir, restar, intersectar).
8. **Biblioteca de sonido de marca** (whooshes, impactos, risers y «logo stings» de audio) con licencia libre, atada a cada intro.
9. **Plantillas por sector** (restaurante, tecnología, deporte, inmobiliaria…) que combinen intro, tercio inferior y cierre con la misma marca.
