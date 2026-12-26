# Prime Cut Pro para agentes: skill, MCP y consola

*Español · [English](README.en.md)*

Pide un video a tu agente («haz un reel de 15 s con mi logo y tres notificaciones»), o pásale un video de referencia («recrea C:\Videos\anuncio.mp4 con mi marca»), y deja el proyecto listo para retocarlo y exportarlo en Prime Cut Pro.

**Conectarla sin saber de consolas:** [primecutpro.app/conectar](https://primecutpro.app/conectar) (el guion es
[`web/public/conectar.ps1`](../web/public/conectar.ps1); la extensión para el chat de Claude, [`extension-claude/`](extension-claude)).

## Recrear un video de referencia

El agente hace el mismo recorrido que haría una persona:

| Paso | Herramienta |
|---|---|
| Mirar el original: medidas, cortes, golpes de sonido y hojas de cuadros (con el número exacto de cada cuadro) | `primecut_analizar_video`, `primecut_cuadros_video`, `primecut_color` |
| Su ritmo: qué cuadros traen imagen nueva (muchos videos de 60 cuadros van animados a 12, 16 o 24) | `primecut_cadencia` |
| Medir con números lo que a ojo sale aproximado: degradados (y cómo se mueven), círculos y esferas, líneas de una retícula, bordes con su desenfoque | `primecut_ajustar` |
| Sacar su audio | `primecut_audio_del_video` |
| Montarlo en capas: formas, textos, fotos, piezas, claves, propiedades y ajustes | `primecut_nuevo`, `primecut_capas` |
| Ver cómo queda y compararlo con el original, cuadro a cuadro: original, tuyo y la diferencia | `primecut_ver_cuadros`, `primecut_comparar`, `primecut_fidelidad` |
| Corregir y entregar | `primecut_capas` (`editar`), `primecut_abrir` |
| Subtítulos, voz, silencios, estabilizar, invertir, seguir objetos, vertical… | `primecut_acciones` |
| Sacar el video (cuando lo pidas) | `primecut_exportar` |
| Seguir con un proyecto tuyo | `primecut_proyectos` |
| Ordenar los videos por cliente, con carpetas, estado, fecha y comentarios | `primecut_espacios` |
| Repetir los mismos cambios en varios clips | `primecut_acciones` (`macros`, `macro`, `grabarMacro`, `terminarMacro`) |
| Escribir el video en código, o uno por fila de una tabla | `primecut_codigo`, `primecut_variantes` |
| Llevarlo a otro equipo o a otro editor | `primecut_paquete`, `primecut_intercambio` |
| Todas las órdenes, con sus datos | `primecut_guia` con `tema: "herramientas"` |
| Cámaras para capas en 3D: tipo, lente, movimientos, profundidad de campo, encender y apagar | `primecut_catalogo` con `que: "camaras"`, luego `primecut_capas` (capa `ajuste` con `camara`, `lente`, `movimiento`, `campo`, `activa`) |

El método completo y el formato de las capas están en `primecut_guia` (la skill). Los números de calidad (tiempos, entradas, composición, revisión) están en `agent/skills/primecut/estandares.md` (`primecut_guia` con `tema: "estandares"`), y lo mejor para igualar nuestras plantillas es abrir una con `primecut_desde_plantilla` y leer sus capas con `primecut_ver`. **Antes de empezar un video lee `primecut_guia` con `tema: "lecciones"`** (y `piezas`, `formato`, `problemas` según el caso; viajan con la aplicación instalada. Quien tiene el código, además `desarrollo` y `ampliar`) (`primecut_guia` con `tema: "lecciones"`): un prompt maestro y los errores que ya se cometieron (dónde va el texto respecto a la persona, medir colores y tipografías, exportar sin quedarse sin disco, fusiones de git…). Para crear efectos, piezas o materiales que no existen (con acceso al código): `agent/skills/primecut/ampliar.md`. Para que salga bien:

