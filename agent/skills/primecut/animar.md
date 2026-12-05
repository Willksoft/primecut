# Animar: organizar capas, transiciones y desenfoque

Las tres cosas que más se repiten al animar una interfaz: colocar varias capas a la vez,
convertir un estado en otro y ajustar el desenfoque de movimiento. Todo sale como
fotogramas clave normales, editables, y se deshace en un paso.

## Organizar: alinear, repartir y escalonar

Con **dos o más capas elegidas** (textos, formas, piezas, fotos o videos de encima):

- Clic derecho → **Organizar capas…**, o la barra del inspector cuando hay varias.
- **Alinear** a la izquierda, centro, derecha, arriba, medio o abajo. Por defecto se
  alinean entre ellas; con **Alt** (o `con: "cuadro"` en el agente), con el cuadro.
- **Repartir** en horizontal o vertical: huecos iguales entre los bordes.
- **Escalonar**: separación en milisegundos y orden (arriba abajo, izquierda derecha,
  al revés, desde el centro o el orden elegido). Si una capa no tenía entrada, se le
  pone un fundido suave; después se cambia donde se quiera.

La medida de cada capa es la real cuando se puede dibujar (texto, forma, pieza) y la
del archivo en videos y fotos.

## «Animar esto»

Con capas elegidas, **Animar esto…** pide una intención:

- **Aparecer**: cascada con resorte, fundido rápido o subida suave.
- **Destacar**: latido, golpe con rebote o flotar.
- **Salir**: se va hacia abajo, encoge o se desvanece.

Se ofrecen **tres propuestas** hechas con las animaciones y curvas que ya existen
(`animIn`, `animOut`, `animLoop`, `animEmphasis` o `motion.in/out/combo` y su
`animTune`). Se aplica con un clic. El escalonado usa `delay` en la entrada: 40–60 ms
entre capas suele ir bien.

## Transición entre estados (como Smart Animate)

Se preparan dos estados y la aplicación empareja las capas **por nombre**; si no, por
tipo y parecido (posición, tamaño, texto). Genera posición, tamaño, giro, opacidad,
color y esquinas; el texto que cambia se cruza con un fundido. Las capas que sobran
salen y las nuevas entran.

Cómo se eligen los estados:

1. **Dos grupos**: agrupa las capas de cada pantalla y elige una capa de cada grupo.
   Se empareja el grupo A con el B y el corte es el principio de B.
2. **Dos segundos**: sin dos grupos, se usan las capas visibles en el segundo A y en
   el B. Sirve cuando cada estado es un tramo distinto del timeline.

Se elige duración (0,5 s suele bastar para interfaz), curva (suave, constante,
frena, arranca, **resorte**, rebote o elástica) y un escalonado opcional.

## Desenfoque de movimiento: un solo control

- **Por capa**: «Desenfoque de movimiento → Estela», de 0 a 600 %. 100 % es como
  venía; 0 lo quita. Vale para lo que mueven sus claves, sus animaciones y el dibujo
  de una pieza (antes eran tres controles distintos).
- **Del proyecto**: Configuración → Proyecto → «Desenfoque de movimiento», de 0 a
  200 %. Multiplica la estela de todas las capas; 100 % es como siempre.

Los proyectos antiguos se ven igual mientras no se toque la estela de una capa: cada
mecanismo conserva su valor de antes. La vista previa y la exportación usan el mismo
número de instantes.

## Desde el agente

- `primecut_organizar {proyecto, capas?, accion: alinear|repartir|ordenar|escalonar|animar,
  alinear?, con?, repartir?, forma?, hueco?, separacion?, orden?, intencion?, propuesta?}`.
  `ordenar` las pone en `forma: fila|columna|cuadricula`; `con: cuadro` alinea,
  reparte u ordena respecto al video. Un grupo se mueve entero. En la ventana está en
  la tarjeta «Alinear y repartir», que sale al elegir varias capas (Mayús o Ctrl +
  clic en el visor o el timeline, o arrastrando un recuadro).
- `primecut_estados {proyecto, capas?, desde?, hasta?, duracion?, curva?,
  escalonado?, grupos?, estadoB?, intencion?}`. `estadoB` es
  `{ "nombre o número de capa": { x, y, escala, giro, opacidad, color, radio, texto } }`;
  también acepta `intencion` para aplicar «Animar esto».
- `primecut_cambiar {proyecto, capa, estela}`: la estela de una capa (0 a 6).
- `primecut_ajustes {proyecto, desenfoque}`: el multiplicador del proyecto (0 a 2).

Mira el resultado con `primecut_ver_cuadros` o `primecut_comparar`; no exportes si no
te lo piden.

## Reglas de motion para interfaces

- Entradas de 200–500 ms; cambios de pantalla, 300–600 ms.
- 40–60 ms entre elementos de una lista; un solo protagonista a la vez.
- Un resorte solo cuando algo responde a un toque; para navegación, suave o frenando.
- Si dudas, menos movimiento y más claro.
