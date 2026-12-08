# Biblioteca, packs y plugins

*Español · [English](BIBLIOTECA.en.md)*

Todo lo que puedes crear, guardar, compartir e instalar en Prime Cut Pro sin tocar el código: packs de textos, de
efectos, de transiciones, de animaciones, de sonidos, plantillas y plugins. También cómo se usan los LUTs, los efectos,
las transiciones y las animaciones que ya trae.

> En la aplicación: **Configuración → Mi biblioteca** (exportar, importar y ver lo tuyo) y **Configuración → Ayuda**
> (los mismos pasos, con buscador). Para una IA: `primecut_biblioteca` y `primecut_plugins` (ver
> [la skill](../agent/skills/primecut/plugins.md)).

## 1. Qué es la biblioteca propia

Es tu colección de cosas hechas por ti (o por tu IA) para volver a usarlas: estilos de texto, efectos, transiciones,
movimientos, plantillas, plugins, curvas, fotos y letras. Vive en tu equipo, en `Documentos\Prime Cut Pro\Biblioteca
propia`, y es **un solo archivo JSON** (`biblioteca.json`, versión 2). Lo que guardas aparece enseguida en su módulo,
en una categoría propia («Mis…»), y se queda para todos tus proyectos.

**Un pack es una parte de la biblioteca exportada a un archivo**: un pack de textos lleva estilos de texto; uno de
efectos, efectos; uno de transiciones, transiciones… Quien lo importa lo suma a la suya: no se pisa nada.

## 2. Qué se puede guardar y cómo

| Qué | Cómo se crea en la aplicación | Dónde sale después |
|---|---|---|
| **Estilo de texto** (letra, color, contorno, sombra, animación y fusión) | Elige el texto → menú «⋯» del panel derecho → **Guardar como mi estilo** | Panel **Texto**, arriba |
| **Estilo de varios textos** (2 a 4 textos con sus tiempos: título + subtítulo, tercio inferior…) | Elige 2 a 4 textos en el timeline → clic derecho → **Guardar como mi estilo de textos** | **Texto → Estilos** (o **Animados**), categoría «Mis estilos de varios textos» |
| **Efecto mío** (varios efectos juntos con sus ajustes) | Pon y ajusta los efectos en una capa → panel derecho → **Guardar como efecto mío** | Panel **Efectos → Mis efectos** |
| **Transición** (formas, velos y capas de ajuste que tapan un corte) | Elige las capas → clic derecho → **Guardar como mi transición** | **Gráficos → De plantillas → Transiciones** |
| **Elemento** (un grupo de capas: un botón, una tarjeta, un fondo) | Elige las capas → clic derecho → **Guardar la capa como mi elemento** (o «⋯» → **Guardar como elemento**) | **Gráficos → De plantillas** |
| **Movimiento** (una entrada animada con sus claves) | Una capa con fotogramas clave → clic derecho → **Guardar su movimiento como mío** | Módulo **Animaciones** |
| **Preajuste de clip** (aspecto, fusión, color, filtro y efectos de un video o foto) | Elige el clip → «⋯» → **Guardar preajuste** | Panel derecho del clip |
| **Curva de velocidad** | Editor de curvas de velocidad → **Guardar como curva mía** | El mismo editor |
| **Plantilla** (el proyecto entero) | **Plantillas → Guardar este proyecto como plantilla** (o Configuración → Mi biblioteca → «Guardar plantilla») | **Plantillas**, la primera |
| **Letra** (.ttf, .otf, .woff, .woff2) | Panel de letras → **Importar letra…** | La lista de letras |
| **Plugin** (una herramienta con ajustes y vista previa) | Módulo **Plugins → Crear** (sin código; pestaña «JSON» para lo demás) | Módulo **Plugins** |
| **Pieza propia** (una animación dibujada con un guion) | Una IA con `primecut_crear_pieza` y `guardarComo` | **Gráficos**, en su grupo |
| **Material y acabado** (metal, cristal, degradados con tus colores) | Por ahora, una IA con `primecut_biblioteca` (`guardarMaterial`, `guardarAcabado`) | Módulo **Materiales**, «Mis materiales» |
| **Efecto nuevo** (un efecto hecho con fórmulas) | Una IA con `primecut_biblioteca` (`guardarEfectoNuevo`) | Panel **Efectos** |