- **El modelo tiene que ver imágenes.** Sin eso puede montar videos, pero no recrearlos.
- **No oye:** el sonido a tiempo lo compruebas tú.
- **Textos animados como en After Effects:** `entrada`, `salida` y `bucle` valen en textos, formas y piezas, y `animadores` reparte cualquier cambio (mover, girar, estirar, espaciar, teñir relleno y contorno…) por letras, palabras, líneas o el bloque entero, con selector, atado a la entrada o la salida, o sin parar, y cada número con fotogramas clave. Para cambiar número a número lo que la capa ya tiene puesto: `"animadores":[{"deEntrada":true}]`. Ver `primecut_catalogo` con `que: "animadores"`.
- **Personas sin pantalla verde:** `primecut_quitar_fondo` (consola: `fondo`) analiza un video o una foto una vez y deja a la persona recortada con transparencia suave; con `"detras": true` en `primecut_capas`, un texto, forma o pieza pasa por detrás de ella. Sin internet ni GPU; un video de 40 s tarda minutos. Está explicado en `primecut_guia` («Personas: quitar el fondo»); `primecut_diagnostico` dice si el modelo está y `primecut_revisar` avisa de lo que falta analizar.
- **Logos con fondo:** `primecut_logo_sin_fondo` (consola: `logo-sin-fondo <archivo>`) deja un logo en JPG o sobre fondo liso en PNG transparente y recortado: quita el fondo desde los bordes (letras blancas dentro de una forma se quedan; `huecos: true` quita también el hueco de una «O»), suaviza la orilla sin halo y dice sus colores y sobre qué fondo se lee. Una foto de fondo no la toca y lo dice. El harness la ofrece sola cuando la persona da imágenes.
- **Intros de logo:** `primecut_intro_logo` (consola: `intro-logo <proyecto> --estilo confeti`) monta una intro entera con una de las 14 piezas del grupo «Intros de logo» (`li-…`, en 2D moderno de colores planos como las «intro logo 2d» de Envato, hechas aquí sin copiar plantillas): tu logo al lado del nombre, el lema, el acabado (colores del logo, blanco o del acento), los colores y su sonido. Sin `estilo` elige uno que no esté entre los últimos usados (se recuerdan en `.intros-de-logo.json` de la carpeta de proyectos). Lo que falta para estar al nivel de After Effects está en `docs/ESTUDIO-MOTION.md`.
- Lo que la aplicación no sabe hacer (recortar objetos que no son personas, objetos 3D con volumen, efectos que no tiene) tampoco lo hará. Las capas en 3D y las cámaras (como en After Effects) sí están: `primecut_catalogo` con `que: "camaras"`. Un agente con acceso al código puede añadirlo.
- **Todo proyecto trae su fondo negro por defecto** (`primecut_nuevo` ya no escribe ningún `Base 16x9.png`): es un hueco de la pista principal con `canvas` (`"media": -1` en el archivo), sale como `"fondo": true` en la lista `principal` de `primecut_ver`, crece con las capas y con `primecut_duracion`, y el primer video de la principal lo sustituye. Los proyectos antiguos con `Base …png` se abren igual y se guardan sin ese archivo.

## Necesitas

