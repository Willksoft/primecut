# Recrear un video de motion graphics (recorrido corto)

Lee **solo esta guía** para empezar. Las demás (`lecciones`, `estandares`, `tecnicas`, `piezas`, `formato`) se consultan si hacen falta: no las vuelques en el contexto.

## Empieza por el borrador

1. `primecut_borrador {video, proyecto}` (1–4 min): monta fondos, figuras con su movimiento, orbes, iconos, campos de puntos, textos con su segundo y el audio. **Es la base: no lo rehagas ni uses `reemplazar`**, y no vuelvas a medir lo que ya salió bien.
2. `primecut_cadencia {video}`: qué cuadros traen imagen nueva, los cortes y el ritmo de cada tramo. Si va a 12, 16 o 24 imágenes por segundo, mide cada imagen una vez (su primer cuadro) y pon ahí las claves, quietas hasta la siguiente (`curva: "mantener"`, medio cuadro antes; `constante` es lineal); en transiciones y gestos, cada cuadro.
3. Mira con `primecut_comparar {cuadros:[…]}` (cuadros exactos; `zona` amplía un detalle y su «mover» dice cuánto correrlo; con `tinta: true` en un texto, su `letra`, peso y espaciado) y arregla con `primecut_cambiar`, `primecut_quitar` y `primecut_capas`: primero `porHacer`, luego textos mal leídos, letra y lo que falte. Varias capas de una vez: `primecut_ver {capas:[…]}`.
4. `primecut_revisar {proyecto, referencia}` y corrige hasta que **apruebe**, cuatro vueltas como mucho. Termina con `primecut_fidelidad`.
5. Con `pantallaGrabada` (pantalla filmada) el decorado ya está: trabaja escena a escena sobre cada `Pantalla N` (`recrear-detalle`).

Deja de perseguir el número cuando la media suba menos de **0,005 de SSIM**; no le des más de **la cuarta parte** del tiempo. Primero orden, tiempos, textos y colores. Para repartir escenas entre agentes: `primecut_estudiar`, `primecut_escenas` y `primecut_unir`.

## Prohibido

- **Nada de recortes, capturas ni fotogramas del video de referencia** como imágenes, logos, interfaces ni texturas. Todo se reconstruye con textos, formas, piezas, materiales y fotos del catálogo para que se pueda editar.
- Si falta una pieza, **créala** con `primecut_crear_pieza` (guía `crear`). Si algo no se puede reconstruir ni así, **dilo** y anótalo en el `LEEME` del proyecto como `FALTA: …`.

## A mano (si el borrador no sirve, o para rehacer una escena)

1. **Analiza** (`primecut_analizar_video`) y apunta una línea por escena (inicio, fin, qué se ve, qué se mueve). Si el contenido va en un marco, usa siempre el mismo `recorte`.
2. **Mide** con `primecut_medir` (centro, tamaño, colores, esquinas, tipo) y hojas de `primecut_cuadros_video` con los `cuadros` de la cadencia.
3. **Ajusta con números** con `primecut_ajustar` (si no la ves, por `primecut_mas`): `degradado` da paradas y bandas listas (con varios cuadros, cómo se estira y se desplaza, en claves); `circulo`, centro y radio a subpíxel, borde difuminado y relleno; `lineas`, una retícula con su opacidad; `bordes`, tarjetas con su desenfoque.
4. **Elige piezas por la vista** con `primecut_muestrario`, no por el nombre. Busca antes de dibujar (logo de app: `nv-appicon` con `fondoDeLaPieza: false`; icono de línea: forma `icon-…`; widgets de iOS: `wg-…`, guía `interfaces`).
5. **Crea el proyecto** con el formato del video (`primecut_nuevo`) y su audio (`primecut_audio_del_video` + capa `sonido`).
6. **Monta una escena cada vez** con `primecut_capas`: fondo primero, `nombre` en cada capa, sin solapar escenas. Formas y textos sueltos para lo que se pueda dibujar; piezas solo para lo que no.
7. **Lo que se mueve**, con `primecut_seguir` (recuadro inicial): da `claves` listas y avisa si lo pierde.
8. **Compara la escena** con `primecut_comparar` en sus cuadros y corrige con `editar`; al final, `primecut_revisar` entero.

## Unidades

- `en`, `hasta`: segundos del video. También el `en` de cada clave de `claves` y `animar`: no se cuentan desde la capa.
- `x`, `y`: **centro**, 0 a 1 del ancho y del alto.
- `ancho`, `alto` de una forma y `letra` de un texto: **fracción del ALTO**. El ancho completo es 0,5625 en 9:16, 0,8 en 4:5, 1 en 1:1 y 1,778 en 16:9.
- De píxeles de un cuadro `W×H`: `x = px/W`, `y = py/H`, `ancho = anchoPx/H`, `alto = altoPx/H`. `propiedades.desenfoque`: sigma en altos.

## Trampas conocidas

- No midas a 4 cuadros por segundo: cada imagen de la cadencia, y cuadro a cuadro en cada gesto.
- Casi nada es lineal: entra frenando (`[0.16,1,0.3,1]`), sale acelerando; escalona entradas 0,05–0,15 s.
- `x` e `y` se quedan entre 0 y 1: para sacar algo del cuadro usa el desplazamiento en `claves`.
- Los textos no se montan: comprueba anchos y cambios de línea.
- Sin cortes secos donde hay transición, ni transición donde corta en seco.
- Mide colores y letras; no los supongas. La letra se replica con `comparar-fuentes.py`.
- Respeta el audio; no puedes oír: no digas que suena bien.
- Si exportas (solo si lo piden), mira cuadros del archivo y cuida el disco.
- Caben 64 pistas por proyecto y 64 por compuesto: parte los grupos grandes.
- Corte seco de cámara o de claves: dos claves a una milésima.