Tope: 300 de cada tipo; un elemento, hasta 60 capas; un movimiento, hasta 24 claves.

## 3. Crear un pack

1. **Haz las piezas** en un proyecto: los textos con su estilo, los efectos ajustados, las transiciones montadas sobre
   un corte, las entradas animadas…
2. **Guárdalas** en tu biblioteca, cada una con su nombre (tabla de arriba). Un buen nombre dice qué es y de qué pack
   viene: «Neón · Título», «Neón · Tercio inferior».
3. **Expórtalas**: Configuración → **Mi biblioteca** → elige en **Qué exportar** la parte (Estilos de texto, Efectos,
   Transiciones, Movimientos, Plantillas, Plugins…) o «Todo» → **Exportar**. Sale un archivo `.json`.
4. **Pruébalo** antes de repartirlo: impórtalo en otro equipo, o pídele a alguien que lo haga, y mira que todo sale.

| Pack | Qué elegir en «Qué exportar» | Lleva |
|---|---|---|
| De textos | Estilos de texto | Estilos de un texto y de varios textos |
| De efectos | Efectos | «Mis efectos», efectos nuevos y preajustes de clip |
| De transiciones | Transiciones | Las transiciones guardadas |
| De animaciones | Movimientos y curvas | Movimientos de entrada y curvas de velocidad |
| De elementos | Elementos | Botones, tarjetas, fondos y grupos de capas |
| De plantillas | Plantillas | Proyectos enteros (con sus fotos pequeñas) |
| De materiales | Materiales y acabados | Metales, cristales y degradados |
| De plugins | Plugins | Los plugins propios (también se reparten sueltos como `.pcp`, ver §6) |

**Con videos, sonidos o fotos grandes**, el `.json` no basta: una IA hace el paquete `.zip` (o `.primecutlib`) con
`primecut_biblioteca` `{accion:"exportar", archivo:"mi-pack.zip"}`. Lleva `biblioteca.json` y la carpeta `medios/`.

Las letras de pago no se deben repartir: el pack guarda el nombre de la letra y quien no la tenga verá otra.

## 4. Instalar un pack

- **En la aplicación**: Configuración → **Mi biblioteca** → **Importar** → elige el `.json` (o el `.zip`). Se suma a tu
  biblioteca y te dice cuánto ha entrado de cada cosa. Lo que ya tenías no se toca.
- **Con un `.zip` que trae videos o sonidos**: la aplicación importa lo dibujado y avisa; para copiar los archivos a
  este equipo, una IA lo importa con `primecut_biblioteca` `{accion:"importar", archivo}`.
- **Una IA**: `primecut_biblioteca {accion:"importar", archivo}`.
- **Quitar algo**: Configuración → Mi biblioteca, debajo sale todo lo tuyo con su papelera.

Todo lo que llega de fuera se revisa antes de entrar (colores, tamaños, tipos, topes): un archivo raro no rompe nada y
nunca se ejecuta código.

## 5. Packs de sonidos

Tus sonidos viven en **`Documentos\Prime Cut Pro\Sonidos`**, **una subcarpeta por categoría** (`Whoosh`, `Clics`,
`Músicas`…). Formatos: MP3, WAV, M4A, OGG, FLAC, AAC y Opus. El módulo **Audio** los enseña por categorías, con
buscador.

**Crear un pack de sonidos**

1. Haz una carpeta con el nombre del pack y, dentro, una subcarpeta por categoría con sus audios.
2. Nombra cada archivo como quieres que salga («Whoosh suave.wav»).
3. Comprime la carpeta en un `.zip` y añade un `LEEME.txt` con la licencia de los sonidos (quién los hizo y si se pueden
   usar en algo comercial).

**Instalarlo**

- Descomprime sus subcarpetas dentro de `Documentos\Prime Cut Pro\Sonidos` y abre **Audio**: salen como categorías.
- O, sonido a sonido: **Audio → Acciones → Añadir a mi biblioteca…**
- Una IA: `primecut_biblioteca {accion:"guardarMedio", nombre, archivo}` para los que usa una plantilla.

Revisa siempre los derechos de un sonido antes de usarlo en algo comercial.

## 6. Plugins

Un plugin es una herramienta automatizada, como los paneles de los paquetes de After Effects: unos ajustes con vista
previa y unas acciones que se aplican de golpe (animar un texto, poner un contador, un barrido de píxeles en un corte).
**No ejecuta código**: combina animaciones, piezas y transiciones que ya existen.