- [Node.js 24](https://nodejs.org) o posterior. No hay que instalar paquetes.
- Este repositorio clonado, o la aplicación instalada (ver «Con la aplicación instalada»).
- Para ver cuadros, comparar, abrir, las acciones de la aplicación y exportar: Prime Cut Pro compilado de este código (`run.cmd`) o instalado desde un instalador generado a partir de ahora.
- FFmpeg, para analizar videos de referencia y saber cuánto duran tus videos y sonidos.

## La aplicación abierta

Con **Configuración → Agentes → «Permitir que una IA use esta aplicación»** encendido (viene encendido de fábrica), el agente trabaja sobre lo que tienes en pantalla. El botón **«Agentes»** de arriba abre la misma conexión en una ventana: el permiso, Node y los programas, la configuración MCP para copiar y pegar, y las guías y skills para pegarle al agente. Su punto es verde con el permiso encendido y gris con él apagado:

- `"proyecto": "abierto"` en cualquier herramienta: los cambios se ven al momento y se deshacen.
- `primecut_en_vivo` (consola: `vivo`): ver la ventana, botones, clic, arrastrar, rueda, teclado, reproducir, proyectos. `estado` dice la `vistaCamara` (cámara activa, frontal, izquierda…) y el `fondoVisor` («negro» o «cuadricula»); se cambia con `pulsar` {nombre: «Fondo negro»} o {nombre: «Transparencia (cuadrícula)»} (solo es de la vista: no cambia el proyecto ni la exportación).

Va por una tubería con nombre que solo abre tu usuario de Windows; no hay puertos de red. No puede tocar ese permiso ni las ventanas de Windows para elegir archivos. Se prueba de punta a punta con `node agent/live.e2e.ts`.

## Con la aplicación instalada

`publicar.cmd` deja en `app\agent` la consola y el servidor en un solo archivo (`primecut.mjs`) con las guías, sin el código. Node **no va en el instalador**: el programa abre y edita sin él. La primera vez que hace falta (el agente, conectar un programa de IA o un video con código) se baja solo el oficial (92 MB) y se comprueba con la huella SHA-256 publicada por nodejs.org. Si el equipo ya tiene Node 24 o posterior, usa ese; uno más antiguo se queda como está. El editor de IA lo arranca en segundo plano, sin ventana, cuando lo necesita.

En **Configuración → Agentes**, al encender el permiso la aplicación ofrece conectar de una vez los programas que ve en el equipo (Claude Code, Codex, Gemini, Cursor, VS Code, OpenCode, Windsurf, Antigravity, Claude de escritorio), y «Conectar» lo hace uno a uno; deja una copia del archivo anterior. También se puede preparar Node antes, con el botón «Descargar». FFmpeg solo hace falta para analizar videos de ejemplo. Los botones los pulsa la persona: la IA no puede.

## Usarlo dentro de este repositorio

Abre la carpeta del repositorio con tu editor. La configuración ya viene puesta:

| Editor o agente | Archivo que lee | Instrucciones |
|---|---|---|
| Claude Code | `.mcp.json` | `.claude/skills/primecut` |
| Gemini CLI | `.gemini/settings.json` | `GEMINI.md` |
| Codex (CLI e IDE) | `.codex/config.toml` (el proyecto tiene que ser de confianza) | `AGENTS.md`, `.agents/skills/primecut` |
| OpenCode | `opencode.json` | `AGENTS.md`, `.agents/skills/primecut` |
| Cursor | `.cursor/mcp.json` | `AGENTS.md` |
| VS Code (Copilot) | `.vscode/mcp.json` | `AGENTS.md` |
| Cualquier otro | — | `AGENTS.md` y la consola |

La primera vez, el editor suele preguntar si permites el servidor `primecut`.

**GLM (ChatGLM) y otros modelos:** son modelos, no editores. Úsalos dentro de Claude Code, OpenCode o Cline y vale la misma configuración.

**ChatGPT en la web o en la aplicación de escritorio:** no hemos confirmado que deje añadir un servidor local como este; lo documentado es para servidores publicados en internet y plugins de socios. Con modelos de OpenAI usa Codex.

## Con cualquier otra IA

Una IA puede usar Prime Cut Pro de tres maneras, de más a menos cómoda:

1. **Servidor MCP** (la mayoría de editores y agentes): el comando es `node agent/cli.ts mcp` (con la aplicación instalada, `node "%LOCALAPPDATA%\Programs\Prime Cut Pro\agent\primecut.mjs" mcp`). En JSON es `{"mcpServers": {"primecut": {"command": "node", "args": ["ruta/a/agent/mcp.ts"]}}}`; `config <editor>` lo escribe por ti.
2. **Consola:** cualquier agente que ejecute comandos puede usar `node agent/cli.ts <orden>`; `ayuda` las lista y cada una devuelve JSON.
3. **Solo archivos:** un agente que solo lee y escribe archivos puede crear un `.primecut` (JSON) siguiendo `primecut_guia`, pero sin ver cuadros ni exportar.

**En inglés** (English): con la variable `PRIMECUT_IDIOMA=en` o el argumento `--idioma=en`, el servidor MCP da sus instrucciones y la descripción de las órdenes de `tools/list` y de cada dato en inglés, y `primecut_guia` devuelve las guías traducidas que hay (`guia`, `recrear` y `acciones`, en `agent/skills/primecut-en`); las demás salen en español. Los nombres de las órdenes y de sus datos no cambian: son la API. La skill inglesa es `primecut-en`. La consola sigue en español.

Lo primero que debe hacer es `diagnostico` (qué funciona y qué falta), luego `guia` (el método) y, si algo falla, `guia --tema problemas`. La referencia de todas las órdenes sale de `guia --tema herramientas` y no puede quedarse atrás: se escribe a partir de las propias órdenes.

Para que un modelo se equivoque lo menos posible, las órdenes aceptan lo que se puede entender sin duda (mayúsculas, acentos, números como texto, un valor donde va una lista) y rechazan el resto con un mensaje que dice qué esperaba y qué hacer. Una prueba (`agent/robustez.test.ts`) manda datos basura a cada orden y falla si alguna se rompe por dentro.

## Usarlo desde cualquier carpeta

Muestra lo que hay que añadir a la configuración general de un editor:

```powershell
node agent/cli.ts config gemini
```

Con `--escribir` lo añade por ti y deja una copia del archivo anterior. Editores: `claude-code`, `claude-desktop`, `gemini`, `codex`, `opencode`, `cursor`, `vscode`, `windsurf` y `antigravity`.

Con `--datos` lo devuelve como JSON (`{nombre, archivo, formato, bloque, orden, nota}`) sin escribir nada; es lo que usa la ventana «Agentes». Con `otro` da el bloque genérico de cualquier cliente MCP:

```powershell
node agent/cli.ts config codex --datos
node agent/cli.ts config otro --datos
```

Las guías y skills también se leen por su nombre, sin rutas libres (`instrucciones`, `primecut`, `estandares`, `lecciones`, `promo-primecut`):

```powershell
node agent/cli.ts config --guia instrucciones
```

Para que el agente tenga además las instrucciones, copia `agent/skills/primecut` a su carpeta de skills (por ejemplo `~/.claude/skills/`).

## La consola

```powershell
node agent/cli.ts ayuda
```

```powershell
node agent/cli.ts plantilla promo C:\Videos\mi-promo.primecut
```

```powershell
node agent/cli.ts logo C:\Videos\mi-promo.primecut C:\Videos\logo.svg
```

```powershell
node agent/cli.ts abrir C:\Videos\mi-promo.primecut
```

## Variables

| Variable | Para qué |
|---|---|
| `PRIMECUT_IDIOMA` | `en` para el servidor MCP en inglés |
| `PRIMECUT_APP` | Ruta de la aplicación si no está compilada aquí ni instalada |
| `PRIMECUT_SOUNDS` | Otra carpeta de sonidos |
| `PRIMECUT_REMOTE_SOUNDS` | Otra ruta para el catálogo de sonidos bajo demanda (`sonidos-remotos.json`) |
| `FFMPEG`, `FFPROBE` | Rutas de `ffmpeg.exe` y `ffprobe.exe` |
| `PRIMECUT_PROJECTS`, `PRIMECUT_BRANDS`, `PRIMECUT_RESOURCES` | Otra carpeta de proyectos, de marcas o de recursos descargados |
| `PRIMECUT_PIPE` | Otro nombre para el canal de la ventana abierta (pruebas) |

## Sonido de las plantillas

Se busca primero en tu biblioteca (`Documentos\Prime Cut Pro\Sonidos`) y, para el audio original, en `audios-plantillas` del repositorio. Con un catálogo `sonidos-remotos.json` los sonidos se ven sin tenerlos y se descargan al pedirlos (`primecut_biblioteca` con `listarSonidos` y `descargarSonidos`; la guía completa es `node agent/cli.ts guia --tema sonidos`).

## Cómo está hecho

`core.ts` usa el mismo modelo que la aplicación (`ui/src/model`), así que escribe proyectos normales. `layers.ts` traduce la descripción de las capas, `video.ts` analiza referencias con FFmpeg y `render.ts` pide a la aplicación los cuadros (modo `--cuadros`: abre el proyecto fuera de la pantalla, guarda imágenes y se cierra, sin exportar). `tools.ts` define cada orden una vez; `mcp.ts` las ofrece por MCP (stdio) y `cli.ts` como comandos. Las pruebas:

```powershell
node --test agent/agent.test.ts agent/robustez.test.ts agent/remoteSounds.test.ts
```

Hay además una skill para **hacer promos** al estilo de la de Prime Cut: `agent/skills/promo-primecut`.

La skill se edita en `agent/skills/primecut/SKILL.md`; sus copias en `.claude/skills` y `.agents/skills` tienen que ser iguales (lo comprueba la prueba).
