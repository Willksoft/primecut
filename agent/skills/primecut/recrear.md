# Recrear un video de motion graphics (recorrido corto)

Lee **solo esta guía** para empezar. Las demás (`lecciones`, `estandares`, `piezas`, `formato`) se consultan si hacen falta: no las vuelques en el contexto.

## Empieza por el borrador

1. `primecut_borrador {video, proyecto}` (1–4 min): monta solo fondos, figuras con su movimiento, orbes, iconos, campos de puntos, textos con su segundo y el audio. **Es la base: no lo rehagas ni uses `reemplazar`**, y no vuelvas a medir lo que ya salió bien.
2. Mira con `primecut_comparar` por tramos y arregla con `primecut_cambiar`, `primecut_quitar` y `primecut_capas`: primero lo de `porHacer`, luego textos mal leídos, letra y lo que falte. Varias capas de una vez: `primecut_ver {capas:[…]}`; cuadros del video: `primecut_cuadros_video` (no con FFmpeg).
3. `primecut_revisar {proyecto, referencia}` y corrige hasta que **apruebe**, cuatro vueltas como mucho. Termina con `primecut_fidelidad`.
4. Con `pantallaGrabada` (pantalla filmada) el decorado ya está: trabaja escena a escena dentro de la zona, sobre cada `Pantalla N`, y anima cada entrada (`recrear-detalle`).

Deja de perseguir el número cuando la media suba menos de **0,005 de SSIM**; no le des más de **la cuarta parte** del tiempo. Primero orden, tiempos, textos y colores. Para repartir escenas entre agentes: `primecut_estudiar`, `primecut_escenas` y `primecut_unir`.

## Prohibido

- **Nada de recortes, capturas ni fotogramas del video de referencia** como imágenes, logos, interfaces ni texturas. Todo se reconstruye con textos, formas, piezas, materiales y fotos del catálogo para que se pueda editar.
- Si falta una pieza, **créala** con `primecut_crear_pieza` y su guía (`crear`): se guarda en el proyecto, se ve en el inspector y se exporta igual. Si algo no se puede reconstruir ni así, **dilo** y anótalo en el `LEEME` del proyecto con el nombre `FALTA: …`.

## A mano (si el borrador no sirve, o para rehacer una escena)

1. **Analiza** (`primecut_analizar_video`): medidas, duración, cortes, golpes de sonido y hoja de cuadros. Si el contenido va dentro de un marco, usa `recorte` y el mismo recorte siempre.
2. **Apunta el guion**: una línea por escena (inicio, fin, qué se ve, qué se mueve). Los cortes y golpes suelen marcar las entradas.
3. **Mide** cada escena con `primecut_medir` (video o imagen + segundo): centro, tamaño, colores, esquinas y tipo, con una hoja de cajas numeradas. Completa con `primecut_cuadros_video` (`cada: 0.1`) y `primecut_color`.
4. **Elige piezas por la vista** con `primecut_muestrario` (hasta 12). No elijas por el nombre: una «Esfera que escucha» es `se-orb`. Busca antes de dibujar (logo de una app: `nv-appicon` con `fondoDeLaPieza: false`; icono de línea: forma `icon-…`). Si no está, `primecut_crear_pieza` (guía `crear`), con un guion corto y editable.
5. **Crea el proyecto** con el formato del video (`primecut_nuevo`) y su audio (`primecut_audio_del_video` + capa `sonido`). El fondo negro por defecto no es un archivo.
6. **Monta una escena cada vez** con `primecut_capas`: fondo primero, encima lo demás, con `nombre` en cada capa y sin solapar escenas. Usa formas y textos sueltos para lo que se pueda dibujar; piezas solo para lo que no.
7. **Lo que se mueve**, síguelo con `primecut_seguir` (recuadro inicial): devuelve `claves` listas (en, x, y, escala, opacidad) ya simplificadas y avisa si lo pierde. Pégalas en la capa y ajusta.
8. **Compara solo la escena** con `primecut_comparar` (mismos segundos) y corrige con `editar`. Al menos una vuelta por escena.
9. **Revisa entero** con `primecut_revisar` y `referencia`: textos que faltan o no se leen, tamaños, huecos, fondos y recortes (**ERROR**). Corrige y **vuelve a pasarla** hasta que apruebe (cuatro vueltas como mucho): lo que quede va en el `LEEME` como distinto.

## Unidades

- `en`, `hasta`: segundos del video. También el `en` de cada clave de `claves` y `animar`: no se cuentan desde la capa.
- `x`, `y`: **centro**, 0 a 1 del ancho y del alto.
- `ancho`, `alto` de una forma y `letra` de un texto: **fracción del ALTO**. El ancho completo es 0,5625 en 9:16, 0,8 en 4:5, 1 en 1:1 y 1,778 en 16:9.
- De píxeles de un cuadro `W×H`: `x = px/W`, `y = py/H`, `ancho = anchoPx/H`, `alto = altoPx/H`.

## Trampas conocidas

- No midas a 4 cuadros por segundo: usa 10 como mínimo y cuadro a cuadro en cada gesto.
- Casi nada es lineal: entra frenando (`[0.16,1,0.3,1]`), sale acelerando; escalona entradas 0,05–0,15 s.
- `x` e `y` se quedan entre 0 y 1: para sacar algo del cuadro usa el desplazamiento en `claves`.
- Los textos no se montan: comprueba anchos y cambios de línea; deja margen entre centros.
- No dejes cortes secos si el original tiene transición, ni transición donde corta en seco.
- Mide colores y tipografías; no los supongas. La letra se replica con `comparar-fuentes.py`.
- Respeta el audio de la toma y sus tiempos; no puedes oír: no digas que suena bien.
- Si exportas (solo si lo piden), mira cuadros del archivo exportado y cuida el disco.