**Crear uno**

- **Sin código**: módulo **Plugins → Crear**. Pones nombre, grupo, autor y versión, sus ajustes (dirección, opciones,
  fichas, deslizador, número, color, interruptor o texto) y lo que hace con cada valor. La vista previa enseña el
  resultado mientras lo montas.
- **Con JSON**: la pestaña «JSON» del creador. El formato completo, con un ejemplo, está en
  [`agent/skills/primecut/plugins.md`](../agent/skills/primecut/plugins.md).
- **Una IA**: `primecut_plugins {accion:"crear", definicion}`.

**Compartirlo**: en la ficha del plugin, **Exportar** guarda un `.pcp` (Prime Cut Plugin: un zip con `plugin.json`).
«Copiar» deja su JSON en el portapapeles.

**Instalarlo**

- **Doble clic** en el `.pcp`: se abre Prime Cut Pro y pregunta «¿Instalar este plugin?».
- **Plugins → Instalar**: elige el `.pcp`, arrástralo al módulo o pega su texto.
- **Por carpeta**: cópialo en `Documentos\Prime Cut Pro\Plugins`; se instala al abrir el módulo.
- **Actualizarlo**: instala el nuevo encima (mismo id). Si lleva otra `version`, avisa: «de la 1.0 a la 1.1».

**Usarlo**: elige la capa (o el corte, si pone una transición), abre el plugin, mueve sus ajustes mirando la vista
previa y pulsa **Aplicar**.

## 7. Usar lo que ya trae

### LUTs
Barra de arriba → **LUTs**: las miniaturas enseñan cómo queda cada uno. Un clic lo pone en lo elegido; arrastrado sobre
un clip, solo en ese; en un hueco de arriba, como capa de ajuste para todo lo de debajo. La intensidad se ajusta en el
panel derecho (Color → LUT).

> Todavía no se pueden importar LUTs propios (`.cube`): solo los que trae la aplicación.

### Efectos
Barra de arriba → **Efectos** (339 animados: cámara, impactos, zoom, giros, glitch, retro, luz, ondas, espejos, dibujo,
ambiente, 3D…). Igual que los LUTs: sobre una capa es solo suyo y en un hueco crea una capa de ajuste. Intensidad,
duración y velocidad, en el panel derecho. Tus combinaciones salen arriba, en **Mis efectos**. La estrella guarda
favoritos.

### Transiciones
Barra de arriba → **Transiciones** (1.394). Entran en el corte elegido o en el más cercano al cursor; su duración se
cambia en el panel derecho. Las tuyas están en **Gráficos → De plantillas → Transiciones** y se ponen sobre el corte.

### Animaciones
- **Entradas, salidas y bucles** de textos, formas y piezas: panel derecho → Animación, o el módulo **Animaciones**
  (arrastrar sobre la capa). Tus movimientos guardados salen ahí.
- **Letras que se mueven una a una**: Animaciones → animadores (por letra, palabra o línea).
- **Fotogramas clave y curvas**: panel derecho → Propiedades; cada propiedad con sus claves, su curva y, si quieres, una
  expresión (`wiggle(2, 0.05)`, `loopOut()`…).

### Textos
Panel **Texto**: 58 estilos y animados. Arriba, los tuyos.

## 8. Para quien hace packs para otros

- Prueba el pack en una biblioteca vacía (otro usuario de Windows o la versión de prueba) antes de repartirlo.
- Pon autor y versión en los plugins y súbela con cada cambio.
- Nada de materiales de terceros sin derechos (sonidos, fotos, letras).
- El formato de la biblioteca es JSON legible: `{"version":2, "estilos":[…], "packs":[…], "efectos":[…],
  "elementos":[…], "movimientos":[…], "materiales":[…], "acabados":[…], "proyectos":[…], "preajustes":[…],
  "curvas":[…], "efectosNuevos":[…], "imagenes":[…], "medios":[…], "plugins":[…]}`. Se puede escribir a mano o con
  una IA; lo que no vale se descarta al importar.
- Para añadir algo **de serie** a la aplicación (efectos, transiciones, piezas, proyectos listos) con código, mira
  [`agent/skills/primecut/ampliar.md`](../agent/skills/primecut/ampliar.md) y [`CONTRIBUTING.md`](../CONTRIBUTING.md).
