# Catálogo: familias, búsqueda y variantes

El catálogo no borra nada: lo que cambia es cómo se ofrece. Cada diseño sale una vez y sus
variantes (dirección, acabado, número, color) se eligen en los ajustes. Todos los
identificadores de siempre siguen valiendo en proyectos, bibliotecas, plantillas y órdenes.

## Transiciones

- Hay 1.394 propias (`k-…`) y 48 de siempre (fundidos, barridos, movimiento, formas). En la
  lista se ofrecen **94 fichas base**; las demás son variantes de una de ellas.
- Una transición propia con familia se pide con su identificador de siempre:
  `k-<movimiento>` (por ejemplo `k-zoomin`, `k-whipleft`, `k-camleft`).
- Las de «Mil» combinan un movimiento con un acabado: `k-m-<movimiento>-<acabado>`.
  Acabados: `limpio`, `seco`, `borroso`, `colores`, `destello`, `negro`, `glitch`, `ondas`,
  `pixel`, `calido`, `cine`. Ejemplo: `k-m-pushr-seco`.
- El ritmo se añade con `~`: `k-zoomblur~expoout` (ver `primecut_catalogo` con
  `que: "curvasDeVelocidad"` para los nombres).
- Para cambiar de variante, busca la ficha base y pide la variante concreta:
  el desplegable «Diseño» elige el diseño dentro del grupo (Zoom, Giros, Cámara…), el de
  «Variante» o «Dirección o tamaño» la dirección, y el de «Acabado» el acabado.

## Formas

- Hay 781 formas; se ofrecen **78 base**. Las de familia se llaman `p-<familia>-<números>`
  (`p-poly-6-0`, `p-star-5-40-0`, `p-onda-3-2-0`…). Los números son los ajustes:
  `SHAPE_PARAMS` dice qué es cada uno (`Lados`, `Puntas`, `Grosor`, `Redondeo`, `Ciclos`…).
- Para pedir una variante concreta, usa el identificador tal cual en `forma`. Para cambiar
  un número de una forma ya puesta, `primecut_capas` con `editar` y `forma` nueva, o desde
  la aplicación con los controles de la forma elegida.

## Piezas

- Hay 960 piezas. Las del grupo «Nuevos» se repartieron por uso: **Promo**, **Agentes**,
  **Aplicaciones**, **Escaparate**, y en los grupos de siempre (Motion, Redes, Mensajes,
  Rótulos, Elementos).
- «Nuevo» sigue siendo una marca y un filtro que sale primero, pero cada pieza vive en un
  solo grupo. Los nombres repetidos se aclararon (por ejemplo «Interruptor de cristal»).
- Lo último va delante: `tx-caen` (letras que caen con estela), `tx-teclea` (tecleo con cursor de color, el acento),
  `cl-cursor` (cursor que recorre la pantalla; `diseno` mac, windows, moderna o mano) y `car-curva` (carrusel en curva).
- Los identificadores no cambian: `primecut_catalogo` con `que: "piezas"` devuelve `tipo`,
  `nombre` y `grupo` (el de uso).

## Efectos «Pro · …» (con controles, como en After Effects)

- Cada uno trae sus ajustes con nombre: «Desenfoque direccional» (Longitud, Dirección), «Caleidoscopio ajustable»
  (Segmentos, Zoom, Giro, Centro), «Plano en 3D», «Partículas» (Tipo, Cantidad, Velocidad)… Salen primero en el panel
  Efectos y en «Añadir efecto» del inspector. `primecut_catalogo` con `que: "filtros"` y `buscar` los lista con su
  rango y lo que traen.
- Se piden con `valores`, por el nombre del panel o su id y en las unidades del panel:
  `{"efecto":"Desenfoque direccional","valores":{"Longitud":60,"Dirección":45}}` (un tipo de lista, por su nombre:
  `"Tipo":"Lluvia"`). `fuerza` es la mezcla con el original y `"apagado":true` es el ojo: sigue en la lista, pero no
  se ve ni se exporta.
- «Pro · Transición» (barrido lineal, de iris, de baldosas, de píxeles y de cuadrícula) lleva «Finalización» (0 todo a la vista,
  100 todo fuera) y, con «Duración del barrido», avanza solo:
  positiva, la imagen se va; negativa, aparece. Ej.: `{"efecto":"Barrido de iris","valores":{"Finalización":0,"Duración del barrido":1.5}}`.

## Recorridos

- **58 recorridos útiles** con nombres que dicen lo que hacen (`r-in-swirl`,
  `r-breathe`, `r-figure8`…). Los sacados de proyectos van aparte, en el grupo
  **De plantillas**, y no se mezclan con los útiles.

## Buscar

La misma búsqueda vale para la aplicación y para el agente: sin tildes ni mayúsculas,
tolera plurales y una errata, y entiende las palabras de la calle.

- «esfera» → orbe; «burbuja de chat» → mensaje; «botón que se pulsa» → clic;
  «desenfoque» → blur; «barrido» → latigazo/wipe; «coche» → car.
- Ordena por acierto: primero lo que coincide con todo; si nada coincide con todo, devuelve
  lo que más se acerca y lo dice en `nota`.
- En el agente: `primecut_catalogo` con `buscar` y `que` (`piezas`, `formas`,
  `transiciones`, `recorridos`, `filtros`). En la aplicación: el buscador de cada panel.

## Lo que no se toca

- No se quita ningún identificador, grupo ni control.
- Los proyectos guardados se abren y se ven igual.
- La barra de módulos de arriba no cambia.
