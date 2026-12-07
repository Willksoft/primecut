# Textos, audio y unidades

## 2. Dónde va cada texto respecto a la persona

Es lo que más se falló. Como en el ejemplo:

- **Palabras grandes: detrás de la persona** (`detras: true`, capa «Detrás: …»), con su **base en lo alto de la cabeza y los hombros**; ella las tapa en parte («Luxury», «different», «Effort», «Clients»).
- **Palabras pequeñas: delante**, una a una, **bajo la barbilla** (cuello y pecho; «comes», «to me», «same»). **Nunca sobre la cara.** Blanco sobre camisa blanca se lee solo con sombra suave: no te pases de pequeño.
- **Paneles y tarjetas: encima de la cabeza**, casi tocándola, no sobre la cara ni el cuerpo. Una tarjeta de Instagram solo sale si lo que dice la persona la pide.
- **Calcula las alturas por plano**, no a ojo: con la persona medida (cabeza arriba, barbilla, hombros) y la transformación de cada plano (`poner` = dónde cae la cara de la toma). Para la toma de la agente: plano general (cara en 0,33): grande 0,28 · detrás pequeño 0,315 · delante 0,435; plano medio (cara en 0,42): grande 0,355 · detrás pequeño 0,385 · delante 0,555.
- **Lo que se queda tapado a medias se tiene que seguir leyendo.** Si la cabeza se come la palabra clave entera, muévela al hombro (derecha o izquierda) o súbela un poco; no la dejes en la frente. El rosa pálido sobre cielo azul pálido no se ve: sube el tono (el ejemplo tiene fondos oscuros).
- **Un texto que cruza un cambio de plano** se mueve con las claves **escondido bajo el efecto del corte** (la cabeza cambia de altura de un plano a otro).
- **Un plano muy cerrado** (zoom ≥ 2) deja a la persona enorme: los textos «detrás» quedan casi tapados. Usa planos generales o medios (1,0 a 1,7) para los textos grandes.

Errores que salieron: palabras en el cielo, lejos de la cabeza (no daban el efecto de estar detrás); paneles sobre la cara en los planos cerrados; textos en el centro de la imagen sobre el pecho blanco, ilegibles.

## 3. Audio y texto: de dónde salen

- «Usa **el propio audio** del video original y **lo que ella dice**» = el audio de **la toma** y su transcripción, con los efectos del ejemplo. `primecut_acciones` con `{"accion":"transcribir","idioma":"auto"}` da cada palabra con su segundo; agrupa palabras de relleno («I see a») y separa las que mandan. La duración la marca la toma (no la del ejemplo).
- Si recreas el ejemplo con su audio, los labios no coinciden con otra toma: díselo a la persona.
- Cada plano de la toma con `volumen: 1` y `desde` = `en`: así el audio sigue continuo entre cortes. Comprueba el resultado midiendo: correlación cruzada con el audio original (0,97 con desfase 0 ms es lo esperado) y volumen medio igual. **El sonido no se oye**: no digas que suena bien.

## 4. Unidades y solapes

- `x`, `y`: centro, de 0 a 1 **del ancho y del alto**. `ancho`, `alto`: fracción del **alto**; `letra`, casi (abajo). En 9:16 el cuadro mide 0,5625 de ancho: un texto de ancho `a` (en alto) ocupa `a / 0,5625` del ancho.
- Esa mezcla de unidades hizo que **dos textos de una cápsula se pisaran** (se calcularon centros como si fueran de alto). Calcula el ancho de cada texto, cuenta mitades y deja margen entre centros.
- `x` e `y` de una capa se quedan entre 0 y 1: para sacarla del cuadro usa el desplazamiento en `claves`.
- Quita los espacios de principio y fin de cada línea de un texto (los no separables `\u00a0` sí se conservan).
- Una capa con `sigue` mide su movimiento contra el del padre **en el instante en que ella empieza**: empieza a la vez que el padre y entra o sale solo con opacidad.
- Caben **64 capas simultáneas** (la skill decía 32). Haz que cada escena termine justo donde empieza la siguiente.
- **La letra en píxeles es `letra × mín(alto, 1,2 × ancho)`**: en 16:9 y 1:1, `letra × alto`; en 9:16 (1080×1920), `letra × 1296`. Una letra de 87 px del original es `letra: 87/1296`; con `/1920` salió 1,48 veces pequeña. Cada carácter mide ≈ 0,62 de esos píxeles (≈ 0,7 en negrita). Calíbralo con un cuadro.
- En 9:16, 4:5 y 1:1 mira el texto más ancho: si se parte en dos líneas pisa lo de debajo. Encoge la letra (los estilos «brillo-…» ya se ajustan solos al formato).
- Un texto con entrada se ve **a medias mientras entra** (o sale): `primecut_ver_cuadros` y `primecut_comparar` lo dicen en «aMedias». No es un corte: no le quites la entrada; si el original ya lo enseña entero en ese instante, acorta `tiempoAnim`.
- **Para subir una capa ya puesta** (un texto tapado por una tarjeta), edítala con `{"editar": "Texto", "encima": "Tarjeta"}`: aunque las pistas estén llenas se abre hueco; no hace falta borrarla y crearla otra vez.

## 5. Quitar fondo (recortar a la persona)

- `primecut_quitar_fondo` analiza **una vez** por video (≈ 0,4 s por cuadro en un portátil de 4 núcleos; 8 min para 40 s a 30 cuadros) y los demás clips del mismo video reutilizan el recorte. Con el equipo ocupado tarda más del doble: no lances otra cosa pesada a la vez.
- `analizar` deja la imagen entera (para «detrás de la persona»); `quitar` la deja recortada. Para textos detrás usa `analizar` y `detras: true` en la capa.
- **Volver a aplicar capas con `--reemplazar` borra el recorte**: vuelve a analizar. Los proyectos generados por script llevan un paso `--fondo` para eso.
- El análisis **guarda rutas completas** en el proyecto: relativízalas a la carpeta del proyecto (el recorte queda en `generados/`). Si analizas en una carpeta que luego se borra, el proyecto apunta a un sitio que ya no existe.
- Es un modelo de retrato: no se ha probado con objetos, animales ni grupos. Hay un resplandor fino del cielo en el contorno de la cabeza y algo de ruido en pantalones y pies (ajuste «halo»).

