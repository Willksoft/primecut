# Prime Cut Pro para agentes: skill, MCP y consola

Pide un video a tu agente («haz un reel de 15 s con mi logo y tres notificaciones»), o pásale un video de referencia («recrea C:\Videos\anuncio.mp4 con mi marca»), y deja el proyecto listo para retocarlo y exportarlo en Prime Cut Pro.

## Recrear un video de referencia

El agente hace el mismo recorrido que haría una persona:

| Paso | Herramienta |
|---|---|
| Mirar el original: medidas, cortes, golpes de sonido y hojas de cuadros | `primecut_analizar_video`, `primecut_cuadros_video`, `primecut_color` |
| Sacar su audio | `primecut_audio_del_video` |
| Montarlo en capas: formas, textos, fotos, piezas, claves, propiedades y ajustes | `primecut_nuevo`, `primecut_capas` |
| Ver cómo queda y compararlo con el original | `primecut_ver_cuadros`, `primecut_comparar` |
| Corregir y entregar | `primecut_capas` (`editar`), `primecut_abrir` |
| Subtítulos, voz, silencios, estabilizar, invertir, seguir objetos, vertical… | `primecut_acciones` |
| Sacar el video (cuando lo pidas) | `primecut_exportar` |
| Seguir con un proyecto tuyo | `primecut_proyectos` |

El método completo y el formato de las capas están en `primecut_guia` (la skill). Para que salga bien:

- **El modelo tiene que ver imágenes.** Sin eso puede montar videos, pero no recrearlos.
- **No oye:** el sonido a tiempo lo compruebas tú.
- Lo que la aplicación no sabe hacer (recortar personas, 3D, efectos que no tiene) tampoco lo hará. Un agente con acceso al código puede añadirlo.

## Necesitas

- [Node.js 24](https://nodejs.org) o posterior. No hay que instalar paquetes.
- Este repositorio clonado.
- Para ver cuadros, comparar, abrir, las acciones de la aplicación y exportar: Prime Cut Pro compilado de este código (`run.cmd`). Las versiones instaladas no traen las acciones.
- FFmpeg, para analizar videos de referencia y saber cuánto duran tus videos y sonidos.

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

## Usarlo desde cualquier carpeta

Muestra lo que hay que añadir a la configuración general de un editor:

```powershell
node agent/cli.ts config gemini
```

Con `--escribir` lo añade por ti y deja una copia del archivo anterior. Editores: `claude-code`, `claude-desktop`, `gemini`, `codex`, `opencode`, `cursor`, `vscode`, `windsurf`, `antigravity`.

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
| `PRIMECUT_APP` | Ruta de la aplicación si no está compilada aquí ni instalada |
| `PRIMECUT_SOUNDS` | Otra carpeta de sonidos |
| `FFMPEG`, `FFPROBE` | Rutas de `ffmpeg.exe` y `ffprobe.exe` |

## Sonido de las plantillas

Se busca primero en tu biblioteca (`Documentos\Prime Cut Pro\Sonidos`) y, para el audio original, en `audios-plantillas` del repositorio.

## Cómo está hecho

`core.ts` usa el mismo modelo que la aplicación (`ui/src/model`), así que escribe proyectos normales. `layers.ts` traduce la descripción de las capas, `video.ts` analiza referencias con FFmpeg y `render.ts` pide a la aplicación los cuadros (modo `--cuadros`: abre el proyecto fuera de la pantalla, guarda imágenes y se cierra, sin exportar). `tools.ts` define cada orden una vez; `mcp.ts` las ofrece por MCP (stdio) y `cli.ts` como comandos. Las pruebas:

```powershell
node --test agent/agent.test.ts
```

Hay además una skill para **hacer promos** al estilo de la de Prime Cut: `agent/skills/promo-primecut`.

La skill se edita en `agent/skills/primecut/SKILL.md`; sus copias en `.claude/skills` y `.agents/skills` tienen que ser iguales (lo comprueba la prueba).
