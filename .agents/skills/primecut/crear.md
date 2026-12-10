# Crear una pieza propia con código

Úsalo **solo** cuando el catálogo (`primecut_catalogo`) y el muestrario (`primecut_muestrario`) no tengan lo que hace falta. Si es una forma, un texto, una tarjeta o una interfaz, casi siempre se puede montar con capas normales (mejor: se reutilizan). Una pieza propia es para lo que pide dibujo propio: partículas con profundidad, un degradado que fluye, una tarjeta con una animación que no existe.

La persona que usa la pieza **no sabe programar**. Declara los valores importantes con `ajuste…`: el inspector le enseña deslizadores, colores, interruptores y campos, y no necesita abrir el código.

```text
primecut_crear_pieza { proyecto, nombre, codigo, texto, segundoTexto, colores, valor, fotos, en, hasta, x, y, tamano, ajustes }
primecut_crear_pieza { proyecto, editar: capa, codigo }
primecut_crear_pieza { proyecto, editar: capa, ajustes: { "Tamaño": 180, "Color": "#ff7a18" } }
```

Antes de guardar se ejecuta con un lienzo simulado: devuelve `error` con línea y columna, `pasos`, los `ajustes` que declara (nombre, tipo, valor, rango u opciones) y avisos (no dibujó nada, se sale del cuadro, no declara ajustes). Si el guion no declara ninguno, la persona solo podrá tocar los literales de nivel superior que se ofrecen solos (y con menos control), así que declara los que importen. Con `ver: [0.5, 2]` añade la hoja de cuadros de la aplicación; con `guardarComo` la deja en la biblioteca propia (sale en `primecut_catalogo`, `que: "biblioteca"`, y en el muestrario con `piezas: [{ elemento: "mi-…" }]`).

## Lo que ve el guion

Es el cuerpo de una función que dibuja **un cuadro**. Se ejecuta en cada cuadro:

- `t`: segundos desde que empieza la capa (ya con la velocidad). `dur`: lo que dura.
- `W`, `H`: el cuadro. `H = 1000` y `W = 1000 × proporción` (1778 en 16:9, 562 en 9:16).
- `g`: el lienzo. Origen arriba a la izquierda. `x = y = 0,5` en la capa no desplaza; `tamano` escala.
- `texto`, `segundo`, `lineas` (las líneas de `texto`), `valor`, `colores` (lista) y `color` (el primero).
- Ayudas: `limitar`, `mezclar`, `fase`, `suave`, `entra`, `sale`, `rebote`, `azar(n)` (repetible), `ruido(x)`, `rgba(color, alfa)`, `mezclarColor(a, b, k)`, `enTiempo(lista, t, columna, siNoHay, curva)` (abajo), `fuente(tamaño, peso, familia)`, `escribir(texto, x, y, tamaño, color, peso)`, `medirTexto`, `partir(texto, ancho, tamaño)`, `circulo(x, y, r, relleno, trazo, grosor)`, `caja(x, y, w, h, radio, relleno)`, `linea(x1, y1, x2, y2, color, grosor)`, `brillo(x, y, r, color, alfa)`, `sombra(color, desenfoque, dx, dy)`, `desenfoque(px)`, `modelo(0, x, y, alto, {giro, inclinacion…})` (un modelo 3D, con `modelo3d` en la capa: ver `capas-3d`), `foto(i, x, y, w, h, radio)` (las fotos de la capa: rutas o del catálogo, «muestra:nombre»).
- `Math` (sin `random`), los métodos normales de listas y textos (también `sort`), `toFixed` en números, `String(x)` y `Number(x)`. Para cambiar una variable, declárala con `let`.
- **Agujeros:** con `g.globalCompositeOperation = 'destination-out'` lo que dibujas borra lo que la pieza ya pintó; la pieza pinta en su propio lienzo, así que por el hueco se ve lo de detrás (una estrella hueca en un logotipo).
- **Desenfoque de movimiento:** lo pone la aplicación promediando varios instantes (no dibujes estelas a mano). Calcula las posiciones solo con `t`, sin guardar nada entre cuadros. Se ajusta con `estela` (3 en las piezas propias; 0 a 6) en `primecut_crear_pieza`: súbelo para partículas, y a 1 o 0 si hay texto que deba leerse mientras corre.

