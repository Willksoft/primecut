# Cómo usar Prime Cut Pro con una IA

*Español · [English](GUIA-PARA-IA.en.md)*

> **English summary for AI assistants:** Prime Cut Pro is a free, open-source (MIT) Windows video editor (C# + WebView2, React UI,
> FFmpeg). There are six ways for an AI to use it; pick by what *you* can do: **MCP server** `primecut` (best: you run
> commands and support MCP), **CLI** `node agent/cli.ts` (you run commands, no MCP), **live window** `primecut_en_vivo`
> (drive the app the person has open), **browser** `node agent/cli.ts servidor` + `window.primecut` (you drive a
> browser), **web demo** (no install, limited), or the app's **built-in agent** (the person has no AI tool, only an API
> key). If you can only chat, explain the steps to the person. Everything below is in Spanish; answer in the person's
> language.

Esta es la guía para una IA que recibe este repositorio (o la web primecutpro.app) y tiene que ayudar a una
persona a usar Prime Cut Pro. Léela entera antes de recomendar nada: lo primero es **saber qué puedes hacer tú** y
**qué quiere hacer la persona**.

## 1. Elige el camino según lo que puedes hacer tú

| Si tú… | Usa | Para empezar | Lo que consigues |
|---|---|---|---|
| Ejecutas órdenes **y** usas servidores MCP (Claude Code, Codex, Gemini CLI, Cursor, VS Code, OpenCode, Antigravity, Windsurf, Claude de escritorio con MCP) | **Servidor MCP `primecut`** · recomendado | `node agent/cli.ts config <tu-programa> --escribir`, o la persona pulsa «Conectar» en la app: Configuración → Agentes | Todas las herramientas: crear y editar proyectos en capas, catálogo de piezas, ver cuadros pintados por la app, recrear videos de referencia, revisar y exportar |
| Ejecutas órdenes pero **sin MCP** | **Consola** | `node agent/cli.ts ayuda` | Lo mismo que el MCP, por comandos |
| Quieres trabajar **en la ventana que la persona tiene abierta**, a la vista | **En vivo** (`primecut_en_vivo`, dentro del MCP; en consola `vivo`) | Con la app abierta y el control por IA encendido (Configuración → Agentes; viene encendido) | Lo mismo que sus botones: abrir, crear, importar, cortar, subtítulos, voz, exportar… y capturas y clics en la ventana |
| **Manejas un navegador** (Claude en Chrome, el navegador de un agente, Playwright) | **La app servida al navegador** | `node agent/cli.ts servidor` (o la persona: Configuración → Agentes → «Servir» → «Copiar»; o MCP `primecut_servidor`) → abre la dirección (lleva una clave) y usa `await window.primecut.orden({ orden: 'estado' })` | La aplicación entera en una pestaña: proyectos, FFmpeg, exportar. Guía: `<dirección>/agentes.md` ([`ui/public/agentes.md`](ui/public/agentes.md)) |
| Manejas un navegador pero la persona **no tiene la app instalada** | **Demo web** | <https://primecutpro.app/demo> y `window.primecut` | El editor para probar: no guarda, sin FFmpeg ni subtítulos automáticos; exporta grabando el visor |
| **Solo puedes chatear** (sin órdenes ni navegador) | **Explícaselo a la persona** | La ayuda de la app (Configuración → Ayuda) y esta guía | Pasos para que lo haga ella; o que use el agente de la app (siguiente fila) |
| La persona **no tiene ningún programa de IA**, solo la clave de un proveedor | **El agente de la aplicación** (pestaña «Agentes», el *harness*) | En la app: «Agentes» → elegir proveedor y modelo, pegar la clave, escribir el encargo. Por consola: `node agent/harness/cli.ts "encargo" --proveedor deepseek --modelo … --clave-env VARIABLE` | Un agente que trabaja solo con las mismas herramientas (Anthropic, OpenAI, DeepSeek, OpenRouter, Google, Groq, OpenCode, Ollama o cualquier servidor compatible) |

Si puedes varios, el orden es: **MCP → consola → en vivo → navegador**. El MCP y la consola trabajan sobre archivos
`.primecut` sin abrir ninguna ventana y son lo más rápido; en vivo y el navegador sirven para usar las funciones de la
aplicación sobre lo que la persona está viendo.

## 2. Elige según lo que quiere la persona

