# Cuando algo no funciona

Primero llama a `primecut_diagnostico` (consola: `diagnostico`): comprueba Node, FFmpeg, curl, la aplicación, la conexión con la ventana y las carpetas, y dice cómo arreglar lo que falla. Después busca aquí el mensaje que te dio la orden.

## Errores al llamar a una orden

| Mensaje | Qué pasó | Qué hacer |
|---|---|---|
| `No existe la orden «x». ¿Quisiste decir «y»?` | Nombre mal escrito | Usa el nombre de la lista (`primecut_guia` con tema `herramientas`). Se admite sin «primecut_» y con otras mayúsculas. |
| `«orden» no tiene el dato «x». ¿Quisiste decir «y»?` | Un dato que esa orden no conoce | Mira sus datos con tema `herramientas`. Los nombres no distinguen mayúsculas ni acentos: `Tamaño` vale por `tamano`. |
| `Falta «proyecto» en «orden»` | Un dato obligatorio vacío o ausente | Pásalo. Una cadena vacía o con solo espacios cuenta como ausente. |
| `«x» tiene que ser un número (llegó …)` | Un texto donde va un número | Los números escritos como texto («5», «2,5») se corrigen solos; esto sale si no son números. |
| `«x» tiene que ser una de estas: …` | Un valor fuera de la lista | Elige uno de la lista; mayúsculas y acentos no importan. |
| `«x» tiene que ser un objeto {…}` / `… es una lista, pero el JSON no es válido` | JSON mal formado | Comprueba comas y comillas; pasa la lista como lista, no como texto. |
| `Capa N de la lista («nombre»): …` | Una capa de `primecut_capas` mal descrita | El mensaje dice qué datos admite ese tipo de capa; corrige solo esa capa. No se guardó nada de la lista. |
| `«orden» falló por dentro: …` | Un fallo del código, no de tus datos | Reintenta una vez; si se repite, cuéntaselo a la persona con el mensaje completo. |

Los fallos de datos no cambian el archivo: puedes corregir y repetir sin miedo.

## El proyecto

| Mensaje | Qué hacer |
|---|---|
| `No existe el proyecto …` | La ruta está mal. `primecut_proyectos` lista los de la persona; `primecut_nuevo` crea uno. |
| `El archivo de proyecto tiene que terminar en .primecut` | Solo se escriben archivos `.primecut`. |
| `Ya existe …` | No se pisa un proyecto. Pide otro nombre o usa `sobrescribir` solo si la persona lo pidió. |
| Un archivo `faltan: [...]` en `primecut_ver` o `primecut_revisar` | Los medios no están en esa ruta: pon el archivo en su sitio o cámbialo por otro con `primecut_capas`. |
| Algo salió peor tras un cambio | `primecut_versiones` (listar, comparar, restaurar). Cada cambio guarda una copia antes. |
| Cambiaste una capa y la numeración cambió | Las capas se numeran como en `primecut_ver` y cambian al añadir o quitar: vuelve a leer, o usa nombres de capa. |

## La aplicación

| Síntoma | Qué hacer |
|---|---|
| `No encuentro la aplicación` / `La aplicación compilada es antigua` | Instálala o compílala con `run.cmd`; o define `PRIMECUT_APP` con la ruta del .exe. |
| `No se pudieron sacar los cuadros: …` | Mira el motivo. Si dice que no responde, comprueba que no haya otra copia de Prime Cut Pro trabajando y reintenta con menos segundos. Si le falta una .dll, vuelve a compilarla en esa carpeta (mejor fuera de Temp: la limpieza de Windows la vacía). |
| `La persona tiene apagado el control por IA` / no hay conexión | Configuración → Agentes → «Permitir que una IA use esta aplicación» (viene encendido de fábrica). Mientras tanto, trabaja sobre archivos. |
| `La persona cambió algo mientras trabajabas` | La persona tocó el proyecto abierto: vuelve a leerlo con `primecut_ver` y repite. |
| Un clic no hace nada en `primecut_en_vivo` | Haz `captura` antes y después de cada acción; usa `controles` para el nombre exacto del botón; la rueda desplaza lo que no cabe. |
| Las ventanas de Windows para elegir archivos | No se pueden usar: añade archivos con `importar` o `primecut_agregar_medio`. |

## Ver y comparar

- **La hoja sale en negro o vacía:** el proyecto no tiene nada en esos segundos; mira `primecut_ver` para los tiempos de cada capa.
- **`primecut_fidelidad` da una nota baja pero a ojo se parece:** si el original lleva fotos o videos que no tienes, esos segundos bajan siempre. Míralos con `primecut_comparar` antes de «corregirlos».
- **No se ve el movimiento:** una hoja son cuadros quietos. Pide cuadros seguidos (`desde`, `hasta` y `cadaCuadros: 1`) o los de `primecut_cadencia`, uno por imagen.
- **Una medida a ojo no cuadra (un degradado, un círculo, una línea, un borde):** `primecut_ajustar` la saca con números a subpíxel y en las unidades de las capas.

## Descargas, marca y exportación

- `primecut_traer` rechaza programas, páginas web y direcciones del propio equipo: busca la dirección directa de la foto, el video o el sonido (termina en .png, .jpg, .mp4…).
- `primecut_marca` no encuentra una marca: `listar` dice cuáles hay. Los colores son `#rrggbb` y la fuente una del catálogo (`primecut_catalogo`, «fuentes»).
- Exportar tarda: `primecut_estimar` da el orden de magnitud. Los desenfoques son lo caro; para una prueba, un tramo corto o 720.
- Si la ventana se cae al exportar («Esta página tiene problemas», casi siempre por falta de memoria), vuelve sola con el proyecto: cierra otros programas o exporta a menos tamaño (1080p en vez de 4K).
- Exporta solo cuando la persona lo pida.

## Si nada de esto sirve

Dile a la persona qué orden usaste, con qué datos y el mensaje exacto. Si tienes acceso al código, `agent/skills/primecut/ampliar.md` explica cómo ampliar la aplicación.
