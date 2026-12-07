# Prime Cut Pro — diagnóstico de motion graphics y de la IA

## 1. Consumo de la IA (medido en la base de datos de OpenCode, deepseek-v4.1-flash)

| Intento (mismo video de 43 s) | Minutos | De ellos, herramientas | Pasos del modelo | Contexto: primero → máximo | Releído de caché | Escrito + pensado | Coste |
|---|---|---|---|---|---|---|---|
| 1 · consola | 28,0 | 4,7 | 95 | 50.000 → 274.000 | 18,2 M | 98.000 | 0,16 $ |
| 2 · ventana abierta | 39,4 | 25,4 | 111 | 51.000 → 240.000 | 18,5 M | 78.000 | 0,14 $ |
| 3 · MCP con piezas propias | 23,8 | 6,5 | 69 | 48.000 → 227.000 | 9,6 M | 87.000 | 0,12 $ |

- «50.000 → 250.000» no es lo gastado: es el **tamaño de lo que la IA relee en cada paso**. Cada cosa que entra se vuelve a leer hasta el final.
- El dinero no es el problema (12 centavos). El problema es el **tiempo**.
- Del intento 1 al 3: pasos −27 %, lectura −47 %, tiempo −15 %, contexto máximo solo −17 %. **No estaba optimizado lo suficiente.**
- El tercer intento tampoco quedó fiel (parecido 0,817, «faltan detalles»).

### Dónde se fue el contexto en el intento 3

| Parte | Aproximado |
|---|---|
| Arranque antes de hacer nada (nuestras 44 órdenes ≈ 14.000 fichas; el resto lo pone el programa de la IA) | 48.000 |
| Respuestas de «crear pieza»: repetían el proyecto entero y toda la biblioteca | 28.000 |
| Leer archivos (30.000 caracteres de la guía larga de una vez) | 10.000 |
| Otras respuestas (ver proyecto, catálogo, guía corta, revisar, búsquedas) | 17.000 |
| Lo que pensó, lo que escribió y las 18 imágenes | el resto |

### Arreglado hoy
Las órdenes que cambian un proyecto ya solo devuelven **las capas cambiadas y cómo quedan los números**. En una copia del proyecto del intento 3, crear una pieza y guardarla responde con 755 caracteres; solo el proyecto repetido eran 7.427. Calculo unas 20.000 fichas menos de contexto en un trabajo así. **Falta confirmarlo con un intento completo.**

### Para bajar de 24 minutos a unos 10 (son estimaciones, sin probar)

| # | Mejora | Qué quita |
|---|---|---|
| 1 | Perfil «motion»: ofrecer unas 15 órdenes en vez de 44 | ~9.000 fichas en cada paso |
| 2 | Partir la guía larga (57.000 caracteres) en temas cortos | lecturas de 7.000 fichas |
| 3 | Una orden «estudiar referencia» que devuelva el guion: escenas, tiempos, textos, colores, cajas y movimientos | 20 o más pasos de medir a mano |
| 4 | **Un agente por escena, en paralelo y con contexto limpio**; otro solo une y revisa | la mayor ganancia: el tiempo se divide |
| 5 | Dejar la aplicación abierta como pintor: mirar cuesta hoy unos 18 s cada vez | 1 a 2 min por trabajo |
| 6 | Gestos de interfaz ya hechos (entrar escalonado, clic, escribir, deslizar, abrir ventana) | guiones largos escritos desde cero |

Con 1 y 2, calculo 18–20 min. Con 3, 4 y 5, 8–12 min. Hace falta medir siempre el mismo video para saber si mejora.

## 2. Especialista en interfaces animadas («te paso una imagen y la anima»)

Hoy la IA solo puede rehacer la pantalla a mano o poner la imagen plana. No hay importación de SVG ni separación de la imagen en capas.

