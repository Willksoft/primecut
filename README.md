# Prime Cut Pro

*Español · [English](README.en.md)*

**Dale vida a tus ideas.** Motion graphics y editor de video para Windows (y Mac y Linux, en beta): anuncios, intros, texto animado, 3D y cámaras, transiciones, plugins, efectos y LUTs,
videos animados con piezas y proyectos ya hechos, y un timeline completo para montarlos y exportar. Todo en tu equipo, sin cuenta ni nube.

- 940 piezas animadas y 59 plantillas listas para personalizar con tus textos, colores, fotos y logo.
- Timeline magnético con 64 pistas de video y 64 de audio, y exportación sin recodificar cuando el material lo permite.
- Subtítulos automáticos, narrador, multicámara, croma, máscaras, fotogramas clave y más.
- Agentes (Claude, Gemini, Codex, OpenCode…) y consola para crear proyectos escribiendo lo que quieres.

**[Web](https://primecutpro.app)** · **[Descargar](https://github.com/Willksoft/primecut/releases/latest)** ·
**[Documentación](https://primecutpro.app/documentacion)** · **[Packs y plugins](docs/BIBLIOTECA.md)** · **[Novedades](https://primecutpro.app/novedades)** · **[Soporte](https://primecutpro.app/soporte)** ·
**[Guía para IA](GUIA-PARA-IA.md)** · **[Crear con código](docs/PROGRAMAR.md)** · **[Registro de cambios](CHANGELOG.md)** · **[Contribuir](CONTRIBUTING.md)** · Código abierto, [MIT](LICENSE)

## En acción

| Tapar una cara y que la siga | Pegar un video a un cartel que se mueve |
|---|---|
| ![Tapar una cara y que la siga](web/public/media/gif/tapar-zona.gif) | ![Pegar un video a un cartel que se mueve](web/public/media/gif/superficie.gif) |
| **Quitar el ruido de un video oscuro** | **Varias líneas de tiempo en un proyecto** |
| ![Quitar el ruido de un video oscuro](web/public/media/gif/limpiar-video.gif) | ![Varias líneas de tiempo en un proyecto](web/public/media/gif/lineas-de-tiempo.gif) |
| **Modelos 3D sobre el video** (1.9) | **Contorno y sombra de la silueta** (1.9) |
| ![Modelos 3D sobre el video](web/public/media/gif/modelo-3d.gif) | ![Contorno y sombra de la silueta](web/public/media/gif/contorno.gif) |
| **Elegir la mejor toma de cada frase** (1.9) | **Cortar tachando palabras** |
| ![Elegir la mejor toma de cada frase](web/public/media/gif/tomas.gif) | ![Cortar tachando palabras](web/public/media/gif/cortar-texto.gif) |
| **Doblar una imagen con puntos** | **Un texto hecho de partículas** |
| ![Doblar una imagen con puntos](web/public/media/gif/marioneta.gif) | ![Un texto hecho de partículas](web/public/media/gif/particulas.gif) |

Todos los videos, en la [web](https://primecutpro.app/#en-accion), y la lista entera en [Todas las funciones](https://primecutpro.app/funciones#todas).

## Descargar

Gratis y sin cuenta, para Windows 10 y 11:

- **[Descargar gratis](https://get.microsoft.com/installer/download/9MX0FSRC4MQQ)**
- **[Microsoft Store](https://apps.microsoft.com/detail/9MX0FSRC4MQQ)**
- [Instalador completo](https://github.com/Willksoft/primecut/releases/latest/download/PrimeCutPro-Setup.exe), para equipos sin internet

**Probar sin instalar:** [primecutpro.app/demo](https://primecutpro.app/demo) es el mismo editor en el
navegador (mejor en un ordenador, con Chrome o Edge). Se editan videos del propio equipo, que no se suben a ningún sitio,
y se usan las plantillas y las piezas. Exportar graba el video mientras se reproduce, en MP4 o WebM y a la medida del visor.
Lo que solo hace la aplicación: guardar proyectos, exportar en 1080p o 4K rápido, subtítulos automáticos, voz, sonidos y
el agente de IA.

**Actualizar:** se actualiza sola, y tus proyectos, sonidos y ajustes se conservan. En **Configuración → General** están
«Actualizar sola», «Buscar ahora» y «Guardar informe», para mandarlo desde Soporte.

## Requisitos

| | Mínimo | Recomendado |
|---|---|---|
| Sistema | Windows 10 u 11 de **64 bits** | Windows 11 |
| Gráfica | Con WebGL 2 (cualquier Intel, AMD o NVIDIA con controladores al día) | Gráfica dedicada para 4K y muchas capas |
| Memoria | 8 GB de RAM | 16 GB para 4K, multicámara o muchas capas |
| Disco | Unos 500 MB instalada, con FFmpeg incluido, y hasta 2 GB de caché de vistas previas | SSD |
| Componentes | WebView2 (viene con Windows 11 y con Edge en Windows 10). FFmpeg, incluido en el instalador | — |
| Internet | No hace falta para editar ni exportar. Solo para las letras del catálogo y los mapas la primera vez, bajar el modelo de subtítulos y avisar de versiones nuevas | — |
| IA (opcional) | Node.js 24: la aplicación lo prepara sola la primera vez que hace falta (92 MB). Un programa de IA (Claude Code, Codex, Gemini CLI, Cursor, VS Code, OpenCode…) o la clave de un proveedor para la pantalla «Agente» | — |

**Mac y Linux (en beta):** la misma aplicación en una ventana propia. Mac para Apple Silicon e Intel, con FFmpeg
incluido; la primera vez macOS pide permiso en Ajustes del Sistema → Privacidad y seguridad. Linux como `.AppImage` y
`.deb` (x64 y ARM64), con FFmpeg y zenity del sistema. Se arman en GitHub (Actions → «Versión para Mac» / «Versión
para Linux»); cómo están hechas y lo que aún no tienen, en [mac/LEEME.md](mac/LEEME.md). En el navegador hay además una [demo](https://primecutpro.app/demo)
con el editor.

## Índice

| Empezar | Crear | Sonido y salida | Para desarrollar |
|---|---|---|---|
| [Descargar](#descargar) · [Requisitos](#requisitos) | | | [Skill y MCP](#usarlo-con-una-ia-skill-mcp-y-consola) |
| [Abrir](#abrir) | [Texto y subtítulos](#texto-y-subtítulos) | [Audio](#audio) | [Agentes y consola](#agentes-y-consola) |
| [Inicio y proyectos](#inicio-y-proyectos) | [Plantillas](#plantillas) | [Gráficos y sonidos](#gráficos-y-sonidos) | [Cómo está hecho](#cómo-está-hecho) |
| [Guardado](#guardado) | [Construir desde cero](#construir-desde-cero) | [Exportar](#exportar) | [Pruebas](#pruebas) |
| [Ajustes y ayuda](#ajustes-y-ayuda) | [Animar sin keyframes](#animar-sin-keyframes) | [Límites](#límites) | [Derechos](#derechos-y-privacidad) |

El qué y el porqué del producto están en el [PRD](PRD.md).

## Abrir

**Para compilar desde el código:** lo de [Requisitos](#requisitos), [FFmpeg](https://ffmpeg.org) instalado, el SDK
de .NET 10 y Node.js 24. Para los plugins VST, además las herramientas de C++ de Visual Studio (sin ellas todo lo demás
funciona igual).

**Desde el código** (compila lo que haya cambiado y abre la aplicación):

```powershell
.\run.cmd
```

**Ejecutable de doble clic:** `app\Prime Cut Pro.exe`. Para generarlo:

```powershell
.\publicar.cmd
```

**Instalado:** ver [Descargar](#descargar). Cada instalador trae la ayuda, los agentes, el control por IA y los
sonidos de las plantillas. Node se descarga solo la primera vez que una IA o un video con código lo necesitan.

### Instalador

```powershell
.\instalador.cmd
```

Necesita [Inno Setup](https://jrsoftware.org/isdl.php) 6.7 o posterior (`winget install JRSoftware.InnoSetup`) y FFmpeg en
el equipo. Crea `dist\PrimeCutPro-Setup.exe`, que lleva FFmpeg dentro para equipos sin nada instalado; hay un solo
instalador. FFmpeg es GPL: para uso propio no hay nada que hacer; si repartes el instalador, hay que cumplir su licencia.

Es un asistente en español o inglés, según Windows: bienvenida, carpeta, progreso y final. Instala para el usuario actual
(sin permisos de administrador), crea los accesos del menú Inicio y, si se deja marcado, del escritorio, y se quita desde
*Aplicaciones* de Windows. Para actualizar se ejecuta el instalador nuevo encima; si algo falla a mitad, queda la versión
que había. Con otra carpeta, la de siempre (`%LOCALAPPDATA%\Programs\Prime Cut Pro`) pasa a ser un enlace a ella, para que
las IA ya conectadas lo sigan encontrando. Sin preguntas: `PrimeCutPro-Setup.exe /VERYSILENT /DIR="carpeta"`.

Se define en `instalador/instalador.iss` y `instalador/codigo.iss`, y `tests/instalador.ps1` lo prueba sin tocar la copia
que tengas instalada.

**Publicar una versión:** sube la versión en `src/PrimeCut.App/PrimeCut.App.csproj` y `ui/package.json`, añade la
entrada con fecha en `web/lib/novedades.ts`, vuelve a construir la demo web (`npm --prefix ui run build:demo`, que la
deja en `web/public/demo`) y crea el release con el instalador. La web sirve `/version.json` a partir de esa
entrada y la aplicación instalada avisa al abrir.

## Inicio y proyectos

Al abrir aparece la pantalla de inicio: **Video nuevo** (con nombre), tu último video para seguir, las plantillas
y la lista con miniaturas, ordenada por fecha o nombre. Los tres puntos de cada tarjeta abren, cambian el nombre, duplican,
borran (va a la papelera; los archivos que usaste no se tocan) o lo añaden a un proyecto de tus espacios. Cada video es un
archivo `.primecut` en `Documentos\Prime Cut Pro`. Arriba:
**Abrir archivo** (un `.primecut` de cualquier sitio) y **Ajustes**.

El nombre del video abierto se ve arriba del visor.

**Configuración del video** (la rueda dentada, junto a Inicio): nombre, formato, **resolución** (720p a 4K),
**fotogramas por segundo** (24 a 60), **tu logo en todas las piezas con marca**, reunir en una carpeta y guardar una
copia. Resolución y fotogramas se guardan con el proyecto y se aplican al exportar recodificando.

Las vistas previas y formas de onda se guardan en `%LOCALAPPDATA%\Prime Cut Pro\Cache`, así que al reabrir un proyecto
no se vuelven a preparar. Ocupa como mucho unos 2 GB (se borra solo lo más antiguo) y se puede borrar sin perder nada.

### Espacios, proyectos y clientes

**Espacios** (en el inicio y arriba a la izquierda del editor) ordena los videos:

- **Espacio:** quién lo ve. **Mi espacio** es privado y funciona sin cuenta; los de equipo se comparten.
- **Proyecto:** un cliente, una campaña o lo que prefieras.
- **Carpeta:** reparte los videos del proyecto: reels, anuncios…
- **Video:** se abre en el editor con un clic y lleva su estado, cliente, contacto, responsable, fecha y notas.

Los videos se ven por portadas o en columnas por estado, y los estados se cambian a gusto. **Cambios** dice quién hizo qué.

Para trabajar con otras personas se entra con Google, en el navegador de siempre:

- **Espacio de equipo:** se invita una vez y todos ven sus proyectos y videos. Cada persona puede editar o solo mirar.
- **Proyecto compartido:** se guarda en el Google Drive de quien lo comparte. Edita una persona a la vez, los cambios se suben
  solos y, si dos chocan, se guardan las dos versiones.
- **Para tu cliente:** el video se envía con un enlace; lo ve, lo comenta y lo aprueba en su navegador.

La aplicación solo ve los archivos de Drive que crea o que tú eliges, y no hay ningún servidor de por medio.

## Guardado

Se elige en **Configuración → Guardado**:

| Modo | Qué pasa |
|---|---|
| **Solo** (de fábrica) | Cada cambio se guarda mientras editas. `Ctrl+S` saca una copia `.primecut` |
| **Preguntarme** | Al cerrar, ir al inicio, abrir otro o crear uno nuevo, pregunta **Guardar / No guardar / Cancelar**. `Ctrl+S` guarda y un punto junto al nombre avisa de que hay cambios |

Preguntando, si la aplicación se cierra de golpe, al reabrir el proyecto se ofrece **recuperar los cambios**. Un
proyecto nuevo que no se quiere guardar va a la papelera.

### Tu mascota

El agente tiene cara, y la eliges tú: pulsa **Agente → Personalizar agente**. Hay 98 mascotas listas (gatito, llama, unicornio,
angelito, DJ…) y puedes mezclar la tuya con 48 formas, 14 colores y 69 atuendos. Las orejas, las alas y los gorros flotan
sueltos: pásales el ratón o dale un clic. Al exportar salta a la isla y, si el video tarda, sale a pasear por la ventana. Ponle nombre y, al
volver a un video, sale a saludarte. Si la prefieres sin mascota, apaga
**Mostrar mascota** ahí mismo o en *Configuración → Apariencia*.

### La isla de la cabecera

En el centro exacto de la cabecera sale una píldora negra, solo cuando hay actividad: exportar, quitar el fondo, la
cámara lenta fluida, pasar el sonido por un plugin o abrir un proyecto. Tiene siempre la altura de los iconos de la
barra y solo cambia de ancho, con un movimiento suave y sin rebote: cada tarea es un icono con su anillo de avance (la
primera, con su nombre y su cifra). Al salir **se traga los iconos de la barra** (los de archivo y los módulos van
hacia el centro, encogiéndose, el más cercano primero) y, cuando se retira, **los suelta con un rebote**. Se ensancha un
momento al empezar cada tarea; con un toque muestra todas, con su avance y el tiempo que queda, y **Cancelar** para la
exportación, todo en una sola fila. Al acabar dice el resultado (o «Terminado»).
Mientras grabas la voz, un punto rojo. **Todos los avisos salen también en ella** (resultados, errores y los que llevan
un botón, como «Ver en carpeta»), con su texto entero: no hay avisos en ningún otro sitio.
Sin actividad, los módulos van en dos mitades iguales a cada lado (si no caben con nombre, se quedan con el icono). En
el inicio, en la pantalla del agente, con un diálogo abierto o en una ventana estrecha, la isla flota arriba. Con «reducir movimiento» en el sistema, sin animación.

## Ajustes y ayuda

La rueda dentada, junto a Inicio, o **Configuración** en la pantalla de inicio. La interfaz está en **español y en inglés** (sigue el idioma del sistema); los textos de tus videos no cambian.

| Apartado | Qué tiene |
|---|---|
| General | Idioma (el del sistema, español o inglés), abrir en el inicio o en el último proyecto, abrir las carpetas de proyectos y sonidos, restablecer |
| Apariencia | Tema oscuro, claro o del sistema; tamaño de la interfaz (75, 85 o 100 %) |
| Guardado | Solo o preguntando |
| Edición | Imán, ajuste a los cortes, piezas con sonido, piezas con entrada y salida, duración de fotos y textos nuevos |
| Exportación | Preajuste y carpeta de siempre |
| Atajos | Cada tecla se cambia pulsándola |
| Ayuda | Guías paso a paso por categorías, con consejos y buscador |

## Cómo se usa

1. **Importar** (`Ctrl+O` o arrastrar). Los videos y las fotos entran en la pista principal, en orden.
2. **Cortar:** `S` divide, `Q` y `W` recortan hasta el cursor, `Supr` borra y cierra el hueco.
3. **Poner en una pista:** elige un video en la biblioteca y pulsa `C`, usa el botón **Pista** o arrástralo a una pista de encima de la principal.
   La imagen tapa a la principal; la voz de la principal sigue sonando.
4. **Música y efectos:** en **Audio**, *Añadir música o sonido*, o arrastra un audio a las pistas de abajo.
5. **Pistas:** arrastra un clip arriba o abajo para cambiarlo de pista; arrastrarlo a la pista libre crea una nueva.
6. **Imán de pista** (`P`): encendido, al borrar se cierra el hueco; apagado, queda espacio vacío (negro y en
   silencio) y puedes colocar los clips donde quieras. Al encenderlo se cierran los huecos. `Supr` sobre un hueco lo
   cierra.
7. **Ajuste** (`N`) pega lo que arrastras a los cortes. **Cuchilla** (`B`), selección (`A`), separar audio (`D`),
   capturar fotograma (`G`).
8. **Quitar silencios:** `X`.
   **Elegir la mejor toma** (*Audio → Acciones*): pon varias tomas seguidas; encuentra las frases repetidas, propone la
   mejor de cada una y, si pegas tu guion, las ordena. **Cortar por el texto** (mismo menú): tacha palabras y desaparecen.
   **Clips cortos** (*Medios → Clips*): de un video largo saca los mejores momentos, en vertical y con captions, cada uno en
   su pestaña. **Video al ritmo** (*Medios → Ritmo*): tus videos y fotos cambian de plano en los golpes de una canción.
9. **Exportar:** `Ctrl+E`.

### Imagen

- **Formato del proyecto:** el desplegable de la esquina del visor: original, 16:9, 9:16, 1:1 o 4:5. El visor y la
  exportación usan esa forma.
- **Encuadre** (panel de la derecha): ajustar o rellenar, zoom, posición, giro, recorte y botones para ponerlo pequeño
  en una esquina. Con un clip elegido también puedes **arrastrarlo sobre el visor** y acercarlo con la rueda.
- **Imagen sobre imagen:** pon un video, foto o logo en una pista de arriba y hazlo pequeño. Los PNG conservan su
  transparencia.
- **Fotos:** entran con 5 s y se alargan arrastrando su borde.
- **Velocidad:** de 0,25× a 4×. **Congelar** inserta 2 s con el cuadro del cursor; **Invertir** crea un video al revés
  (tarda un poco). Lo que se crea así se guarda en `Documentos\Prime Cut Pro\Generados`.
- **Copias ligeras (proxies):** los videos de más de 1080p se copian en pequeño por detrás para editar fluido; el botón del rayo
  lo pone o lo quita en cada archivo y en *Configuración → Edición* se elige (más de 1080p, siempre o nunca). Al exportar se
  usa el original.
- **Cámara lenta fluida:** con la velocidad por debajo de 1×, **Suavizar** crea los fotogramas que faltan siguiendo el movimiento
  (tarda) y **Fundir** mezcla uno con el siguiente (rápido). **Quitar fluidez** vuelve al original.
- **Sombra y contorno** (*Más → Sombra y contorno*): sombra, resplandor y contorno en videos y fotos, siguiendo su silueta: la
  persona sin fondo, un PNG o lo que deja ver la máscara.
- **Modelos 3D** (*Medios → 3D* o arrastrándolos): `.glb`, `.gltf`, `.obj` y `.stl`, con su giro, luz, reflejos y acabado. Se guardan
  dentro del proyecto; las animaciones que traiga el modelo no se reproducen.
- **Marioneta:** **Poner puntos** clava puntos en una imagen o capa; al mover uno se dobla y los demás sujetan.

Si un video del proyecto ya no está donde estaba y no lo indicas al abrir, sus clips se conservan en rojo; pulsa
**Localizar** en la biblioteca.

### Texto y subtítulos

- **Texto** (`Ctrl+T`): título, rótulo o subtítulo; se escribe y se ajusta en el panel, y se arrastra sobre el visor.
- **Subtítulos:** importar y guardar `.srt`, o **escribirlos solos** a partir de la voz. Lo segundo pide descargar una
  vez el modelo de voz (148 MB, queda en `%LOCALAPPDATA%\Prime Cut Pro\Models`); después funciona sin internet.
  En un equipo modesto tarda cerca de lo que dura el video. Revisa siempre el resultado, sobre todo con ruido o música
  de fondo. **Traducir a** los pasa a otro idioma con la IA que tengas en *Agentes*, sin perder el estilo ni los tiempos.

### Montaje

- **Macros** (el botón de arriba a la izquierda): graba lo que haces en un clip (`Ctrl+Mayús+M`) y repítelo en otros con un
  toque; `Alt+1` a `Alt+9` usan los tuyos. Vienen ocho listos: entradas suaves, cámara que se acerca, look de cine, cámara
  lenta… Cada uno se deshace con un solo `Ctrl+Z`.
- **Deshacer en un clip** (`Ctrl+Alt+Z` o clic derecho): vuelve atrás lo último que cambió en él sin tocar el resto.
- **Revisar antes de añadir:** el botón de corchetes en la biblioteca; `I` y `O` marcan el trozo que se añade.
- **Reemplazar** (`R`): pone el archivo elegido en la biblioteca donde estaba el clip seleccionado.
- **Herramienta de ajuste** (`T`): arrastra un corte para moverlo, o el centro de un clip para cambiar qué parte se ve.
- **Marcadores** (`Ctrl+M`; doble clic para cambiar el nombre) y **grupos** (`Ctrl+G`, `Ctrl+Mayús+G`).
- **Multicámara:** elige un clip y, en la biblioteca, la otra cámara o la grabadora; pulsa **Sincronizar**. Se alinean
  por el sonido. Con dos cámaras o más, las teclas `1`, `2`… eligen cuál se ve desde el cursor.

### Color

En el panel de la derecha: exposición, contraste, saturación, temperatura, tinte, tono, cuatro ruedas y **curvas** (general,
rojo, verde y azul). Bajo el visor: parada RGB, histograma o vectorscopio. Los videos **HDR** se ven y se editan en color
normal; con **Conservar HDR** el archivo sale en HDR (ver [Exportar](#exportar)).

### Audio

- **Fundidos:** elige un clip y ajusta *Fundido de entrada* y *de salida* en el panel de la derecha.
- **Bajar la música con la voz:** una pieza de solo audio de más de 15 s lo trae activado. Mientras alguien habla baja al
  25 % (ajustable) y luego vuelve. La línea blanca sobre la pista muestra el volumen que sonará. Detecta la voz por
  volumen: un ruido fuerte en otra pista también la baja.
- **Puntos de volumen:** `Alt`+clic sobre la onda; se arrastran y se quitan con doble clic.
- **Voz, ecualizador y compresor:** cambia la voz (grave, aguda, ardilla, monstruo, robot, teléfono, radio, eco,
  sala), ajusta graves, medios y agudos, y comprime. Se pulsa **Aplicar** y se crea una copia.
- **Plugins VST3** (Windows): en *Sonido → VST* se encadenan hasta ocho efectos instalados, con sus deslizadores o con la
  ventana del propio plugin. Cada uno corre en un programa aparte (si falla, el editor sigue) y el original se conserva.
  Solo efectos VST3 de 64 bits: ni instrumentos ni VST2.
- **Limpiar la voz** en *Voz y EQ*: *Quitar siseos* (baja las eses), *Compuerta de ruido* (calla el soplido entre frases),
  *Cortar retumbo* (viento, golpes de mesa) y *Más volumen sin saturar* (hasta 12 dB con limitador). Se aplican junto al
  ecualizador y el compresor, en la misma copia.
- **Mezclador** (botón de la barra del timeline): una fila por pista con medidor de nivel, silenciar, **solo** (solo suenan
  las pistas con «S»), volumen de toda la pista (0 a 200 %), **balance** de izquierda a derecha y **graves y agudos**
  (±12 dB). Abajo, el **Maestro**: el volumen de todo el proyecto (con más de 100 % un limitador frena los picos) y
  «Restablecer» deja todo como estaba. Cada clip tiene además su propio *Balance* en *Sonido*. Lo que ajustas en el
  mezclador se suma a lo del clip y sale igual en la exportación.
- **Balance animado** (*Sonido → Punto de balance*): pon dos o más puntos y el sonido pasa de un lado al otro.
- **Sonoridad al exportar** (*Exportar → Sonoridad*): lleva todo el sonido a -14 LUFS (YouTube, Instagram, TikTok), -16
  (podcast, Apple) o -23 (televisión), con un limitador que evita saturar. No vale en la exportación «Instantánea».
- **Sonido 5.1** (*Exportar → Canales*): en el mezclador cada pista suena delante, en el centro, detrás, alrededor o por el subgrave.
- **Pegar atributos** (clic derecho → *Pegar aspecto* / *Pegar volumen y sonido*): copia un clip y pasa su color, efectos,
  mezcla y movimiento (o su volumen, fundidos y balance) a los que elijas. **Fundido cruzado del sonido**: con dos
  sonidos de pistas conectadas que se pisan, baja el que acaba y sube el que empieza durante todo el cruce.
- **Cambios de plano del video** (menú *Audio → Marcar ritmo*): pone una marca «Escena N» en cada corte de un video, para
  recortar o ajustar a ellas. En *Voz y EQ*, **Quitar la voz** y **Realzar la voz** (aproximadas): trabajan sobre el
  centro del estéreo, así que quitan también lo demás que esté al centro y no hacen nada en un sonido mono; no son una
  separación de voz y música con inteligencia artificial.
- **Sincronizar por el sonido** clips que ya están en el timeline (un video con su grabadora, varias cámaras, o una
  cámara con varias grabadoras): elige uno y, con `Ctrl`, los demás; el de la pista principal se queda quieto y los de
  las pistas de encima se mueven hasta que suenen a la vez (botón en el panel de la derecha o clic derecho). Un audio
  sustituye al de la cámara; el que no se parezca no se mueve.
- **Igualar volumen** de los clips elegidos, **reducir ruido** (crea una copia limpia) y **voz en off** con el botón
  **Voz**. El medidor está al lado del visor.

### Copiar y pistas

- `Ctrl+C`, `Ctrl+X`, `Ctrl+V` y `Ctrl+D` valen en cualquier pista. Lo de la principal se pega en el corte más cercano;
  las pistas de encima y la música, en el cursor, en una pista libre.
- Junto al nombre de cada pista: **silenciar** (solo el sonido; la imagen se sigue viendo) y **bloquear** (no se puede
  cambiar ni mover lo que tiene). El estado se guarda con el proyecto.

Los bordes entre biblioteca, visor, inspector y timeline se arrastran para cambiar su tamaño (doble clic: original).

Todos los atajos se ven y se cambian en **Configuración → Atajos**.

`Ctrl+N` proyecto nuevo · `Ctrl+Mayús+H` inicio · `Ctrl+S` guardar (o una copia, si ya se guarda solo) ·
`Ctrl+Mayús+O` abre un archivo `.primecut`.

## Añadir: la barra de arriba

Junto a *Guardar* están **Medios, Audio, Texto, Transiciones, Efectos** y **LUTs**; cada uno cambia el panel de la
izquierda. Las miniaturas enseñan cómo queda cada cosa.

- **Transiciones** (zoom, latigazo, giros, destellos, formas, las clásicas y las «Más»): entran en el corte elegido o en el más cercano al cursor, sin cambiar la duración del video.
  La duración se ajusta de 0,2 a 3 s, se pueden poner en todos los cortes y se ven en el timeline. Si el video no tiene
  material de sobra a un lado del corte, ese cuadro se queda quieto. El sonido sigue cortando en el sitio: para
  suavizarlo están los fundidos de audio.
- **Efectos:** 61 **en movimiento**, en bucle (temblor, zoom al ritmo, glitch, VHS, flash, luces, discoteca, ondas,
  nieve, lluvia, confeti, película antigua…), y 18 fijos. Se combinan y cada uno tiene su intensidad. Hay una sola
  forma de ponerlos: soltado **sobre un elemento** es solo de ese; soltado en un **hueco libre** de arriba crea una
  **capa de ajuste** que afecta a todo lo de debajo mientras dura. Con un clic va a lo elegido; sin nada elegido, como
  capa.
- **Botones animados** (*Gráficos*): 15 diseños (halo, aurora, neón, arcoíris, nebulosa, barra que se abre, con clic,
  descarga, interruptor, redondos…) con texto, colores, icono o sin él, su lado y su movimiento.
- **Degradados de luz:** 17, como material y como fondo, quietos o en movimiento.
- **Orbes:** cinco esferas (plateada, veteada, mate, de luz y en abanico) como material.
- **Materiales que siguen la forma:** degradados y orbes envuelven cada letra y cada figura, como infladas.
- **Arrastrar materiales:** sobre un texto o una forma en el visor o en el timeline; en un hueco crean la capa.
- **De plantillas:** los fondos, partes de interfaz, textos, acabados y movimientos de cada plantilla, sueltos.
- **Emisor de partículas** (*Motion*): chispas, fuente, nieve, burbujas u órbitas, con cantidad y colores ajustables.
- **Enjambre de letras** (*Efectos de texto*): partículas que forman un texto, lo deshacen o dan vueltas.
- **Luz y cristal** (*Gráficos*): etiquetas, botones, buscadores, tarjetas, reproductor y controles liquid glass, con
  sus fondos. Los de cristal se pueden poner además *Desenfocados*, sin borde ni brillos.
- **Materiales** para textos y formas (pestaña *Estilo*): **metal** (cromo, plata, oro, oro rosa, cobre, grafito, con
  cepillado y grano), **degradados**, **cristal**, **cristal líquido**, que tuerce lo de debajo, **iridiscente**, **desenfocado**,
  **borde de luz** y **manchas de color**. Con relieve, reflejos, dirección de la luz y movimiento, todos animables. Al exportar sobre un video, el cristal líquido queda solo como desenfoque.
- **Glow** y **Brillo** (*Luz fija*): quietos y ajustables, en videos, fotos, textos, formas y piezas. El glow de un
  video tiene intensidad, tamaño y color.
- **Ajustes de un efecto** (panel derecho, *Efectos puestos*): intensidad y, en los animados, **velocidad**, cuánto
  pesa cada cosa que hace (zoom, cortes, ondas, grano, viñeta…) y el color de los de luz. La flecha lo deja como venía.
  Como en After Effects, ahí mismo pulsas **Añadir efecto** (con buscador y grupos), apagas cada uno con su ojo sin
  perder sus ajustes y cambias su orden con las flechas. Los efectos **Pro · …** (48: desenfoques, distorsiones,
  glitch, color, luz, partículas, transiciones con «Finalización» y perspectiva) traen sus propios controles con nombre —longitud y dirección, segmentos, centro,
  velocidad…— y se dibujan igual en la vista previa y al exportar.
- **LUTs** (164): cine, viaje, naturaleza, retrato, ciudad y noche, analógico, moda, tonos y blanco y negro, con
  intensidad.
- **Texto:** 794 estilos y, en *Animaciones*, **1.620** de entrada, salida y recorrido: 91 efectos (fundido, desenfoque, deslizar,
  rebote, escala, giro, volteo, inclinar, asomar, caída, recorrido, descifrar, caos), cada uno por letra, palabra, línea o todo y
  en varios órdenes. Además 11 en bucle. En el panel de la derecha se personaliza todo (entrelineado, entrecaracteres,
  contorno, resplandor, caja) y se puede **guardar como estilo propio**. En *Letra* están las de la aplicación y todas
  las instaladas en Windows, con buscador; un proyecto abierto en otro equipo sin esa letra usa Segoe UI.

Textos, transiciones, efectos y LUTs se **arrastran al timeline** desde su panel (o se ponen con un clic). Una
animación soltada sobre un texto se le pone a ese.

**Fusión** (panel de la derecha, para textos, fotos y videos): 25 modos (multiplicar, pantalla, superponer, luz suave,
diferencia…) y opacidad. Se ve lo de debajo, así que tiene sentido en las pistas de encima de la principal.

Lo que se ve es lo que se exporta, pero con transiciones, efectos o texto hay que recodificar.

## Efectos de video

Todo en el panel de la derecha, pestaña **Ajustes**; lo que se ve es lo que se exporta.

- **Fotogramas clave** (pestaña *Animar*): marca posición, escala, giro y opacidad en un instante, muévete y cambia
  lo que quieras. Los rombos amarillos del timeline son las claves. Entre dos claves se puede dibujar la **curva**
  con dos tiradores.
- **Cualquier propiedad con su curva** (pestaña *Animar* → *Propiedades*): desplazamiento, escala, estirado a lo ancho
  y a lo alto, rotación, opacidad, punto de anclaje e inclinación; ancho, alto, esquinas, borde y giro de las formas;
  tamaño, espaciado y entrelineado de los textos. Cada una con sus claves y su curva.
- **Trayectorias curvas** entre claves, con tiradores en el visor, girar hacia donde se va y **desenfoque de
  movimiento**. Los recorridos hechos, las plantillas y lo que mueve la IA ya lo traen puesto.
- **3D de verdad:** cada capa tiene **profundidad (eje Z)**, inclinación y giro en 3D (*Animar → Propiedades → 3D*,
  con claves y curvas). Funciona igual en el visor y al exportar.
- **Cámaras** (módulo propio de la barra superior, con fichas que se arrastran al timeline o se añaden con un clic, como
  en After Effects): **un nodo** (se coloca y se le dice hacia dónde mira) y **dos nodos** (mira siempre a un punto de
  interés); **lentes** de 24 a 135 mm que cambian la perspectiva de verdad; **movimientos hechos** con fotogramas clave
  editables (dolly, travelling, órbita, grúa, vértigo, cámara en mano, rack focus, paneo); y **profundidad de campo**
  (retrato, fondo suave, macro, todo nítido). Cada cámara se enciende y se apaga (el ojo del timeline o «Cámara
  activa» en el inspector); manda, en cada momento, la encendida de la pista más alta, marcada en verde. Los agentes
  tienen lo mismo (`primecut_catalogo` con `que: "camaras"`).
- **Vistas de cámara** (barra de reproducir): mira la escena por la cámara activa o desde delante, detrás, los lados, arriba, abajo o girando con el ratón, con un esquema de las capas en 3D y de la cámara. Solo cambia cómo lo ves.
- **3D y volumen** (*Efectos*): girar, inclinar, balancear y voltear el cuadro con perspectiva, **cilindro**,
  **esfera**, ondulación radial, doblar y bandera ondeando; en una capa de ajuste, mueven toda la escena.
- **Mis efectos:** con varios efectos puestos y ajustados, *Guardar como efecto mío* los junta en uno (con sus zonas,
  pesos, colores y velocidad) que se pone de una vez en cualquier capa; sale en el panel *Efectos*.
- **Más para los agentes** (MCP y consola): `revisar` (problemas del proyecto con su arreglo), `fidelidad` (SSIM y PSNR contra
  un video de referencia), `versiones` (copia antes de cada cambio; listar, comparar y restaurar), `traer` (bajar una foto,
  logo, video, sonido o fuente por su dirección), `marca` (colores, letra y logo guardados una vez), `estimar` (cuánto tardará
  exportar) y `lote` (exportar varios proyectos seguidos).
- **Versiones desde una tabla** (agentes y consola, `variantes`): un video por fila de un `.csv`, cambiando los
  textos y colores de las capas por su nombre.
- **Cámara** (*Efectos*): ojo de pez, hundido, abombado, remolino, zoom, giro y movido borrosos, aberración de color,
  cámara de acción y zoom de impacto.
- **Desenfoques por zonas:** lineal, radial o franja, invertibles, con centro, ángulo, suavidad y desvanecimiento
  (orillas o centro borrosos, maqueta, viñetas que se desvanecen…). Se combinan con cualquier otro efecto.
- **Que una IA use la aplicación** (*Configuración → Agentes*, encendido de fábrica): Claude Code, Codex, Gemini y otras trabajan
  sobre el proyecto abierto, ven la ventana, hacen clic y arrastran. Los botones de ese apartado preparan Node
  (descarga verificada) y conectan cada programa. Ver [`agent/README.md`](agent/README.md).
- **Módulo Materiales**: todos en un sitio; un clic viste el texto o la forma elegidos, o crea uno.
- **Módulo Animaciones**: recorridos para cualquier capa, animaciones de clip y de texto, letra a letra y de formas.
- **Animadores de texto** (como en After Effects): cualquier cambio (mover, girar, estirar, espaciar, teñir el relleno o el contorno, desenfocar…) repartido por letras, palabras, líneas o el bloque entero, con selector, atado a la entrada o a la salida, o sin parar; todos sus números con fotogramas clave. La entrada, la salida y el bucle de un texto se eligen en «Animar» y se pueden pasar a números para editarlos. Formas y piezas también entran, salen y se repiten, enteras.
- **Pluma** (formas): puntos y tiradores sobre el visor, y figuras que se transforman en otras. Deformadores de
  temblor, dientes, retorcer, abultar y redondear.
- **Máscara animada** en textos, formas y piezas, y **fuerza animada** en los efectos que se mueven.
- **Cristal de verdad** en formas y cajas de texto: desenfocan lo que tienen detrás.
- **Recortar trazos y repetidor** (formas): el trazo se dibuja solo o da vueltas; copias en fila, abanico o espiral.
- **Enlazar capas** (pestaña *Más*): **Seguir a** otra capa (se mueve, crece y gira con ella) y **Recortar con** una
  forma o un texto, por dentro o por fuera.
- **Quitar fondo** (clic derecho sobre el clip → *Quitar fondo…*), con **Poner detrás** para elegir la foto o el video
  que se ve de fondo. **Persona:** separa a una persona del fondo **sin pantalla verde, sin internet y sin GPU**, con el
  pelo, las manos y las telas finas con transparencia suave y estable de un cuadro al siguiente (modelo MODNet,
  Apache-2.0, en la CPU con onnxruntime; ver `docs/QUITAR-FONDO.md`). Se analiza una vez (en segundo plano; unos
  minutos en un video de 40 s) y se puede quitar y volver a poner el fondo al instante, ajustar el borde (contraer o
  expandir, suavizar, plumado, quitar halo de color) y exportarlo igual que se ve. Y lo más vistoso: una capa de
  texto, forma, pieza, foto o video puede ir **«Detrás de» la persona** (*Más → Información*): el texto pasa por detrás
  de ella, también con varias capas y con el movimiento y las claves del video. Los agentes lo hacen con
  `primecut_quitar_fondo` y `"detras": true` en `primecut_capas`.
- **Croma** (en la misma tarjeta): quita el fondo verde o azul; el color se detecta solo y se ajustan tolerancia, borde y reflejo.
- **Máscara:** círculo, rectángulo, mitad, franja, estrella, corazón, **texto** (la imagen dentro de las letras) o
  **libre** (puntos dibujados sobre el visor), con giro, difuminado e invertir. Hasta ocho a la vez, que suman, restan
  o dejan lo común.
- **Esquinas:** arrastra los cuatro puntos sobre el visor para pegar una imagen en una pantalla o un cartel.
- **Estabilizar y obturador:** hace una copia del video; se puede volver al original. Tarda según la duración.
- **Seguimiento** (pestaña *Animar* de un texto, sticker o imagen): pon el recuadro sobre algo del video y lo sigue.
  Funciona mejor si lo elegido tiene dibujo propio y no queda tapado.
- **Tapar una cara o una zona** (*Más → Tapar cara o zona*): desenfoca o pixela lo que marques con el recuadro y **Seguir** lo
  lleva con lo que se mueve. Una **máscara** puesta en un video puede seguir igual lo que tiene dentro. No reconoce a nadie.
- **Pegar a una superficie** (*Más → Esquinas → Seguir la superficie*): una imagen o un video de una pista de encima se queda
  pegado a una pantalla o un cartel que se mueve, con su giro y su perspectiva.
- **Ruido, parpadeo y lente:** limpia el grano, quita el parpadeo de las luces y endereza la curva de una GoPro o un dron, en
  una copia del video. **Video 360:** elige hacia dónde se mira, o «Planeta pequeño».
- **Varias líneas de tiempo** en un proyecto, con pestañas (se exporta la que está abierta), y **prerenderizar** el tramo que
  va a saltos (el rayo de la barra del timeline).
- **Reencuadre automático:** pasa a 9:16 moviendo el encuadre hacia donde hay movimiento, piel y detalle. No reconoce
  caras: conviene revisar el resultado y retocar las claves.
- **Clip compuesto:** elige varios clips y, con clic derecho, **Crear clip compuesto**. Se mueve, escala, gira,
  recorta y anima como uno solo. Con **doble clic** (o *Editar dentro*) se abre lo de dentro como un timeline normal y
  con **Volver** regresas con los cambios puestos. **Ver con lo de fuera** enseña cómo queda en el video, y exportar
  desde dentro saca el proyecto entero. No admite cambio de velocidad, croma, máscara ni animaciones de la
  lista.
- **Plantillas:** en el módulo del mismo nombre, las tres primeras (lanzamiento vertical, tu app con botones y producto con oferta)
  vienen en capas, listas para poner textos, fotos y colores propios.

## Animar sin keyframes

La pestaña **Animar** del panel derecho pone movimiento a un video, foto, logo o texto: **Entrada**,
**Salida** o **Mientras dura**. Hay 37 entradas y salidas (zoom, deslizar, giro, forma, franja, efecto) y 26 para mientras dura
(Ken Burns, vaivén, ritmo, giro). Después se ajusta con deslizadores la **intensidad** y la **duración**, se elige el
**comportamiento** (lineal, suave, acelerar, frenar, rebote, entrada y salida suave, ease, elástico, se pasa, por pasos) y con
**Posición** se recorre para ver cómo queda. También se animan las **capas de efectos**: con *Franja* todo lo de debajo
se abre desde una línea (o, al salir, se cierra).

Para que una entrada o una salida vaya **con el sonido**: reproduce y pulsa `Ctrl+M` en cada golpe, elige el clip o la
capa y pulsa **Golpes en las marcas**. Avanza un paso en cada una. Si luego mueves la capa, hay que volver a pulsarlo.

## Plantillas

En la barra de arriba, **Plantillas** (y en la pantalla de inicio): fichas que se ven en movimiento al pasar el cursor.
Al abrir una, **quedan todas sus piezas en el timeline** para cambiar textos, colores y duración. Si lo que tienes
abierto ya tiene algo, se crea un proyecto nuevo; no se pisa nada.

- **Que se sienta premium (en capas)** (16:9, 13 s, [ficha](docs/recetas/premium.md)): el anuncio de un editor de
  código con agentes: cubo que estalla, ventana que escribe código, menú de modos y cierre de marca. Recrea solo la
  pantalla del video, con marca genérica.
- **Concentración (en capas)** (16:9, 12 s, [ficha](docs/recetas/focus.md)): el anuncio de una aplicación para
  concentrarse, con gráfica en perspectiva, medidores que cuentan, candado y botón; usa guías (capas que siguen a
  otra) y curvas por tramo. Recrea solo la pantalla del video, no la habitación.
- **Tu sonido (en capas)** (4:5, 12 s, [ficha](docs/recetas/music.md)): el anuncio de una aplicación de música, 62
  capas de formas, textos y fotos de ejemplo, con su audio original. El retrato no sale de su marco como en la
  referencia: en esta receta no se recorta a la persona del fondo (la aplicación ahora sabe hacerlo con «Quitar fondo»).
- **Sonidos premium (en capas)** (vertical, 11 s): un anuncio de efectos de sonido hecho solo con formas y textos, 31
  capas con nombre y fotogramas clave, y un sonido aparte en cada efecto. Su ficha, capa por capa, está en
  [docs/recetas/sfx.md](docs/recetas/sfx.md). Usa los sonidos de «Premium naranja» si los tienes.
- **Sonidos verdes** (13 s, [ficha](docs/recetas/sfx-verde.md)) y **Biblioteca de sonidos** (10 s,
  [ficha](docs/recetas/sfx-noche.md)), también en capas: título que se escribe, halos desenfocados y tarjetas que
  corren. Usan «Premium verde» y «SFX nocturno».
- **Escuchando juntos** (12 s, 8 piezas) y **Muestrario** (19 s, 7): dos videos de referencia más, apaisados y con
  marcas genéricas. El primero sale de una grabación de un monitor, así que va sin la habitación.
- **Promo: dale vida a tus ideas** (2:44): el guion en trece momentos, sobre blanco, con escenas de los otros proyectos, la interfaz real, el logo animado y el
  cierre «Para Windows y Mac» (la de Mac está en beta: cambia ese texto si prefieres nombrar solo Windows). Usa la
  canción con un tramo repetido y trae efectos en capas aparte, que puedes borrar.
- **Un solo escritorio** (18 s, 9 piezas), **Sin dar vueltas** (10 s, 8), **Preguntas sin fin** (16 s, 12) y **Buenos
  días** (12 s, 8): cuatro videos de referencia recreados, apaisados y con marcas genéricas. «Un solo escritorio» sale
  de un original 4:5 con los márgenes desenfocados: aquí va el cuadro apaisado.
- **Promo de Prime Cut Pro (canción completa)** (118 s): las escenas de la promo de 84 s más animar, color, formatos y
  sonido, y ráfagas de dos segundos donde la canción se acelera. Usa la canción entera, sin cortes.
- **Postales de Suiza** (14 s, 3 piezas): columnas, tres golpes de barras, título que se descifra y franja que se abre
  sobre cortes al ritmo, con fotos de ejemplo o las tuyas. La silueta recortada del original no está.
- **Promo de Prime Cut Pro** (apaisado, 84 s, 11 escenas): el anuncio de la aplicación, montado al ritmo de una
  música de 120 pulsos por minuto (cada escena empieza en un compás). La música es la que esté en
  `Audio original\Promo Prime Cut Pro.mp3` (se usan sus primeros 78 s y su último compás y medio); no va en el
  programa. La interfaz que se ve son fotos de la aplicación de verdad (`ui/public/promo/app`) y lo que se mueve
  dentro se dibuja con las piezas, transiciones, efectos y LUTs del editor. Textos y cifras se cambian a la
  derecha. Cuando cambie la interfaz, `bash tools/capturas-promo.sh` repite las fotos.
- **Crea tu app** (36 s, 11 piezas), **Flujo Pro** (12 s, 7), **De la idea a la app** (30 s, 13) y **Bandeja
  inteligente** (44 s, 16): cuatro videos de referencia recreados, apaisados y con marcas genéricas.
- **Arquitecto de agentes** (apaisado, 67 s, 22 piezas), **Motor de voz** (vertical, 54 s, 14 piezas) y **Agentes de voz**
  (vertical, 1 min, 26 piezas): tres videos de referencia recreados.
- **Asistente** (vertical, 35 s), **Anuncio de app** (horizontal, 23 s) y **Palabras al ritmo** (vertical).
- **Postales con mis fotos**: 13 segundos y medio con una toma de apertura, columnas que entran de una en una, barras
  que se cierran, un título que se descifra y cortes al ritmo, con los videos y fotos de tu biblioteca.
- **A mi manera** y **Guardar este montaje** (tus propios proyectos base).

Las marcas, textos y sellos de ejemplo son genéricos («Tu Marca») y los nombres de persona, inventados: pon los tuyos.

**Fotos de ejemplo:** una pieza sin fotos propias enseña las de `ui/public/muestras` (hechas con IA, de
`biblioteca-mocks`): productos, lugares, personas y caras para los avatares. Con tus fotos, mandan las tuyas.

**Audio de las plantillas:** los que recrean un video suenan con su audio, que está en `audios-plantillas`. Al
compilar desde el código, la aplicación copia a `Documentos\Prime Cut Pro\Sonidos\Audio original` los que falten.
La mayoría es de quien hizo cada video. Desde el 1/12/2026 entra en el instalador, junto a `audios/` (tus efectos) y `sonidos-plantillas/` (los 54 sonidos y músicas que usan las plantillas): en el primer arranque se copian a `Sonidos` lo que falte. Repartirlos es cosa de quien tiene los derechos.
«Asistente», «Anuncio de app» y «Palabras al ritmo» usan música generada con ElevenLabs, que no está en el
repositorio: sin ella suenan solo con los efectos de repuesto.

## Construir desde cero

- **Formas** con relleno liso, degradado en ángulo, radial, **esfera**, **mármol** que se mueve o **cristal**; sombra
  suave, esquinas, borde, rayas y resplandor.
- **Línea libre** y **Figura libre**: los puntos se ponen y se arrastran a la derecha, rectos o en curva; con el
  movimiento *Se dibuja* la línea avanza por su recorrido.
- Textos, iconos, fotos, fondos y **fotogramas clave** (posición, escala, giro, opacidad) que pasan de una a otra:
  suave, constante, frena, arranca despacio, se pasa, muelle o rebota.
- **Guardar como elemento** (arriba a la derecha, con las capas elegidas): queda en *Gráficos → Mis elementos* y se
  puede guardar en un archivo para pasarlo a otro equipo.
- **HTML animado** (*Elementos*): HTML, CSS y JavaScript dentro del video, cuadro a cuadro y con las
  letras del catálogo: `@keyframes`, transiciones, GSAP, anime.js o lienzos. Los guiones corren aislados y con el reloj
  del video, así que se ve y se exporta igual en cualquier equipo.
- **Video escrito en código**, con un sistema propio (sin Remotion): un archivo `.mjs` dice el formato, la duración y
  las capas, y `node agent/cli.ts codigo intro.mjs` lo convierte en un proyecto editable. Con `--tabla` sale un video
  por fila; con `--vigilar` se rehace y se ve en la ventana cada vez que guardas. También se escribe dentro de la
  aplicación, en el módulo **Código**: «Ver» (Ctrl+Intro) lo monta y lo enseña en el visor. Guía:
  [codigo](agent/skills/primecut/codigo.md).

### Partes de una pieza hecha

Con una pieza elegida, **Partes de la pieza → Ver las partes** (a la derecha) lista de qué está hecha, con miniaturas:

- cada parte se puede **ocultar** o **cambiar de color**; los textos que la pieza trae por dentro se **reescriben**;
- **Sacar a su capa** la pone aparte, y **Separar todas en capas** pone una por pista: cada una se mueve, se cambia de
  tamaño, se retrasa, se le ponen fotogramas clave o se borra sin tocar las demás. La animación sigue siendo la de la
  pieza.

Una parte es lo que se pinta desde un mismo sitio: si una lista tiene ocho filas, las ocho van juntas. No se puede
cambiar la forma de una parte ni el recorrido de su animación (para eso, ocúltala y dibuja la tuya). Con una pieza
muy separada, exportar tarda más; y si le cambias mucho los textos, revisa las partes ocultas.

Desde cero tampoco se arman a mano las transformaciones de una forma en otra, las partículas ni cosas en 3D como el
globo.

## Montaje con varios clips

Eligiendo dos o más videos o fotos, la pestaña *Video* ofrece:

- **Pantalla dividida** en columnas, filas o cuadrícula, entrando a la vez o de uno en uno.
- **Cortes al ritmo:** todos duran lo mismo (por ejemplo 0,13 s).

## El panel de la derecha

Arriba, el nombre de lo elegido, cuánto dura y un menú de tres puntos (guardar como elemento o preajuste, duplicar,
eliminar). Debajo, las pestañas que le valen:

| Elegido | Pestañas |
|---|---|
| Pieza o texto | **Contenido** (textos, fotos, logo) · **Estilo** (colores, letra, tamaño, posición) · **Animar** (entrada, salida, sonido, claves) · **Más** |
| Forma | **Estilo** · **Animar** · **Más** |
| Video o foto | **Básico** (posición, quitar fondo, velocidad, volumen) · **Color** · **Audio** · **Animar** · **Más** (máscara, estabilizar, recortar, curva) |

En **Más → Información** se le puede poner **nombre a una capa**: es el que enseña el timeline.

**Propiedades añadidas:** *Añadir propiedad* está arriba de **Estilo** (textos, formas y piezas) y de **Color**
(videos, fotos y capas de efectos). Textos, formas y piezas admiten **Resplandor, Sombra, Desenfoque, Brillo,
Contraste, Saturación** y **Tono**; videos y fotos, las cinco últimas (no resplandor ni sombra).

**Animarlas:** cada propiedad tiene *Animación* (sube o baja al empezar o al terminar, o late) y, a mano, un **rombo**
junto a cada número que pone una clave en el cursor. Las claves se ven en el timeline como rombos celestes, se salta
entre ellas desde el panel y se elige cómo se pasa de una a otra.

**Animar colores:** el del texto o la forma, el segundo color, el de acento de una pieza, el de la luz y el de la
sombra. Cada uno con su rombo; entre claves el color se mezcla.

## Gráficos y sonidos

**Gráficos** (barra de arriba): **fondos** de degradado animados (manchas, degradado que gira, halo, aurora, puntos de
luz, cuadrícula, burbujas) con 12 paletas y colores y velocidad propios, y **elementos** (caja que se escribe, botón con
brillo, cursor que hace clic, tarjeta con lista, nombre y cargo, contador, barra de progreso, barras, dona, texto
resaltado, señalar). Un fondo va debajo de todo; sin ningún video se crea una base negra.

En **Audio** todos los sonidos salen como **cuadros verdes**, por **categorías** y con **buscador**. Cada uno se
**oye con ▶ antes de ponerlo**; se añade con +, doble clic o arrastrándolo al timeline.

- Tu biblioteca: los MP3 de `Documentos\Prime Cut Pro\Sonidos`, una carpeta por categoría. Lo que dejes ahí aparece.
- **SND** (snd.dev, Dentsu): 82 sonidos de interfaz grabados; gratis también para uso comercial, sin redistribuirlos tal
  cual, así que viven en tu carpeta y no van dentro del instalador. Las plantillas los prefieren para la interfaz.
- **Añadir a mi biblioteca…** copia tus audios (por ejemplo los que bajes de Pixabay) a «Mis sonidos».
- **Premium naranja**, **Premium verde** y **SFX nocturno**: efectos separados de videos de efectos sin música. Los
  nombres de «SFX nocturno» son genéricos (el video no los traía). Son de quien hizo cada video: revisa sus derechos
  antes de usarlos en algo comercial. Viven en tu carpeta y no van en el programa.

**Tu logo:** las piezas con marca tienen a la derecha el apartado **Logo**: importa un SVG, PNG, WebP, AVIF o JPG,
píntalo de un color si lo necesitas y ponlo **en todo el proyecto**.

**Fotos:** JPG, PNG, WebP, AVIF, HEIC, TIFF, BMP y SVG se reconocen por su contenido, aunque tengan otro nombre. Un
WebP animado entra como foto (su primer cuadro).

**Piezas con sonido:** al añadir un clic, una cortina, una notificación, un mensaje, un producto o un texto, entra
también su efecto como una pista de audio atada a la pieza: la sigue si la mueves y se borra con ella. A la derecha,
en **Sonido**, se escucha, se cambia por otro de tu biblioteca o se quita. La casilla **Piezas con sonido** de
*Gráficos* lo apaga para las que pongas después.
- Los de ElevenLabs se generan fuera de la aplicación con `node tools/generar-sonidos.mjs` (lee la clave de `.env`).

Los proyectos de motion usan los de tu biblioteca y su música si los tienes; si falta alguno, ponen el de la aplicación.

**Una sola vez cada cosa:** las listas enseñan lo que se dibuja distinto. Lo que solo cambia un color, un fondo, un
acabado, una letra o un texto es un **ajuste** de lo que ya está puesto, a la derecha.

**Gráficos** tiene además más de 2.100 iconos (se buscan en español) y unos 1.000 emojis, cada uno con 6 estilos y 6
movimientos, fondos, elementos y **escenas** de interfaz (formulario, orbe, chat, calendario, reloj, código…).

**Gráficos → Nuevos** (lo primero que sale): las piezas del último video de referencia — planeta que se ilumina,
ventana de código, nodos, marca que se arma, pasos, árbol de flujo, canales en abanico, teléfono de cristal, prueba
A/B, sellos, candado en la nube, globo, círculos y cierre de marca. Cada video nuevo va en su propio par de archivos
(`model/kit-*.ts` y `media/*.ts`), con el grupo delante.

### Segunda tanda de diseños

100 diseños que no son variaciones de color:

- **14 cortinas** (panal, burbujas, azulejos que voltean, brochazos, cremallera, abanico, bloques, peine, rayo, eco,
  pasar página, cintas, triángulos, molinillo).
- **10 gráficas** (velocímetro, líquido, mapa de rectángulos, burbujas, polar, pirámide, cascada, mapa de calor, hoja
  de ruta, antes y ahora).
- **14 fondos** (cordilleras, ciudad, figuras ochenteras, cintas, galaxia, brasas, lava, cubos, piscina, velocidad,
  telón, nubes, circuito, papel en capas).
- **12 familias de formas** (nube, gota, luna, hoja, rayo, escudo, cinta, corona, sol, anillo en partes, puntos,
  arcoíris).
- **14 LUTs** (categoría *Creativos*), **12 animaciones de texto**, **12 efectos** y **12 transiciones** (grupo
  *Novedades*).

### Segunda vuelta: 114 efectos y 106 transiciones

114 efectos animados más y 106 transiciones más, cada uno con su propia coreografía: no son familias que solo cambian
una cantidad, un periodo, una dirección o un color.

- **Efectos** (repartidos en las categorías): Cámara, Impactos, Zoom, Giros, Glitch, Retro, Luz, Ondas, Espejos,
  Dibujo y Ambiente. En total la aplicación tiene
  **339 efectos animados**. Usan las operaciones de sombreador estrenadas antes (caleidoscopio, espejos, bloques,
  póster, semitono, contorno, túnel, inclinar, tramado, tiras verticales y polares), que valen igual en el visor y en
  la exportación.
- **Transiciones** (repartidas en las categorías): Choques, Zoom, Giros, Máscaras, Luces, Texturas, Fluidos, Cine
  y Especiales. En total hay **1.394 transiciones propias** (1.442 con las de FFmpeg), todas
  empezando y acabando con las dos imágenes en reposo.

### Carruseles, productos, cristal, llamadas y motion

En **Gráficos** hay ocho grupos de piezas animadas (214) y 18 fondos más (27 en total):

- **Carruseles** (50) y **Productos** (15): toman las fotos de tu biblioteca. A la derecha se añaden más, se ordenan,
  se quitan y se encuadra cada una (acercar y mover). Se cambian textos, precios, ritmo, esquinas y separación.
- **Cristal** (48): botones, buscadores, barras, menús, avisos, tarjetas, reproductor, calendario, boleto y controles
  de cristal líquido. Desenfocan lo que tengan debajo; se ajusta el desenfoque y el color del cristal.
- **Redes** (18): publicaciones, video vertical, encuestas, cuenta regresiva, chat en vivo, pantalla final…
- **Rótulos** (17): nombre y cargo, cintillo de noticias, marcador, ubicación, última hora…
- **Datos** (16): carrera de barras, columnas, líneas, dona, radar, tablas, clasificación, mapa de puntos… con tus
  cifras.
- **Llamadas** (11): entrante, en curso, de video, en grupo, isla, nota de voz, contactos y chat.
- **Motion** (39): palabras de golpe, rebotes, subtítulo palabra por palabra, contadores, anillos, hoja de ruta,
  precios, opiniones, ventanas, collage y más.
- **Fondos:** con el primer cuadro de colores, cada fondo usa los suyos; o elige una paleta.

En el cristal el **acabado** se elige a la derecha (21, con *Liquid glass* y los oscuros); arriba, **Todos / Claro /
Oscuro**. En los carruseles, el **marco** de las fotos (9).

**Nada se queda quieto:** después de entrar, cada pieza sigue flotando y la cruza un brillo. En «Mientras está» se
cambia (flota, late, se balancea, rebota, solo brillo) o se deja **quieta al terminar**; quietas exportan más rápido.
Los **efectos clásicos** (desenfoque, espejo, caleidoscopio…) se ponen en movimiento; el interruptor de la lista los
devuelve quietos. Seis escenas de interfaz (tarjetas con selección, chat, mundo que se vuelve tarjeta, lista de
avisos, dos piezas y cinta de código) duran unos dos segundos y desaparecen.

En todas se elige con qué **aparecen** (rebote, elástico, resorte, giro, desenfoque…) y qué hacen mientras están.
El cristal pierde el desenfoque si a la capa se le pone además una animación de la pestaña *Animar* o un modo de
fusión: usa su «Aparece con».

## Formas

En la barra de arriba, junto a Efectos: **Formas** (19: rectángulos, círculo, anillo, marco, línea, flechas,
estrella, corazón, bocadillo…). Un clic la pone en el cursor o se arrastra al timeline. Sobre el video se **arrastra**
para moverla y `Alt` + rueda la agranda (los textos también). En el panel: color, relleno, borde, sombra, resplandor,
medidas y giro; y como cualquier capa se anima, se funde y se exporta.

- **Color:** cuatro ruedas (maestro, sombras, medios y luces) con brillo y saturación, además de exposición,
  contraste, saturación, temperatura, tinte y tono. Parada RGB, histograma o vectorscopio bajo el visor para medir.
- **Curva de velocidad** (pestaña *Velocidad*): nueve preajustes (Montaje, Héroe, Bala, Salto…) y edición de los puntos:
  arrastrar, doble clic para añadir o quitar. Se pueden guardar las propias. La voz va en trozos a velocidad fija, así
  que en una curva muy brusca puede notarse algún salto en el sonido.

## Motion graphics sin ser técnico

**Plantillas → A mi manera** (o el botón de arriba en *Gráficos*): se elige un punto de partida (anuncio de
aplicación, solo textos, presentar un producto, explicar cómo se usa o de cero), se cambian los textos de cada escena,
se reordenan y se pulsa **Crear video**. Monta fondos, escenas, cortinas, sonidos y música en capas que luego se
retocan. Se eligen formato, colores, ritmo y cómo se pasa de una escena a otra.

En **Gráficos**:

- **Pantallas** (26): arrastrar el producto y pedir, escribir y generar, elegir en cuadrícula, generando, fotos en
  escalera y en órbita, lista que se escribe, redes, tu pantalla que se aleja, cierre, notificaciones, panel de cifras,
  tienda, perfil, música, mapa, reserva, mensajes, pago, video, buscador, bienvenida, instalar, planes, opiniones y
  tareas.
- **Textos** (28): uno entra y otro sale, empujes, rebotes, zoom a través, cámara que persigue las palabras, escribir y
  borrar, descifrar, barrido, rápido-lento y lento-rápido, entre otros. Cada línea escrita es un paso.
- **Clics** (21 y 168 combinaciones): cursores y manos que viajan en curva, hacen clic, arrastran, seleccionan y
  desplazan. El punto del clic es el de la capa: se arrastra sobre el video.
- **Transforman** (15): formas que cambian de tamaño y de forma (punto → botón → tarjeta, trazo → logo, barras → dona).
- **Cortinas** (26): tapan un corte y descubren la escena siguiente; con un clic se centran en el corte más cercano.
- Tres fondos nuevos: manchas líquidas claras, resplandor sobre noche y matriz de puntos.

En **Animar** hay trayectorias curvas (arco, S, espiral, ocho…) y ritmos «entra rápido y frena» y «arranca lento y sale
disparado». Las transiciones propias tienen además **Ritmo**, y hay ocho nuevas en *Del anuncio*, como seis efectos.

Los paneles tienen **Todo**, **★ Favoritos** (la estrella de cada ficha), **Recientes** y las categorías.

### Entrada, salida y movimiento natural

Arriba del panel de una pieza, **Entrada** y **Salida** enseñan 13 maneras en marcha (golpe de zoom, zoom desde cerca,
latigazos, cae y rebota, elástico, girando, enfocando…) y cuánto tardan. Las piezas recién puestas ya entran con golpe de
zoom y salen alejándose (menos fondos, cortinas, clics y subtítulos). El **desenfoque de movimiento** viene puesto y solo
actúa donde algo corre; se apaga en el mismo panel. En «Mientras está» hay además cámara que se acerca, cámara en mano y
golpes de zoom. En videos y fotos, las animaciones de la pestaña *Animar* traen ya su desenfoque.

### Formas rellenas con una foto

Cualquier forma puede rellenarse: en *Estilo*, **Rellenar con una foto**. En *Contenido* se cambia, se acerca y se
mueve; si otras capas llevan la misma foto, se pueden cambiar todas a la vez.

### Las fotos de una pieza

A la derecha se ven numeradas las que la pieza enseña, también las de ejemplo: un clic en una la cambia por un archivo,
una de la biblioteca o un ejemplo. Las piezas con icono, y los avisos con aplicación, se eligen igual, viendo el dibujo.
**Elegir y encuadrar fotos…** abre
el editor: se añaden con un clic (o importando y soltando archivos), se cambia una, se encuadra arrastrándola y se ve la
pieza en marcha. Al ponerla se llena con las fotos de la biblioteca; la primera que se elija empieza la lista propia.
Lo importado desde el editor entra por orden de nombre.

### Transiciones, cámara y desenfoque

En **Transiciones**, las categorías **Más** tienen 102 movimientos (empujar, entrar encima, zoom hacia cinco puntos,
giro, empujar con zoom, empujar girando, estirón). Con una puesta, **Acabado** elige entre 11 (limpio, golpe seco,
muy borroso, colores separados, destello, por negro, glitch, ondas, bloques, luz cálida, de película) y **Ritmo** cómo
reparte el tiempo. Las transiciones propias se desenfocan según lo rápido que van.

La **Cuadrícula** (como las transiciones «MultiGrid» de Premiere) rompe la escena en baldosas que crecen una tras otra:
cuatro tamaños (2×2, 3×3, 4×4 y 5×3) y diez órdenes (fila, columna, serpiente, dos diagonales, aleatorio, espiral,
ajedrez, del centro afuera y de las orillas adentro). Sale en **Transiciones** (una ficha por tamaño), en las entradas y
salidas de *Animar*, y en el plugin **Cuadrícula**, que además deja el espaciado entre baldosas y la redondez de las
esquinas. En el visor y al exportar se ve igual. Quedan fuera de este plugin el flash, el sonido por baldosa y la
cuadrícula de videos de la herramienta original.

La categoría **Cámara** pasa de un clip a otro como si se moviera la cámara: giro a los cuatro lados, zoom y giro
borrosos, ojo de pez, remolino, abombado, enfoque desde las orillas y barridos suaves. En *Animar* hay seis entradas
y salidas del mismo estilo. Las tres plantillas cambian de escena así.

Las pantallas pueden llevar cámara (se acerca, se retira, paneo, órbita, hacia un punto, en mano, golpes) en «Mientras
está», con desenfoque de movimiento, y **Fondo desenfocado** a la derecha: tu foto, luces o un color.

### Letras, formas y LUTs

- **Texto → Letras** (y *Letra* en el panel de la derecha): las de la aplicación, las instaladas en Windows y unas
  2.100 del catálogo libre Fontsource (las de Google Fonts y más), cada una con su muestra, por categorías, con
  buscador y favoritos. **Las del catálogo necesitan internet la primera vez**: se bajan de `api.fontsource.org` y
  `cdn.jsdelivr.net` al verlas o usarlas y quedan guardadas en el equipo.
- **Formas:** las figuras de cada familia (polígonos, estrellas, flores, engranajes, manchas, rosetas, ondas, espirales,
  arcos, flechas, bocadillos, marcos) en relleno, contorno, doble, a rayas, degradado o brillo, quietas o con 12
  movimientos. Puntas, grosor, redondeo y demás se ajustan a la derecha.
- **LUTs:** 164. Con uno puesto, **Remate** le añade cálido, mate, luces doradas, nocturno… (24).

Lo que se pone o se alarga encima del video **no se recorta**: si pasa del final, la pista principal crece con un
trozo negro que se quita solo al volver a meterlo. La música más larga que el video sí se corta al final.

### Fondo por defecto y fondo del visor

- **Todo proyecto trae su fondo.** Un proyecto nuevo (también el de una plantilla, uno vacío o uno importado) empieza
  con un **fondo negro de 5 s** en la pista principal: sin videos ni fotos ya puedes poner textos, formas, gráficos,
  efectos, capas de ajuste, cámaras y sonidos, y reproducir. No es un archivo (no hay nada que perder ni que
  localizar): crece con lo que pongas encima y no baja de su mínimo; se puede elegir, alargar arrastrando su borde
  o borrar como cualquier clip (si no queda nada, vuelve). El primer video o foto que añadas ocupa su lugar.
  En disco es un hueco de la pista principal con `canvas` (`"media": -1`); los proyectos antiguos con
  `Base 16x9.png` se abren igual y se guardan ya sin ese archivo.
- **Dos botones bajo el visor** (junto al zoom): **Fondo negro** (como se ve y se exporta) y **Transparencia
  (cuadrícula)**, que no pinta el fondo y deja ver los cuadros grises y blancos de cualquier imagen sin fondo. Solo
  cambia cómo lo ves: ni el proyecto ni la exportación ni las vistas rápidas cambian. Se recuerda y vale en pantalla
  completa.

### Mapas

**Gráficos → Mapas:** 17 mapas animados. A la derecha: lugares, los tres colores, 8 combinaciones listas y el dibujo
(plano, digital, holográfico, puntos, hexágonos, rayas, cuadrícula, circuito o contornos).

- **Geográficos:** país señalado desde el mundo, globo que gira, silueta que se dibuja, puntos, chinchetas, rutas,
  vuelos, países pintados, cifras por país, burbujas, dos países y viaje parada a parada. Un lugar es un país, una
  ciudad de la lista de la aplicación o `Nombre|18.47, -69.9`. Los contornos (Natural Earth) **necesitan internet la
  primera vez** (`cdn.jsdelivr.net`).
- **Calles:** ruta a tu local, sitios cercanos, reparto, radar y «Estamos aquí». Son planos **inventados**, no tu
  barrio real; el número de *Plano* cambia el dibujo. No necesitan internet.

### Notificaciones y cristal oscuro

**Gráficos → Notificaciones:** 20 avisos animados (baja, apilados, pantalla bloqueada, isla, respuesta, llamada, grupo,
píldora, contador, me gusta, seguidor, en directo, recordatorio, subida, lluvia, escritorio, escribiendo, nota de voz,
con foto, sonando) y 9 listas que se transforman. 28 aplicaciones (WhatsApp, Instagram, TikTok, YouTube, Facebook,
Telegram, X, Spotify, Gmail…), en claro, oscuro, **liquid glass** (claro u oscuro), cristal o el color de la app; la app y
el estilo se cambian a la derecha. En las de varios avisos, cada línea es `app|quién|mensaje`. Los iconos son dibujos
simplificados y las marcas son de sus dueños. No hay bancos ni pagos con marca (el aviso de «Banco» es genérico).

### Efectos de texto, tarjetas, mensajes y calendario

- **Efectos de texto:** 36 (rebote suave, degradados en marcha, crecer, parpadeo, revelado con rebote), con 7 pinturas
  a la derecha. En cualquier pieza del catálogo se puede elegir **cualquier letra**.
- **Tarjetas con brillo** (12), **Mensajes** (9) y **Calendario** (9), con sus textos, fotos y colores.
- Dos entradas nuevas para cualquier pieza: *Aparece parpadeando* y *Se revela y rebota*.

### Perspectiva

**Perspectiva** (a la derecha, en gráficos, textos y formas): *Vertical*, *Horizontal*, *Inclinar* y las **cuatro
esquinas para arrastrar**, medidas sobre el tamaño de la pieza. Solo deforma el plano.

**Fondo de la pieza** (a la derecha) quita la tarjeta, o el mar y las calles de un mapa, y la deja sobre el video.

**Timeline:** arrastrando en un hueco de las pistas o debajo de ellas se traza un **recuadro** que elige todo lo que toca (con Ctrl o Mayús,
además de lo ya elegido). Al mover, soltar o estirar, las piezas se pegan **al ras** de sus vecinas sin pisarlas.

## Voz, texto y ritmo

- **Subtítulos palabra por palabra** (*Texto → Subtítulos*): palabra resaltada, una grande cada vez o van apareciendo.
- **Cortar por el texto**: escucha el video, se tachan palabras, muletillas o pausas y se quitan del timeline.
- **Narrar un texto** (*Audio*): lo lee una voz instalada en Windows, sin internet.
- **Marcar picos o ritmo** (botón de la onda en la barra del timeline, junto a la bandera; o en *Audio*): pone marcadores en la regla
  en los **puntos altos** del audio o en los golpes de la música. Usa el audio elegido; lo que muevas se pega a ellos.
- **Igualar color con** otro clip (pestaña *Color*).
- **Mis plantillas** (*Plantillas → Guardar este montaje*): vuelve a usarlas, si quieres con tus videos y fotos.
- **Reunir proyecto en una carpeta** (panel *Medios*): copia el proyecto y sus archivos para llevarlo a otro equipo.

## Clic derecho y pistas

**Clic derecho** sobre un clip: cortar ahí, **Reemplazar con…**, duplicar, copiar, pegar, eliminar, silenciar, separar el
audio, congelar, invertir, ocultar, animar, color, velocidad, posición y marcador. En un sitio vacío: pegar, marcador,
texto o importar.

Cada pista de video tiene su **ojo**: lo oculto no se ve ni se exporta (su sonido sigue). Y todas, también las de
audio, tienen su **altavoz** para silenciarlas. La barra amarilla de un clip
dice cuánto duran sus animaciones de entrada y de salida.

## Vista

- **Timeline:** barra horizontal debajo para desplazarlo (o la rueda); deslizador de zoom, lupas o `Ctrl` + rueda; llega a ver cuadro a cuadro. La escala **no cambia sola**
  al cortar, mover o alargar clips; el botón ↔ ajusta todo a la ventana. Arrastrando un clip hasta un lado, se desplaza.
- **Visor:** la rueda acerca la imagen solo para mirar (y arrastrando te mueves); con el porcentaje se vuelve a la
  imagen entera. `Alt` + rueda agranda el clip dentro del cuadro: eso sí cambia el video.
- **Apariencia** (Ajustes): tema y tamaño de la interfaz (viene en 85 %).

## Exportar

| Método | Qué hace |
|---|---|
| Sin recodificar | Copia el video y solo recodifica los bordes de cada corte. El más rápido. Solo H.264 con el mismo tamaño |
| Instantáneo | No recodifica nada; cada corte se amplía hasta el keyframe. No admite pistas conectadas ni fundidos |
| Recodificar | Cualquier formato y mezcla de videos |

**Video:** MP4 (H.264, HEVC, AV1), MOV (H.264, HEVC, ProRes, DNxHR), MKV, WebM (VP9, AV1), AVI, MXF, GIF.
**Audio:** MP3, M4A, WAV, FLAC, Opus.
**Preajustes:** YouTube 1080p, Reels/TikTok, cuadrado, solo audio.

Nunca se sobrescribe un archivo: si el nombre existe, se numera.

**HDR:** con videos HDR en el montaje, **Conservar HDR** exporta en HEVC de 10 bits. Los textos, las piezas y las
capas van encima sin perderlo; los tramos con filtros, efectos, movimiento, fusiones o cristal sobre el video salen en color
normal, y el visor siempre enseña color normal.

**Otros editores:** *Configuración del video → Otros editores* guarda un **XML** (Premiere, DaVinci, Final Cut 7) o una
**EDL**, y también los trae (**Traer montaje** en el inicio). Viajan cortes, pistas, velocidad, volumen y marcadores; no los
textos, las piezas, los efectos ni el color.

Con marcas `I`/`O` puedes exportar **solo el tramo**, y **Añadir a la cola** permite exportar varios seguidos; la cola
sigue ahí aunque cierres la aplicación. Los **marcadores** se guardan como capítulos (MP4, MOV, MKV, WebM y M4A) y la
lista se puede copiar para la descripción de YouTube.

**Exportación rápida por cuadros.** Sin videos en el timeline (solo gráficos, textos, fotos, formas y capas), y también con videos 
cuando hay **tres o más capas de gráficos** encima, la exportación completa la compone la propia interfaz, cuadro a cuadro, 
igual que el visor (recorte de personas, cristal, mezclas, desenfoque de movimiento), y el motor solo codifica y mezcla el 
audio. Con videos se avanza por ellos esperando a que cada uno entregue su cuadro exacto. En este equipo, el proyecto 
Asistente (35 s, 720×1280) pasa de unos 7 minutos a 1, y el de la agente inmobiliaria (41 s, 11 planos de video y unas 
150 capas animadas) de más de 25 minutos sin terminar a 1 min 49 s. Un tramo marcado también la usa. El motor, capa a 
capa, se queda para otra forma de cuadro, GIF, tablas de color (.cube), la cola, y como respaldo si el visor no puede 
sacar los cuadros (avisa). Cada cuadro viaja como JPEG de calidad 0,97. Para medir una exportación lenta del motor, 
la variable de entorno `PRIMECUT_TRACE` (una ruta) apunta cada llamada a ffmpeg con su duración.

## Límites

- Hasta 64 pistas de video y 64 de audio. Las de **arriba tapan** a las de abajo; la principal va en medio y las de
  audio no cambian la imagen. Una **capa de efectos** actúa sobre todo lo que tenga **debajo**, no sobre lo de encima.
- Con huecos en la pista principal hay que exportar recodificando.
- Textos, color, transiciones, efectos, LUTs, capas, curvas de velocidad y fusión obligan a exportar
  recodificando. Los efectos en movimiento y las capas se calculan cuadro a cuadro en el procesador: alargan bastante
  la exportación.
- El croma, las máscaras y las esquinas alargan la exportación. Con fotogramas clave o animaciones a la vez, lo que
  una esquina sacada hacia fuera sobresalga del clip puede salir recortado.
- Muchos subtítulos y, sobre todo,
  animaciones en bucle largas alargan bastante la exportación (cada cuadro del texto se dibuja aparte).
- El grano y el temblor no caen exactamente igual en la vista previa que al exportar; *Disolver* tampoco punto por punto.
- Fotos, encuadres, formato distinto al del video y cambios de velocidad obligan a exportar recodificando.
- Varias capas de video a la vez exigen más al equipo y la vista previa puede saltar cuadros.
- En un equipo con poco margen (CapCut o muchos navegadores abiertos) la vista previa salta cuadros.
- `J` retrocede mostrando cuadros sueltos y sin sonido.
- Un video cuyo inicio esté recortado por "lista de edición" puede rechazarse al exportar sin recodificar.

## Agentes y consola

### Usarlo con una IA: skill, MCP y consola

**Para empezar en un minuto:** [primecutpro.app/conectar](https://primecutpro.app/conectar). Copias un texto, lo pegas en
Codex, Claude, OpenCode o la que uses, y ella instala el programa, se conecta y copia las skills.

**¿Por dónde empieza una IA?** [GUIA-PARA-IA.md](GUIA-PARA-IA.md) dice qué camino usar (MCP, consola, la ventana abierta,
el navegador, la demo o el agente de la aplicación) según lo que puede hacer la IA y lo que quiere la persona.

Claude Code, Gemini CLI, Codex, OpenCode, Cursor, VS Code, Windsurf, Antigravity y Claude de escritorio pueden crear y
editar proyectos. Todo está en este repositorio, sin claves ni coste:

| Qué | Dónde | Para qué |
|---|---|---|
| **Servidor MCP** `primecut` | [`agent/mcp.ts`](agent/mcp.ts) · ya configurado en [`.mcp.json`](.mcp.json) | Las herramientas (`primecut_capas`, `primecut_catalogo`, `primecut_web`…) para cualquier editor con MCP |
| **Skill** | [`agent/skills/primecut/SKILL.md`](agent/skills/primecut/SKILL.md) y sus guías (copias en `.claude/skills` y `.agents/skills`) | Cómo crear, recrear y revisar videos; [lecciones](agent/skills/primecut/lecciones.md) con los errores ya cometidos |
| **Consola** | `node agent/cli.ts ayuda` | Lo mismo por comandos, para cualquier agente que ejecute órdenes |
| **En un navegador** | `node agent/cli.ts servidor` · o Configuración → Agentes → «Servir» · o MCP `primecut_servidor` | La aplicación entera servida en `127.0.0.1` (con clave): una IA que maneja un navegador la usa con `window.primecut`, con proyectos y exportar con FFmpeg. Guía: [`ui/public/agentes.md`](ui/public/agentes.md) |
| **Instrucciones** | [`AGENTS.md`](AGENTS.md), [`GEMINI.md`](GEMINI.md) | Lo que lee cada agente al abrir el repositorio |

Con la aplicación instalada no hace falta el repositorio: **Configuración → Agentes** conecta de una vez los programas
que encuentra en el equipo y prepara Node si falta. A mano, la configuración MCP es:

```json
{ "mcpServers": { "primecut": { "command": "node", "args": ["ruta/a/agent/mcp.ts"] } } }
```

`node agent/cli.ts config <editor>` la escribe por ti. Todo el detalle en [agent/README.md](agent/README.md).

Un agente que vea imágenes puede además **recrear un video**: se le pasa el archivo, lo analiza, lo monta en capas
editables, mira cómo queda comparándolo con el original y te lo abre para retocarlo.

Además puede usar **lo que hacen los botones** sobre cualquier proyecto, también los tuyos: escuchar lo que se dice,
subtítulos, voz narrada, quitar silencios y muletillas, estabilizar, invertir, congelar, seguir un objeto, pasar a
vertical y exportar. La aplicación lo hace fuera de la pantalla y deja la versión anterior al lado.

```powershell
node agent/cli.ts ayuda
```

## Cómo está hecho

| Carpeta | Qué hay |
|---|---|
| `ui/` | Interfaz (React + TypeScript). `src/model` es el modelo puro; `src/media` dibuja piezas y reproduce |
| `src/PrimeCut.App/` | La ventana (WPF + WebView2): archivos, proyectos, sonidos, voz |
| `src/PrimeCut.Engine/` | Análisis y exportación con FFmpeg |
| `src/PrimeCut.Cli/` | Consola de verificación del motor |
| `agent/` | Consola y servidor MCP para agentes |
| `audios-plantillas/` | Audio de las plantillas |
| `audios/`, `sonidos-plantillas/` | Tus efectos de sonido y los sonidos que usan las plantillas |
| `instalador/`, `tools/`, `tests/`, `docs/` | Instalador, utilidades, pruebas y notas de las primeras fases |

La interfaz y la aplicación se hablan con mensajes JSON. Un proyecto `.primecut` es un JSON con la lista de archivos,
los clips y las capas.

## Derechos y privacidad

- Todo se procesa en tu equipo, sin cuenta obligatoria ni telemetría. Solo se usa internet para las letras del catálogo y los
  mapas (la primera vez), para bajar el modelo de subtítulos, para mirar si hay una versión nueva y, si entras con Google,
  para compartir por tu Drive.
- **Código abierto con [licencia MIT](LICENSE)**: puedes usarlo, cambiarlo y repartirlo, también con fines comerciales.
  Quedan fuera el material de terceros (`audios/`, `audios-plantillas/`, `sonidos-plantillas/`, parte de `ejemplo/`…,
  ver [AVISOS-DE-TERCEROS.md](AVISOS-DE-TERCEROS.md)) y la marca: una copia modificada lleva otro nombre y otro logo.
- Para aportar código, plugins o recambios libres de los sonidos: [CONTRIBUTING.md](CONTRIBUTING.md).
- FFmpeg es GPL; H.264 y HEVC tienen patentes.
- Nunca subas `.env`: ahí va la clave de ElevenLabs.

## Pruebas

Los guiones de `tests/` comparan lo exportado cuadro a cuadro con los originales y conducen la aplicación solos.

```bash
bash tests/make-media.sh <carpeta>
```

```bash
cd ui && npm test && npm run build && cd .. && node --test agent/agent.test.ts && dotnet build -c Release
```

```bash
bash tests/edit.sh <carpeta>       # edición con teclado
bash tests/tracks-app.sh <carpeta> # pistas y música
bash tests/tools.sh <carpeta>      # imán, huecos, separar audio, fotograma
bash tests/home.sh <carpeta>       # pantalla de inicio y proyectos
bash tests/extras.sh <carpeta>     # fundidos, música que baja, copiar y pistas
bash tests/cache.sh <carpeta>      # las vistas previas se reutilizan
bash tests/frame.sh <carpeta>      # formato, velocidad, encuadre, fotos y archivos movidos
bash tests/text.sh <carpeta>       # títulos y subtítulos
bash tests/montage.sh <carpeta>    # marcas, ajustes, marcadores, grupos y multicámara
bash tests/sound.sh <carpeta>      # igualar, puntos de volumen, voz en off y ruido
bash tests/finish.sh <carpeta>     # color, HDR, tramo y cola
bash tests/speech.sh <carpeta>     # subtítulos automáticos (con el modelo descargado)
bash tests/more.sh <carpeta>       # tema, atajos, letras, tono, capítulos y cola guardada
bash tests/fx.sh <carpeta>         # paneles, zoom y que efectos, transiciones y texto se exporten como se ven
bash tests/perf.sh <carpeta>       # rendimiento con un video de 10 minutos
bash tests/preview.sh <carpeta>    # vista previa
bash tests/verify.sh <carpeta>     # exportar sin recodificar
bash tests/formats.sh <carpeta>    # todos los formatos
```

El producto está descrito en [PRD.md](PRD.md) y lo nuevo de cada versión en [CHANGELOG.md](CHANGELOG.md); cómo se programa cada cosa, con ejemplos, en [docs/PROGRAMAR.md](docs/PROGRAMAR.md); los resultados de las primeras fases, en [docs](docs).
