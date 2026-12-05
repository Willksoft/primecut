# Exportar con transparencia y letras propias

## Fondo transparente (alfa)

El fondo del proyecto («fondo negro») deja de pintarse y cada elemento conserva su transparencia:
bordes suaves, desenfoques, brillos y textos salen sin halo negro. En la aplicación se activa con
**Exportar → Fondo transparente**. En el visor, el botón **Transparencia (cuadrícula)** enseña dónde
no hay imagen (solo cambia la vista).

Formatos que guardan el alfa:

| Formato | Códec | Preajuste del agente | Uso |
|---|---|---|---|
| MOV | ProRes 4444 (`yuva444p10le`) | `proresAlfa` | Premiere, After Effects, Final Cut |
| WebM | VP9 (`yuva420p`) | `webmAlfa` | Web y navegador |
| Secuencia PNG | carpeta con `frame_00001.png`… | `pngAlfa` | Composiciones por fotogramas |

En el agente: `primecut_exportar` con `transparente: true` (o un preajuste de la tabla) y, si no se
usa preajuste, `formato: "mov"` + `codec: "prores"`, `formato: "webm"` + `codec: "vp9"` o
`formato: "png"`. La secuencia PNG deja una **carpeta**, no un archivo: se abre con «Ver en carpeta».

Lo que no conserva el alfa y se avisa antes de exportar: las **transiciones**, los **modos de fusión**,
las **capas de efectos** y el **cristal**. Quítalos o exporta sin transparencia. El GIF no lleva alfa.
Los preset `sinRecodificar` e `instantaneo` no pueden: hay que recodificar.

## Letras propias

Se importan archivos `.ttf`, `.otf`, `.woff` o `.woff2` (hasta 20 MB) desde el selector de letras
(**Importar letra…**) o arrastrándolos hasta él. Quedan en la biblioteca de la persona, salen en el
grupo **Mis letras** y en `primecut_catalogo` con `que: "fuentes"`.

La letra se identifica en el proyecto como `own:<id>:<peso>:<Nombre>`. La vista previa y la
exportación la dibujan con la misma `FontFace` (se espera a que cargue antes de pintar). El archivo
viaja dentro del proyecto (`fonts`) y en el paquete `.primecutpack`, así que el proyecto se abre en
otro equipo con la misma letra. Si falta, se avisa y ese texto se dibuja con otra.

En el agente: `primecut_biblioteca` con
`{"accion": "importarLetra", "archivo": "C:/ruta/Mi Letra.ttf"}` devuelve `letra` y el valor `fuente`
(`own:…`) que se pone en una capa de texto o en `fuente` de una pieza. Para elegir una letra
instalada en Windows sigue valiendo `sys:Nombre`; para Google Fonts, `web:familia:latin:400-700:Nombre`.
No uses `sys:` en algo que vaya a otro equipo.

## Letras instaladas en Windows

`primecut_catalogo` con `que: "fuentes"` lista las instaladas de verdad (no solo `sys:Nombre`), con
sus `pesos` y `cursiva`, además de las de la aplicación, las importadas y las de Google Fonts. Por
defecto es compacto: dice `total`, enseña una parte y se afina con `buscar` (`limite`, o
`completo: true` para verlas todas). Es la misma detección que la aplicación (`System.Windows.Media.Fonts`),
hecha desde Node con PowerShell y guardada durante la sesión.

Al poner `sys:Nombre`, el agente comprueba que exista: si no, se rechaza y dice las instaladas
parecidas. También rechaza un `peso` o `cursiva` que esa familia no trae (mira `pesos` y `cursiva` del
catálogo). Un proyecto guardado conserva siempre el nombre `sys:` original; si se abre en un equipo
que no lo tiene, la aplicación avisa y ofrece cambiarlo en todas las capas que lo usan. En el selector,
«Actualizar letras» vuelve a leer las instaladas (también aparece una letra instalada con la
aplicación abierta).

### Comparar una tipografía de referencia

`agent/utilidades/comparar-fuentes.py` compara contra las importadas y, con `--instaladas`, contra las
instaladas en Windows (todas o solo las que contengan los nombres que se pasen). Lee la carpeta
`Documents/Prime Cut Pro/Biblioteca propia/Letras` (o la de `--letras`). Hace falta Python con Pillow y
numpy; lee `.ttf`, `.otf` y colecciones `.ttc` (no `.woff`/`.woff2`).

```
python agent/utilidades/comparar-fuentes.py recorte.png "Texto" --color "#e4babd" --fuentes poppins --instaladas "Segoe UI" Arial
```

## Comprobar el alfa

`ffprobe -v error -select_streams v:0 -show_entries stream=pix_fmt -of default=nw=1 archivo.mov`
debe decir `yuva444p10le` (ProRes), `yuva420p` (WebM) o `rgba` (PNG). Fuera de los elementos el alfa
es 0, dentro 255 y en los bordes intermedio. La secuencia PNG se revisa fotograma a fotograma.