Lo que montaría, en este orden:
1. **Importar SVG como capas editables.** En Figma es «Copiar como SVG»: conserva nombres, textos y colores, sin cuentas ni claves.
2. **Estados con transición inteligente** (como *Smart Animate*): se dibuja la pantalla A y la B; las capas con el mismo nombre se interpolan solas. Es lo ideal para una IA: describe estados, no cientos de claves.
3. **De una foto a capas:** detectar cajas, recortar cada elemento, rehacer los textos como texto real y rellenar el fondo de detrás. Nunca tan fiel como el SVG.
4. **Componentes de interfaz** (botón, tarjeta, campo, burbuja, barra, menú) con un tema común: cambiar un color o una letra cambia todo.
5. **Coreografías:** cursor y toque, escritura, desplazamiento, acercamiento a un elemento, entrada escalonada.
6. Guía corta «interfaces» con las reglas: duraciones de 200–500 ms, resortes, 40–60 ms entre elementos, un solo protagonista a la vez.

## 3. Revisión como diseñador de motion

Revisé el catálogo, el código y la interfaz con el editor vacío. No es una prueba de uso con personas.

### Lo que ya está bien
Capas con fotogramas clave y editor de curvas (incluye resortes, elásticas y rebote), cámaras 3D, composiciones anidadas, «seguir a», recortes con otra capa, animadores de letras, máscaras, croma, quitar fondo, seguimiento y piezas por código que ahora se editan sin saber programar.

### Lo que falta

| Prioridad | Falta | Por qué importa |
|---|---|---|
| 1 | Exportar con transparencia (ProRes 4444, WebM con alfa, secuencia PNG). El ProRes actual sale sin alfa | sin esto no se puede llevar un gráfico a otro editor |
| 1 | Importar SVG | logos, iconos e interfaces llegan en SVG |
| 1 | Transición inteligente entre estados | la base de la animación de interfaces |
| 1 | Alinear, repartir y escalonar varias capas (no los encontré) | lo que más se repite en motion |
| 2 | Un solo control de desenfoque de movimiento para todo el video | hoy hay tres distintos |
| 2 | Importar archivos de letra y que viajen con el proyecto (hay 9 propias más las instaladas) | fidelidad y marca |
| 2 | Colores y letras de marca que cambien todo a la vez, visibles en la interfaz | coherencia |
| 2 | Iconos de interfaz de verdad (el grupo «Iconos» tiene 1 pieza) | cualquier pantalla los necesita |
| 3 | Importar y exportar Lottie | es lo que usan los desarrolladores |

### Lo que sobra o está repetido

| Qué | Dato | Propuesta |
|---|---|---|
| Transiciones | 1.442, casi todas combinaciones («Entrar arriba izquierda · con ondas») | unas 60, con dirección y acabado en ajustes |
| Recorridos | 789, muchos con nombres como «Tu director de marketing · 8» | dejar unos 60 con nombre útil; el resto dentro de su proyecto |
| Formas | 781, muchas son la misma con otro número | unas 40 con controles (puntas, grosor, redondeo) |
| Piezas | 960; el grupo «Nuevos» guarda 194 mezcladas; 17 nombres repetidos («interruptor» tres veces) | clasificar por uso y que «nuevo» sea una etiqueta |
| Barra superior | 13 módulos | 6: Medios · Texto (con subtítulos) · Elementos (formas, gráficos, materiales) · Animar (animaciones, transiciones, cámaras) · Efectos (con LUTs) · Audio. Proyectos pasa a Inicio |
| Desenfoque de movimiento | en fotogramas clave, en Movimiento y en la pieza | uno por capa y uno general |

Las tres primeras filas son tu propia regla («cada diseño una vez; las variaciones van en ajustes») aplicada al resto del catálogo.

### Para que sea sencillo
- Pocas cosas excelentes y a la vista antes que miles. Un buscador que entienda «esfera», «burbuja de chat» o «botón que se pulsa».
- Dos niveles en el panel derecho: lo básico visible y «avanzado» plegado.
- Un botón «Animar esto»: eliges capas y una intención (aparecer, destacar, salir) y propone tres.

## 4. En qué orden lo haría

1. **Velocidad de la IA:** perfil de órdenes, guía partida, pintor abierto y un intento medido.
2. **Interfaces:** SVG → capas, estados con transición inteligente, alinear y escalonar.
3. **Profesional:** exportar con alfa, desenfoque unificado, marca y letras.
4. **Limpieza:** barra de 6 módulos y catálogo sin repetidos (con equivalencias para que los proyectos antiguos sigan abriendo igual).
5. **Paralelo:** estudiar referencia y un agente por escena.
