# Trabajar rápido (menos pasos, menos contexto)

Esta guía resume lo que evita dar vueltas. Para recrear un video, el recorrido manda: lee `recrear`.

## Estudiar una vez

`primecut_estudiar {video}` ve cortes duros **y** cambios suaves (fundidos, barridos y contenido que cambia sobre el mismo fondo). Ninguna escena queda de más de 4,5 s sin partir por su mayor cambio, y la respuesta trae **varios cuadros por escena** (principio, medio y final) con su segundo, en pocas hojas. Los textos con OCR se leen en **todas** las escenas, en varios momentos de cada una.

**Una sola llamada**: trae el detalle de todas las escenas. No la repitas escena por escena ni saques cuadros a mano para cada capa; `escena: N` solo para ver más grande una duda. Si el video es tan largo que se recorta, lo dice (los textos nunca se quitan).

## Pistas sin pelearse

En `primecut_capas`, `pista` es una preferencia, no un muro. Si falta, está ocupada o no vale, la capa va sola a la pista libre más cercana y la respuesta trae un `aviso` en una línea. El orden se dice:

- por el **orden de la lista**: la primera capa va debajo y las siguientes encima;
- con `encima: true` (arriba de lo que coincida) o `debajo: true`;
- con `encima: "Otra capa"` o `debajo: "Otra capa"` para ponerse justo al lado de esa capa.

Si de verdad se acaban las pistas, agrupa las capas en un clip compuesto o haz que no coincidan en el tiempo: el error lo explica.

## Ver sin llenar el contexto

- `primecut_ver` da un **resumen** (una fila corta por capa, totales por tipo). El detalle se pide con `capa: N` o un tramo con `desde`/`hasta`.
- `primecut_ver_cuadros` y `primecut_comparar` traen menos cuadros por defecto: súbelos solo cuando haga falta mirar un gesto.
- `primecut_guia` con tema `piezas` da un **índice por familias**; pide una familia con `grupo: "Cristal"` o busca con `buscar: "orbe"`.
- `primecut_revisar` junta en un solo aviso lo que se repite en muchas capas: no lo leas treinta veces.

## Nombres que valen

Si un dato se llama de otra forma corriente, se acepta: `salida` es `destino` en `primecut_audio_del_video` y en las exportaciones; en un elemento de biblioteca, `nombre` y `hasta` se aceptan (prefijo de nombre y final del tramo). No hace falta volver a escribir la orden entera.
