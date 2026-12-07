# Revisar, medir y volver atrás

## Revisar, medir y volver atrás

- **Antes de dar por terminado un video:** `primecut_revisar` lee las capas y dice lo que una hoja de cuadros no enseña (archivos que faltan, capas que pasan del final, textos fuera del cuadro o muy pequeños, capas repetidas, ajustes vacíos, cortes secos, entradas sin animación), cada una con su arreglo. Arregla los errores y los avisos; las notas son opinión.
- **Recrear con números:** `primecut_fidelidad` compara tu proyecto con el video de referencia cuadro a cuadro (SSIM y diferencia media, dos parejas por segundo del tramo pedido) y señala los peores (`peoresCuadros`, con su segundo): empieza por ellos y míralos con `primecut_comparar {cuadros}`. Si el original lleva fotos que no tienes, esos segundos bajan aunque el montaje esté bien.
- **Volver atrás:** cada cambio guarda antes una copia del proyecto (hasta 40, en «.versiones» junto al archivo). `primecut_versiones` las lista, guarda una con nombre antes de un cambio grande (`guardar`), compara qué capas cambiaron (`comparar`) y vuelve a una (`restaurar`; lo de ahora queda como «antes-de-restaurar»). En el proyecto abierto no hace falta: la persona deshace con Ctrl+Z.
- **Recursos de internet:** `primecut_traer` baja una foto, logo, video, sonido, fuente o tabla desde una dirección directa y te da su ruta. No baja programas, páginas ni direcciones del propio equipo. Trae solo lo que la persona pidió o permitió y di de dónde lo sacaste.
- **Marca:** `primecut_marca` guarda una vez los colores, la fuente, el logo y el tono de una marca y los aplica a cualquier proyecto. Mira si ya hay una (`listar`) antes de preguntarle los colores.
- **Cuánto tardará:** `primecut_estimar` da el orden de magnitud de la exportación sin exportar, qué capas son las más caras (los desenfoques) y cómo bajarlo. Para varios proyectos seguidos, `primecut_lote` (solo si te lo piden).

## Muchas versiones de un mismo video

Con las capas bien nombradas, `primecut_variantes` hace una versión por fila de una tabla: `{"Titular":"Oferta de junio","Bajada":"Solo hoy","Titular.color":"#ff4d66","archivo":"junio"}`. La tabla va en `filas` o en un `.csv` (primera fila = nombres de capa; sirve para textos de piezas y de texto). Parte de una plantilla (`primecut_desde_plantilla`) o de tu montaje, y mira una o dos versiones con `primecut_ver_cuadros` antes de dar todas por buenas: un texto más largo puede no caber.

