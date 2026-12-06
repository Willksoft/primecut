# Lecciones: medir la referencia

El recorrido que funciona: **cadencia** (qué cuadros traen imagen nueva) → **hojas** de esos cuadros → **medir y ajustar** cada imagen una vez → montar → **comparar** esos mismos cuadros. Errores ya cometidos:

| Error | Qué pasó | Qué hacer |
|---|---|---|
| Medir cada tantos segundos | En un video de 60 animado a 16 se medían cuadros repetidos y se perdían imágenes | `primecut_cadencia` primero: mide el primer cuadro de cada imagen; en transiciones y gestos, todos |
| Claves suaves en algo que va a saltos | Se veía fluido donde el original va a golpes de 4 cuadros | Una clave por imagen, medio cuadro antes, con `curva: "mantener"` y `desenfoqueDeClaves: false` |
| Creer que `constante` se queda quieta | Es lineal: repartía el cambio entre imágenes y el fondo se deslizaba | `mantener` (como la clave «hold» de After Effects); `ajustar` ya la pone |
| Pedir un cuadro por su segundo con FFmpeg | Salía el cuadro siguiente (los tiempos llegan redondeados) | Usa `cuadros` en las herramientas; con FFmpeg a mano, `-ss` medio cuadro antes |
| Medir a ojo en la hoja | Círculos, degradados y líneas salían 2 a 5 px corridos y con otro tono | `primecut_ajustar`: `circulo`, `degradado`, `lineas` o `bordes`, a subpíxel y en unidades de capa |
| Rehacer un fondo que sube y se encoge | Se medía la textura en cada imagen | `ajustar` `degradado` con varios cuadros: bandas con sus claves (escala y posición); alarga la banda que diga el aviso |
| Líneas finas sobre el degradado | El fondo salía con escalones | `ajustar` ya las quita; un salto que sigue ahí es del fondo (cambia de color al cruzar la línea) |
| La opacidad de una línea fina | Se leía el pico y salía más clara o más oscura | Cuenta el contraste sumado: `opacidad` de `lineas` (supone 1 px del video) |
| Un borde blando puesto a ojo | Esferas y tarjetas quedaban nítidas o borrosas de más | `difuminadoPx` (ancho 10-90 %) → `desenfoque`, la sigma en altos: `propiedades.desenfoque` |
| Esfera que se sale del cuadro | Con medio contorno, el radio puede bailar | Mira `cubierto` y `error`; usa el canal que más separa (`rojo` en una esfera violeta) |
| Comparar segundos sueltos | El cuadro del original no era el del proyecto | `primecut_comparar {cuadros}` y `zona` para un detalle |
| Corregir a ojo algo corrido 1–3 px | La línea de la retícula pegada a una palabra arrastró la medida y la y empeoró | `primecut_comparar` con una `zona` ceñida a esa cosa: «mover» dice qué sumar a su x e y; repite hasta bajar de 1 px |
| SSIM bajo en un cuadro que se ve igual | Era el último antes de un corte: comparar mezclaba el siguiente (arreglado) | Si la hoja y `dif` dicen igual y el SSIM no, sospecha de la medida antes que de las capas |
| Fidelidad lenta | Casi 3 minutos para un segundo | Pide el tramo (`desde`, `hasta`): reparte dos parejas por segundo de él |
| Buscar otra vez las letras | Cada recreación volvía a probar letras | Catálogo `fuentes`: el grupo «De los proyectos» trae las ya usadas, con sus pesos |

Antes de dar una medida por buena, píntala y compárala en ese cuadro: el número que importa es la diferencia con el original, no la medida.
