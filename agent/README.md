# Prime Cut Pro para agentes: skill, MCP y consola

Pide un video a tu agente («haz un reel de 15 s con mi logo y tres notificaciones») y deja el proyecto listo para verlo y exportarlo en Prime Cut Pro.

## Necesitas

- [Node.js 24](https://nodejs.org) o posterior. No hay que instalar paquetes.
- Este repositorio clonado.
- Para abrir y exportar: Prime Cut Pro compilado (`run.cmd`). La versión instalada 1.0.0 todavía no abre proyectos desde la consola: ábrelos con «Abrir proyecto».
- Opcional: FFmpeg, para saber cuánto duran tus videos y sonidos.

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

**ChatGPT en la web o en la aplicación de escritorio:** solo se conecta a servidores publicados en internet, no a este, que vive en tu equipo. Con modelos de OpenAI usa Codex.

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
| `FFPROBE` | Ruta de `ffprobe.exe` |

## Sonido de las plantillas

Se busca primero en tu biblioteca (`Documentos\Prime Cut Pro\Sonidos`) y, para el audio original, en `audios-plantillas` del repositorio.

## Cómo está hecho

`core.ts` usa el mismo modelo que la aplicación (`ui/src/model`), así que escribe proyectos normales. `tools.ts` define cada orden una vez; `mcp.ts` las ofrece por MCP (stdio) y `cli.ts` como comandos. Las pruebas:

```powershell
node --test agent/agent.test.ts
```

La skill se edita en `agent/skills/primecut/SKILL.md`; sus copias en `.claude/skills` y `.agents/skills` tienen que ser iguales (lo comprueba la prueba).
