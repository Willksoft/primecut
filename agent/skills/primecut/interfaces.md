# Animar interfaces (componentes, tema y gestos)

Para montar una pantalla de aplicación en minutos y que quede editable. Todo son **capas normales** con nombre `Componente: parte` (formas, textos e iconos), agrupadas. No son dibujos cerrados: se cambian, mueven, animan o quitan por separado.

## Lo que hay

- **Componentes** (`primecut_interfaz` con `componente`): `boton`, `tarjeta`, `campo`, `buscador`, `burbuja-mia`, `burbuja-ajena`, `barra-superior`, `barra-lateral`, `menu`, `interruptor`, `aviso`, `modal`, `fila`, `pestanas`, `progreso`, `navegador`, `telefono`. Se ponen en `en`, con `x`, `y`, `tamano`, `texto` y `segundoTexto`.
- **Tema del proyecto**: `tema` = `claro`, `oscuro`, `vidrio`, `arena`, `noche` o `menta`. Cambia a la vez todos los componentes; lo pintado a mano no se toca. Con `marca` (de `primecut_marca`) la paleta y la letra de la marca pasan al tema: tema y marca son lo mismo.
- **Gestos** (`gesto` + `capa`, número o nombre): `clic`, `toque`, `escribir`, `desplazar`, `acercar`, `abrir`, `cerrar`, `mensaje`, `interruptor`, `notificacion`. Si la capa es de un grupo, el gesto va a todo el grupo.
- **Widgets de iOS** (piezas del catálogo, no componentes): `wg-weather` (diseño `mediano`, `grande`, `pequeno` o `crece`, que pasa de mediano a grande a los `cada` segundos), `wg-upnext`, `wg-music`, `wg-batteries` y `wg-stack`, la pila que pasa de uno a otro hacia arriba (`cada` = lo que se queda cada uno; en `segundoTexto`, un widget por bloque separado por `---`). Lo que enseñan va en `texto`, `valor` y `segundoTexto` (`primecut_pieza` dice cómo). No traen entrada propia: la pone la capa. A `tamano` 1 el mediano ocupa casi la mitad del ancho de un cuadro cuadrado. No los montes con rectángulos y textos sueltos.

En la aplicación: el tema y los componentes están en **Materiales** y **Gráficos** («Tema e interfaz») y en **Configuración → Proyecto**. Los gestos, con **clic derecho en una capa → «Gesto de interfaz…»**.

## Reglas de movimiento

- Un gesto dura **200 a 500 ms** (acercar y volver y el aviso, algo más). Nada de rebotes largos ni coreografías.
- **Un protagonista a la vez**: si hay cursor, no hay además un zoom fuerte; si entra un aviso, la pantalla se queda quieta.
- Resortes solo al abrir, cerrar y pulsar (`back`); el resto, suave o frenando al llegar.
- El cursor va **en línea recta** al elemento y hace clic; no pasea. El botón cede un 98,5 % y vuelve.
- Lo que se desplaza lleva **desenfoque de movimiento** (lo pone la plantilla). Los cambios de pantalla, transición.
- Nada de confeti, formas decorativas ni sombras duras. Fondo limpio, un color de acento y mucho aire.
- Respeta la jerarquía: título > texto > detalle; no pongas dos acciones principales en la misma pantalla.

## Si te pasan una imagen y hay que animarla

1. **Mira y mide**: `primecut_referencia` para la paleta y `primecut_medir` o `primecut_analizar_video` si es un video. Anota fondo, superficies, acento, radios, letra y qué es cada pieza.
2. **Elige el tema** más cercano y ajústalo con `tema` (o con una marca). No inventes colores por capa.
3. **Monta lo estático** con componentes y `texto`/`segundoTexto`. Cada cosa importante, un componente; lo que no exista, formas y textos sueltos.
4. **Un gesto por intención**: clic donde se pulsa, escribir donde se rellena, mensaje donde llega un chat, aviso para lo que aparece solo. No animes todo.
5. **Mira los cuadros**: `primecut_ver_cuadros` en los segundos del gesto; corrige tamaño, aire y tiempos. Después, `primecut_revisar`.
6. Ajusta textos y colores en las capas, no rehagas el componente.

## Ejemplos

En **Plantillas**: «Chat en el móvil» y «Panel web», 10 s cada uno, con tema claro. Ábrelos y cambia textos o el tema para ver cómo responde todo a la vez.

## Lo que no se hace

- No dupliques piezas del catálogo que ya resuelven algo (avisos, botones animados, chats): reutilízalas.
- No pintes el tema a mano capa por capa: usa `tema`.
- No cambies el nombre `Componente: parte`: es lo que hace que el tema los encuentre.
- No uses «abierto» ni la ventana: este trabajo se hace en un archivo `.primecut`.