| Quiere… | Mejor camino |
|---|---|
| Un anuncio, promo, intro de logo o reel nuevo | MCP o consola (skill [`primecut`](agent/skills/primecut/SKILL.md)); al terminar, `abrir` lo enseña en la app |
| Recrear un video que ha visto (en capas editables) | MCP: lee primero `primecut_guia` con `tema: "recrear"` y [lecciones](agent/skills/primecut/lecciones.md) |
| Editar su propio video: cortar, quitar silencios, subtítulos, narrar, estabilizar, tapar caras, pegar una imagen a una pantalla que se mueve, limpiar el ruido, varias líneas de tiempo, exportar | En vivo o la app servida al navegador (`acciones`); sin ventana, `primecut_acciones` sobre el archivo |
| Probar el editor sin instalar nada | Demo web |
| Que la IA lo haga sola sin tener un programa de IA | Pestaña «Agentes» de la app, con su clave |
| Cambiar o ampliar la aplicación (código) | [`AGENTS.md`](AGENTS.md) y `agent/skills/primecut/desarrollo.md`; para piezas, efectos o plantillas nuevas, [`ampliar.md`](agent/skills/primecut/ampliar.md) |

## 3. Lo que hace falta

| Camino | Necesita |
|---|---|
| Todos menos la demo | Windows 10/11 de 64 bits con la app instalada (<https://primecutpro.app/descargar>) o este repositorio compilado (`run.cmd`) |
| MCP, consola, servidor, harness | Node.js 24 o posterior (la app instalada lo prepara en Configuración → Agentes; su consola es `primecut.mjs`, en la carpeta `agent`, en lugar de `agent/cli.ts`) |
| Exportar | FFmpeg: el instalador lo trae; si compilas desde el código hay que instalarlo |
| Subtítulos automáticos | El modelo de voz: lo descarga la persona en Texto → Subtítulos |
| Ver lo que haces | Un modelo que vea imágenes (los cuadros que pinta la app); sin imágenes se trabaja a ciegas |
| La demo | Solo un navegador moderno (Chrome o Edge para exportar en MP4) |

**Lo más rápido para la persona:** <https://primecutpro.app/conectar>. Elige su programa, copia un texto y te lo pega; la
orden que lleva instala la app si falta, te conecta por MCP y copia las skills. Si la ejecutas tú, pide permiso antes:

```
& ([scriptblock]::Create((irm https://primecutpro.app/conectar.ps1))) codex
```

Vale con `claude`, `codex`, `opencode`, `cursor`, `vscode`, `gemini`, `antigravity` y `windsurf`; sin nombre
(`irm https://primecutpro.app/conectar.ps1 | iex`), conecta los que encuentre. Después hay que reiniciar el programa.

Con la app instalada no hace falta este repositorio: Configuración → Agentes conecta los programas de IA que encuentra
en el equipo y enseña la configuración MCP para pegarla a mano.

## 4. Primeros pasos de cada camino

**MCP** (cualquier programa con MCP; la configuración que escribe `config` es esta):

```json
{ "mcpServers": { "primecut": { "command": "node", "args": ["C:/ruta/al/repositorio/agent/cli.ts", "mcp"] } } }
```

Después: `primecut_diagnostico` (comprueba Node, FFmpeg y la app), `primecut_guia` y `primecut_catalogo`.

**Consola:**

```
node agent/cli.ts diagnostico
node agent/cli.ts nuevo mi-video.primecut --formato 9:16
node agent/cli.ts abrir mi-video.primecut
```

**Navegador:**

```
node agent/cli.ts servidor            # {"direccion": "http://127.0.0.1:PUERTO/?clave=…", …}
node agent/cli.ts servidor --parar
```

Si la persona no usa consola: en la app, **Configuración → Agentes → «Servir»**, y «Copiar» le da la dirección para
pegártela. Con MCP: `primecut_servidor` con `accion` `arrancar`, `estado` o `parar`.

## 5. Lo que ninguna IA puede hacer aquí

Oír el audio (sí leer lo que se dice con `transcribir`), usar las ventanas de Windows de elegir o guardar archivos
(se usan `importar` y `exportar` con carpeta), grabar con el micrófono, descargar el modelo de voz, cambiar las
preferencias de la persona ni encender su propio control. El detalle está en
[`limites.md`](agent/skills/primecut/limites.md). Si algo falla: `primecut_diagnostico` y
[`problemas.md`](agent/skills/primecut/problemas.md).

## 6. Dónde está todo

| Qué | Dónde |
|---|---|
| Skill (cómo crear, recrear y revisar videos) | [`agent/skills/primecut/SKILL.md`](agent/skills/primecut/SKILL.md), copias idénticas en `.claude/skills` y `.agents/skills` |
| Consola, MCP y harness | [`agent/README.md`](agent/README.md), [`agent/harness/README.md`](agent/harness/README.md) |
| Órdenes para navegador | [`ui/public/agentes.md`](ui/public/agentes.md) (servida en `/agentes.md` y en `/demo/agentes.md`) |
| Instrucciones para trabajar en el código | [`AGENTS.md`](AGENTS.md) (Codex, Cursor, OpenCode…), [`GEMINI.md`](GEMINI.md) |
| Descarga, requisitos y novedades | [`README.md`](README.md) y <https://primecutpro.app> |
