# Prime Cut Pro como estudio de motion graphics: lo que hay y lo que falta

Revisión del 2026-12-07 (rehecha el mismo día en 2D moderno), pensando en intros y animaciones de logo al nivel de lo que se vende en Envato Elements y Shutterstock («logo reveal», «logo sting», «logo intro»).

## Lo que se vende (estudio del género)

Lo más popular en Envato («Animación de logotipos», orden «Popular») y Shutterstock («logo reveal», ~18.800 clips) se agrupa en estas familias. No se copia ninguna plantilla (son de pago y con derechos): se toman las **técnicas**, que son del oficio.

| Familia | Qué hace | Cómo está en Prime Cut |
|---|---|---|
| Círculos de color | Discos de colores que barren desde el centro y lo descubren | `li-circulos` |
| Ficha de app con confeti | Una ficha redonda que salta con el logo y suelta confeti; luego entra el nombre | `li-confeti` |
| Líquido plano | Manchas que se ondulan con gotas que salen y caen | `li-liquido` |
| Pincelada | Trazos de pincel que barren y dejan el logo | `li-pincelada` |
| Geométrico | Un anillo que se dibuja, puntos que giran y un golpe | `li-geometrico` |
| Marco tipográfico | Un marco que se dibuja y se recoge en esquinas | `li-marco` |
| Píldoras | Cápsulas de color que se cruzan delante del logo | `li-pildoras` |
| Letras que botan | Cada letra cae con rebote y se aplasta | `li-rebote` |
| Sombra larga | Sombra plana en diagonal, estilo retro | `li-sombra` |
| Puntos | Los puntos llegan y forman el logo | `li-particulas` |
| Trazo | El contorno se dibuja y se rellena | `li-trazo` |
| Minimal | Líneas finas que lo enmarcan | `li-minimal` |
| Franjas | Barras de color que se cruzan | `li-rebanadas` |
| Glitch | Cortes RGB y franjas desplazadas | `li-glitch` |
| Papel, tela, paso de página | Simulación física de papel o tela | **Falta** (necesita simular una malla; ver abajo) |
| Fuego, espacio, galaxia | Fondos y partículas con fluidos | **Falta** a ese nivel (hay emisor de partículas, no fluidos) |

El primer juego (oro con destello, rayos, cristales, tinta, 3D, neón, onda, polvo y píxeles) se quitó: la persona lo vio anticuado. Lo que se pide ahora es el 2D moderno de las «intro logo 2d» de Envato: colores planos y vivos, formas que rebotan, sin viñetas, destellos ni dorados.

## Lo que ya tenía la aplicación (no hace falta hacerlo)

Fotogramas clave con curvas en cualquier propiedad, trayectorias, desenfoque de movimiento, cámara 3D con profundidad de campo, eje Z por capa, máscaras animadas en textos y formas, animadores de texto con selector, recortar trazos, repetidor, pluma y transformación de figuras, deformadores, emisor de partículas, efectos de cámara y de zona, transiciones, croma, quitar el fondo a personas, seguimiento de movimiento, SVG y Lottie como capas, exportar con transparencia (ProRes 4444 y WebM), piezas propias en código (`primecut_crear_pieza`), sonidos de interfaz y efectos.

## Lo que se hizo en esta tanda

1. **`primecut_logo_sin_fondo`**: un logo en JPG o con fondo liso sale en PNG transparente, recortado, con orilla suave y sin halo; dice sus colores y sobre qué fondo se lee.
2. **Grupo «Intros de logo»**: catorce intros en 2D moderno que toman **tu logo** (o, sin logo, el nombre de la marca dibujado como logo), cada técnica una vez, con color, fondo y acabado (colores del logo, blanco o del acento) en los ajustes. Los colores de cada una salen del acento (un tono claro y uno oscuro), nunca de girar el tono.
3. **`primecut_intro_logo`**: monta una intro entera (fondo en la principal, la intro con el logo, el lema y el golpe de sonido) en un estilo; sin estilo, elige uno distinto de los últimos usados. El agente ya no repite siempre lo mismo.
4. El agente pregunta (estilo, colores, lema, duración) antes de una intro si no lo sabe y propone dos o tres estilos.

## Lo que falta para estar al nivel de After Effects + plantillas de stock

Por orden de impacto en intros y animación de marca:

1. **Mate de pista (track matte)**: usar una capa como alfa o luminancia de otra (el brillo que solo se ve dentro del logo, un video dentro de las letras). Hoy solo lo hacen las piezas por dentro. Pide cambio en el motor (visor `gl.ts` y exportación `Renderer.cs`).
2. **Logo vectorial desde una imagen**: convertir un PNG en trazados (como «Auto-trace») para que cualquier forma, trazo o morph lo use como figura. Hoy el trazo de `li-trazo` sale del borde de la imagen, no de vectores editables.
3. **Simulación de papel y tela** (página que pasa, tela que se retira, papel arrugado): malla con física sencilla en la tarjeta gráfica.
4. **Fluidos y humo de verdad** (tinta, fuego, humo, galaxia): hoy el líquido es plano, con manchas y gotas.
5. **3D real con modelos** (extrusión de verdad con biselado, luces y reflejos, como Element 3D): hoy solo hay la sombra larga plana.
6. **Expresiones** (wiggle, loopOut, enlazar propiedades) y **marioneta** (deformar por puntos).
7. **Operaciones booleanas** entre formas (unir, restar, intersectar).
8. **Biblioteca de sonido de marca** (whooshes, impactos, risers y «logo stings» de audio) con licencia libre, atada a cada intro.
9. **Plantillas por sector** (restaurante, tecnología, deporte, inmobiliaria…) que combinen intro, tercio inferior y cierre con la misma marca.