Unidades: multiplica lo que midió `primecut_medir`: `x * W`, `y * H`, `ancho * H`.

## Ajustes: controles sin código

Estas ayudas devuelven el valor actual y **declaran un control** en el inspector. La persona lo cambia ahí; el guion no se reescribe y el valor se guarda en el proyecto (también al duplicar y al guardar la pieza en la biblioteca).

- `ajuste(nombre, valorDeFabrica, mínimo, máximo, paso?)` → deslizador con su número.
- `ajusteColor(nombre, '#rrggbb')` → selector de color.
- `ajusteTexto(nombre, 'texto')` → campo de texto (varias líneas si el valor las tiene).
- `ajusteSiNo(nombre, true)` → interruptor de sí/no.
- `ajusteOpcion(nombre, 'a', ['a', 'b'])` → lista desplegable; el valor de fábrica tiene que estar en la lista.
- `ajustePunto(nombre, x, y)` → `{x, y}` de 0 a 1; además de dos campos, se arrastra con un tirador sobre el visor.

**Una animación que la persona pueda cambiar:** `const r = enTiempo(ajusteTexto('Radio en el tiempo', '0:0.07 1.2:0.12'), t) * H`. La lista es «segundo:valor» separados por espacios (o una lista `[[s, v], …]`); con más columnas («s:v1:v2») elige con `columna` (1, la primera). Antes de la primera clave vale la primera; sin claves, `siNoHay` (0). `curva`: `'lineal'` (por defecto), `'mantener'` (quieto hasta la siguiente, para lo animado a pocos cuadros por segundo) o `'suave'`. Un ajuste de texto guarda 500 caracteres: deja solo las claves que la recta entre sus vecinas no explica.

Reglas: máximo 40 ajustes por pieza; un ajuste declarado dos veces (o dentro de un bucle) cuenta una sola vez; los nombres van en español y se leen en el inspector. Si un valor guardado no vale, vuelve al de fábrica. Desde `primecut_capas` los mismos valores van en `controles`: una pieza reutilizada en varias capas (copias, ecos, versiones) con ajustes distintos en cada una. **No** uses `ajuste…` para cosas que ya llegan por `texto`, `segundo`, `color`, `colores` o `valor` si no hace falta: duplicarías el control.

Si el guion no declara ninguno, se ofrecen solos los `const`/`let` de nivel superior con un literal (número, color, texto o sí/no) que no se reasigne. Cambiarlos reescribe ese literal en el código; es el último recurso, no lo que se espera de una pieza nueva.

## Límites y reglas

- Guion de 20.000 caracteres; ~400.000 pasos, 20.000 dibujos, 64 llamadas de profundidad, listas de 20.000 y textos de 10.000.
- Lista blanca: `let`/`const`, `if`, `for`, `for of`, `while`, `break`, `continue`, `return`, funciones y flechas, listas, objetos, desestructuración y `spread`. **No** hay `this`, `new`, `class`, `async`, `await`, regex, `try`, `throw`, `import` ni `eval`; tampoco `Number.isFinite` ni `Number('0x…')`: un número finito cumple `v - v === 0`.
- El lienzo solo deja sus métodos y propiedades permitidos. Para la letra usa `fuente(...)` o `escribir(...)`; para desenfocar, `desenfoque(px)`. Nada de azar del sistema: `azar(n)`.
- Si el guion falla, la capa enseña un aviso y el proyecto sigue. Corrígelo con `editar`.


Los ejemplos completos están en «crear-ejemplos».
