# Plugins

Un plugin es una herramienta automatizada: unos ajustes (con vista previa en la aplicación) y unas acciones que se aplican de un golpe, como los paneles de los paquetes de After Effects. Salen en el módulo «Plugins» de la aplicación. Los de serie no se borran. Los propios viajan en la biblioteca propia, que se exporta e importa con todo lo demás. Cualquiera puede crear los suyos: en la aplicación con «Crear» (sin código; pestaña «JSON» para lo demás) y una IA con crear.

## Usarlos

- `primecut_plugins {accion:"listar"}`: los de serie y los propios (los propios, primero).
- `{accion:"ver", plugin}`: sus ajustes con los valores posibles, y lo que hace con los de partida.
- `{accion:"probar", plugin, ajustes}`: en qué se convierte con esos ajustes, sin tocar ningún proyecto.
- En capas.json, una capa con `"plugin":"id"` y `"ajustesDelPlugin":{…}`:
  - Si el plugin **cambia una capa** (barrido de píxeles, animación de texto), va junto a la capa nueva o con `editar`: `{"tipo":"forma","forma":"rect","en":0,"hasta":4,"plugin":"barrido-de-pixeles","ajustesDelPlugin":{"direccion":"upright","cuando":"inout"}}`.
  - Si **crea su capa** (contador, carrusel, cursor, título), la capa es esa; lo que pongas (`en`, `hasta`, `x`, `y`, `pista`…) manda: `{"plugin":"contador","ajustesDelPlugin":{"hasta":472,"simbolo":"%","lado":"despues"},"en":0,"hasta":4}`. No va con `editar` ni `principal`.
  - Si pone una **transición** (barrido de píxeles con `cuando:"corte"`), va con `"principal": n` (el clip de la pista principal donde corta).

## De serie

`barrido-de-pixeles`, `cuadricula` (baldosas que aparecen una tras otra en el orden elegido: fila, columna, serpiente, diagonales, aleatorio, espiral, ajedrez, del centro o de las orillas; cuadrícula 2×2, 3×3, 4×4 o 5×3; `cuando` `corte` la pone de transición entre clips, y `in`, `out` o `inout` de entrada y salida con espaciado y esquinas), `animacion-de-texto` (subir, caer, mezclar letras, estirar, desvanecer, de lado, crecer, encoger, desenfoque…; por letra, palabra, línea o todo), `contador` (número que rueda con símbolo delante o detrás), `carrusel`, `cursor-y-clic` y `titulo-animado`. Sus ajustes exactos, con `ver`.

## Crear uno: `{accion:"crear", definicion}`

```json
{
  "id": "entrada-rapida", "nombre": "Entrada rápida", "grupo": "Mis plugins", "descripcion": "Aparece con un fundido corto", "autor": "Ana", "version": "1.0",
  "ajustes": [
    {"id": "cuando", "tipo": "opciones", "nombre": "Cuándo", "valor": "in", "opciones": [["in", "Entrada"], ["out", "Salida"]]},
    {"id": "segundos", "tipo": "deslizador", "nombre": "Duración", "valor": 0.4, "min": 0.1, "max": 2, "paso": 0.05, "unidad": "s"}
  ],
  "acciones": [
    {"si": {"cuando": ["in"]}, "capa": {"animacion": {"entrada": {"animacion": "fade", "segundos": "{segundos}"}}}},
    {"si": {"cuando": ["out"]}, "capa": {"animacion": {"salida": {"animacion": "fade", "segundos": "{segundos}"}}}}
  ]
}
```

- **Ajustes** (`tipo`): `direccion` (flechas; sin `opciones` trae las 6 del barrido), `opciones` (botones), `fichas` (cuadrícula con vista previa de cada opción), `deslizador` (`min`, `max`, `paso`, `unidad`; con `"%"` el valor va de 0 a 1 y se enseña por cien), `numero`, `color` (`#rrggbb`), `interruptor` (true/false) y `texto`. `opciones` admite `"valor"`, `["valor","Nombre"]` o `{valor, nombre, icono}`. Con `"si": {"otroAjuste": ["valor", …]}` un ajuste solo se ve cuando otro vale eso; mientras no se ve, cuenta su valor de partida.
- **Acciones** (cada una con su `si` opcional):
  - `capa`: se mezcla en las capas elegidas. Lleva `animacion` (`entrada`, `salida`, `durante`, cada una con `animacion`, `segundos`, `cantidad`, `color`, `curva` y, en los barridos de píxeles, `bordes`, `suavidad` y `tinte` de 0 a 1), las animaciones de texto `entrada`, `salida` y `bucle` (`"efecto|unidad|orden"` o solo el efecto) y `tiempoAnim`.
  - `nuevaCapa`: una capa nueva en el cursor. Es una `pieza` (con `texto`, `segundoTexto`, `valor`, `colores`, `diseno`, `cada`, `tamano`, `velocidad`, `segundos`) o un `texto`, y admite también `animacion`, `entrada`, `salida`, `bucle` y `tiempoAnim`.
  - `corte`: `{"transicion":"k-…","segundos":0.6}` en el corte del clip elegido.
- **«{id}»** pone el valor de ese ajuste. Si es lo único del texto, conserva su tipo (número o sí/no). Dentro de otro texto (`"k-pw-{direccion}"`), se pone como texto.
- Antes de guardar se revisa cada opción: las animaciones, piezas y transiciones que pide tienen que existir (búscalas con `primecut_catalogo`: `animacionesDeClip`, `animaciones`, `piezas`, `transiciones`), y cada «{id}» tiene que ser un ajuste. Un id de serie no se puede usar; el mismo id de uno propio lo cambia.
- `{accion:"quitar", plugin}` borra uno propio.

## Instalar y compartir

Un plugin se comparte como un archivo **`.pcp`** (Prime Cut Plugin), el formato propio: un zip con `plugin.json` = `{"formato":"primecut-plugin","version":1,"plugins":[…]}`. Con doble clic en un `.pcp` se abre Prime Cut Pro (o la ventana ya abierta) y pregunta «¿Instalar este plugin?». Un plugin no ejecuta código: solo combina animaciones, piezas y transiciones, y antes de entrar se revisa igual que al crearlo. Los `.json` sueltos (un plugin, una lista o `{"plugins":[…]}`) siguen valiendo.

- Cada plugin puede llevar `autor` y `version` («1.0», «1.2», «2.0.1»). Al instalar uno con el mismo id que ya tienes, avisa de que es una actualización («de la 1.0 a la 1.1»).
- **En la aplicación**, «Plugins» → «Instalar»: elegir el `.pcp`, arrastrarlo al módulo o pegar su texto. También se instala copiándolo en la carpeta `Documentos\Prime Cut Pro\Plugins`: se instala solo al abrir el módulo, y para actualizarlo basta copiar encima el nuevo. En la ficha de cada plugin, «Exportar» guarda su `.pcp`, «Copiar» deja su JSON en el portapapeles y «Editar» (o «Copiar y editar» si es de serie) lo abre en el creador, con Autor y Versión.
- **Una IA**: `{accion:"instalar", archivo}` instala un `.pcp` o `.json` (dice cuáles eran actualizaciones); `{accion:"exportar", plugin, archivo}` guarda un `.pcp` (o un `.json` si la ruta acaba en `.json`). Los de la carpeta `Plugins` ya salen en `listar` y se usan en capas.json; se quitan borrando su archivo.
