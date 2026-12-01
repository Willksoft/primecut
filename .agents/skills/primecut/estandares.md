# Estándares de motion graphics de Prime Cut Pro

Lo que hace que un video salga como nuestras plantillas y no como «capas puestas». Son reglas con números, sacadas de `tpl-lanzamiento`, `tpl-botones`, `tpl-producto` y de las recreaciones. Si dudas, **abre una plantilla y mírala** antes de montar (más abajo).

## Aprende de lo ya hecho (hazlo siempre primero)

1. `primecut_plantillas` y `primecut_desde_plantilla` con la más parecida a lo que te piden (`tpl-lanzamiento` vertical, `tpl-botones` 4:5, `tpl-producto` apaisado; hay más).
2. `primecut_ver` con `capa: N` te cuenta cada capa **con las mismas palabras que usas tú** (claves, curvas, material, tamaños). Copia su forma de hacer las cosas, no la inventes.
3. `primecut_catalogo` con `que: "biblioteca"`: elementos, estilos de texto, acabados y movimientos ya hechos que puedes poner tal cual (`{"elemento": "…"}`).
4. `primecut_ver_cuadros` de la plantilla en varios segundos, y compara con tu resultado.

## Ritmo y tiempo

- **Escena:** 2,5 a 4 s (las plantillas, 3 a 3,4 s). Cada escena acaba **quieta** un momento antes de la siguiente.
- **Lectura:** cuenta 0,25 s por palabra y nunca menos de 1,2 s con el texto entero a la vista.
- **Entrada:** 0,5 a 0,7 s, frenando (`bezier [0.16,1,0.3,1]`). **Salida:** más corta, 0,3 a 0,4 s.
- **Escalonado:** cada elemento 0,1 a 0,2 s después del anterior (titular 0,1, bajada 0,35, tres tarjetas 0,5 / 0,65 / 0,8). Nada entra todo a la vez.
- **Como mucho 3 cosas moviéndose a la vez.** Lo demás, quieto.
- Un gesto fuerte por escena; el resto acompaña.

## Cómo entra cada cosa (las 4 de las plantillas)

| Entrada | Claves | Para |
|---|---|---|
| Sube | desde `y` +0,07 con `opacidad` 0 y curva que frena, 0,6 s | titulares, bajadas |
| Crece | `escala` 0,4 → 1 con `bezier [0.34,1.45,0.64,1]` (se pasa y vuelve), 0,6 s | tarjetas, muestras, iconos |
| Desde un lado | `x` −0,12, `opacidad` 0 | filas y listas |
| Aparece | solo `opacidad` | direcciones, textos finos |

Con curvas que se pasan (`[0.34,1.56,0.64,1]`) solo en lo **divertido**; en lo serio, frena sin pasarse.

## Fluidez (obligatorio)

- Todo lo que se mueve lleva **desenfoque de movimiento** (viene puesto si usas `claves`, `trayecto` o `sigue`).
- **Los cambios de pantalla nunca en corte seco:** en la principal, transición de la categoría «Cámara»; entre escenas hechas con capas, una capa `ajuste` de 0,5 s centrada en el corte (`a-dolly`, o `a-moved` para barrido de lado) con la fuerza subiendo y bajando (guía, «Fluidez»).
- Sonido del corte: el barrido, 0,1 s **antes** del corte; el golpe, justo **en** el corte.

## Composición

- **Márgenes:** texto dentro de 0,08 a 0,92 del ancho y de 0,1 a 0,9 del alto. En vertical (9:16) deja libre el 12 % de arriba y el 15 % de abajo: lo tapan las redes.
- **Tamaños de letra** (fracción del alto): titular 0,05 a 0,075 en vertical y 0,045 a 0,07 en apaisado; bajada 0,03 a 0,035; etiquetas 0,022 a 0,03. **Dos tamaños por escena, no más.**
- **Letra:** una familia (Inter o DM Sans), titulares en negrita, resto normal. Texto claro sobre fondo oscuro o al revés: contraste alto.
- **Centrado y alineado:** lo que va en fila, a la misma `y`; lo que va en columna, a la misma `x`. Separaciones iguales (en las plantillas, 0,13 del alto entre filas).
- **Fondos:** degradados `bg-g-*` lentos (`velocidad` 0,6), o papel blanco y limpio. Negro puro solo si lo es la interfaz.
- **Profundidad:** sombras suaves (`propiedades.sombra` con `suavidad` 0,02), cristal **sobre foto o fondo** (nunca sobre negro: no se vería), y material en lo importante (un degradado o un metal), no en todo.
- **Contenido real:** ninguna tarjeta ni interfaz vacía. Textos legibles, fotos de `muestra:` o `cara:` o del usuario. Nada de formas de relleno, confeti ni rayos.

## Reglas de oro

- **Cada diseño una vez:** si solo cambia el color o el fondo, es un ajuste (`colores`, `diseno`), no otra pieza.
- **Una paleta por video:** 1 color de acento, 1 neutro claro, 1 oscuro.
- **Nombra las capas** («Tarjeta 1: fondo»): así se pueden retocar y entran en la biblioteca.
- Recreando un video: textos y letra **como el original**, y lo que cambies (marcas, nombres) lo dices.

## Revisión (antes de dar nada por bueno)

1. Cuadros **en mitad** de cada gesto y de cada cambio de escena, no solo al final de cada uno.
2. Busca: textos montados o cortados, algo fuera del margen, cosas tapadas, saltos, huecos sin nada, cristal sobre negro.
3. Corrige y **vuelve a mirar después del último cambio**.
4. Cuenta qué quedó distinto y qué no pudiste comprobar (el sonido no lo oyes).
