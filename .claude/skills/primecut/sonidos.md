# Sonidos bajo demanda

La biblioteca de sonidos puede tener un **catálogo remoto**: se ve la lista sin tener los archivos y cada sonido se descarga solo cuando se pide. Así una plantilla puede ofrecer un paquete grande sin llenar el disco de nadie. Lo que ya está descargado aparece en la biblioteca normal de sonidos.

## Dónde se busca el catálogo

1. La ruta de la variable de entorno `PRIMECUT_REMOTE_SOUNDS`, si existe.
2. Si no, `sonidos-remotos.json` dentro de la carpeta de sonidos del usuario (`Documentos/Prime Cut Pro/Sonidos`, o `PRIMECUT_SOUNDS`).

Sin catálogo no hay error: la lista sale vacía y todo queda como antes. El repositorio **no** trae ningún catálogo real ni ningún sonido remoto.

## Formato

Archivo JSON en UTF-8, versión 1:

```json
{
  "version": 1,
  "base": "https://ejemplo.com/sfx/",
  "sounds": [
    {
      "group": "Cinematic Booms",
      "name": "Boom 001",
      "file": "01 Cinematic Booms/Boom 001.mp3",
      "bytes": 71234,
      "sha256": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
    }
  ]
}
```

- `base`: la carpeta de la que cuelgan los archivos. Solo `https://`; se admite `http://` si el host es `localhost` o `127.0.0.1` (pruebas). Se trata como carpeta: si no acaba en `/`, se añade. No lleva usuario, contraseña, `?consulta` ni `#ancla`.
- `file`: ruta relativa con `/`, sin segmentos vacíos, `.` ni `..`, y sin `\` ni `:`. Cada segmento se codifica al construir la URL. Tiene que quedar debajo de `base`.
- `group` y `name`: nombres de archivo válidos en Windows: sin `/ \ : * ? " < > |` ni caracteres de control, sin `.` ni `..`, sin terminar en punto o espacio, sin nombres reservados (`CON`, `PRN`, `AUX`, `NUL`, `COM1`-`COM9`, `LPT1`-`LPT9`) y como mucho 120 caracteres.
- `bytes`: entero mayor que 0 y como mucho 52 428 800 (50 MB).
- `sha256`: 64 caracteres hexadecimales en minúsculas.
- La extensión de `file` tiene que ser `.mp3`, `.wav`, `.m4a`, `.ogg`, `.flac`, `.aac` u `.opus`.

Una entrada que no cumpla se ignora y las demás siguen valiendo. Un catálogo ilegible o con una `version` distinta de 1 da lista vacía y un error en español.

## Descarga

Se baja a `<destino>.parte`, se corta si supera los `bytes` del catálogo, se comprueban el tamaño y el `sha256` y solo entonces se renombra a `<carpeta de sonidos>/<group>/<name><extensión>`. Si algo falla se borra el `.parte` y se explica en español. No se sigue una redirección a un host distinto del de `base` salvo que sea `https`.

Un sonido ya descargado (existe `<group>/<name>` con cualquier extensión de audio) no sale en la lista de remotos y pedirlo no lo vuelve a bajar.

## Desde el agente

Con la herramienta `primecut_biblioteca`:

- `listarSonidos {buscar?, categoria?, limite?}`: los sonidos que faltan, con `id`, `group`, `name` y `bytes`, y las categorías con `faltan` y su peso total. `buscar` mira el grupo y el nombre; `limite` es 60 por defecto (de 1 a 500).
- `descargarSonidos {ids?, categoria?}`: baja los ids pedidos (el `file` del catálogo) o una categoría entera. Devuelve `rutas` (archivos que quedaron en la biblioteca) y `fallidos` (cada id con su error). Un fallo no impide los demás.

En la consola:

```bash
node agent/cli.ts biblioteca listarSonidos --buscar boom
node agent/cli.ts biblioteca descargarSonidos --ids "01 Cinematic Booms/Boom 001.mp3|01 Cinematic Booms/Boom 002.mp3"
node agent/cli.ts biblioteca descargarSonidos --categoria "Cinematic Booms"
```

(`sonidos` es un atajo del mismo comando: `node agent/cli.ts sonidos listarSonidos`.)

La aplicación ofrece las mismas órdenes por WebView2 (`soundRemote` y `soundDownload`, con como mucho 20 ids por petición) y su interfaz las pinta en la biblioteca de sonidos.

## Importar una carpeta del equipo

Con `importarCarpetaSonidos {carpeta}` se copian a la biblioteca todos los audios de una carpeta y de sus subcarpetas (`.mp3`, `.wav`, `.m4a`, `.ogg`, `.flac`, `.aac`, `.opus`). Nunca se mueve ni se toca el origen.

- La **categoría** es el nombre de la carpeta que contiene directamente cada archivo, también a varios niveles. Los archivos sueltos en la carpeta elegida van a una categoría con el nombre de esa carpeta. Se quita un número inicial seguido de espacio, guion o punto («01 Cinematic Booms» → «Cinematic Booms»); si queda vacío, se deja como estaba. Dos carpetas con la misma categoría se juntan.
- No se pisa nada: si ya existe el mismo nombre y tamaño en la categoría, se salta (repetir la importación no duplica). Si existe con otro tamaño, se copia como «nombre (2).ext», (3)…
- No se siguen enlaces simbólicos ni uniones. Si la carpeta elegida está dentro de la biblioteca de sonidos o la contiene, se rechaza.
- Un archivo que falla (permisos, disco lleno) no detiene los demás. Antes de empezar se comprueba el espacio libre total.

Devuelve `{ added, skipped, failed, categories }`.

```bash
node agent/cli.ts sonidos importarCarpetaSonidos --carpeta "C:/mis-sonidos"
```

En la aplicación es el botón «Importar carpeta…» de la biblioteca de sonidos (mensaje `soundAddFolder`).

## Generar un catálogo

`tools/catalogo-sonidos.mjs` recorre una carpeta con una subcarpeta por categoría y escribe el catálogo con `bytes` y `sha256`:

```bash
node tools/catalogo-sonidos.mjs "C:\mis-sonidos" "https://ejemplo.com/sfx/" sonidos-remotos.json
node tools/catalogo-sonidos.mjs "C:\mis-sonidos" "https://ejemplo.com/sfx/" sonidos-remotos.json --quitar-prefijo "Boom "
```

- `group` es el nombre de la subcarpeta sin el número inicial («01 Cinematic Booms» → «Cinematic Booms»).
- `name` es el nombre del archivo sin extensión y sin el prefijo pedido.
- `file` es la ruta relativa con `/`.
- Las entradas que no cumplan las reglas se saltan y se avisa por la salida de errores.

## Derechos

Publica **solo sonidos que tengas derecho a distribuir**. No subas audio de otras personas, música comercial ni grabaciones sin permiso. Si un sonido viene de una fuente ajena, comprueba su licencia y dilo junto al catálogo. Un catálogo remoto no cambia quién es el dueño del sonido.
