# Prime Cut Pro

Editor de video para Windows (C# WPF + WebView2, React + TypeScript, FFmpeg). Los textos de la interfaz y los comentarios van en español.

**Si te piden ayudar a alguien a usar Prime Cut Pro** (no cambiar su código), lee primero `GUIA-PARA-IA.md`: qué camino usar —MCP, consola, la ventana abierta, el navegador, la demo o el agente de la aplicación— según lo que puedes hacer tú y lo que quiere la persona.

## Crear o editar videos (proyectos .primecut)

Lee `agent/skills/primecut/SKILL.md` y usa el servidor MCP `primecut` o la consola `node agent/cli.ts ayuda`. Si algo falla: `node agent/cli.ts diagnostico` y `guia --tema problemas`. No hace falta tocar el código de la aplicación para hacer un video.

**Antes de empezar un video lee `agent/skills/primecut/lecciones.md`** (`guia --tema lecciones`): prompt maestro y los errores ya cometidos (texto y persona, tipografías, motion graphics, audio, exportar, rutas, git). Las tipografías del video se replican siempre: `agent/utilidades/comparar-fuentes.py`.

## Trabajar en el código

- **Antes de tocar el código lee `agent/skills/primecut/desarrollo.md`** (reglas de quien manda, git y fusiones, pruebas, Windows, mapa del código). Es interno: no viaja con la aplicación.
- Para añadir efectos, transiciones, piezas, materiales o proyectos listos, lee `agent/skills/primecut/ampliar.md`.
- Interfaz: `ui/` (modelo puro en `ui/src/model`). Aplicación: `src/PrimeCut.App`. Motor: `src/PrimeCut.Engine`. Consola y MCP: `agent/`.
- Comprobar: `npm run check` en la raíz (tipos de `ui/` y de `agent/`, linter y todas las pruebas); `npm run build` en `ui/`; `dotnet build -c Release`.
- **Nada de `any`** (lo prohíbe el linter): lo que llega de fuera (JSON, MCP, ffprobe) es `unknown` y se estrecha con un lector o una interfaz explícita. Un `catch` nunca va vacío: hace algo o dice en un comentario por qué se ignora. Un archivo que pasa de unas 800 líneas se parte por temas.
- **Con cada cambio**, apúntalo en `web/lib/novedades.ts` (versión sin fecha = en preparación) (y en inglés en `web/lib/en/novedades.ts`) y ejecuta `npm run cambios`: así sale `CHANGELOG.md`; la documentación de la web se genera sola al construirla. Actualiza también la ayuda, el `README.md` y, si cambia el alcance o lo pendiente, el `PRD.md`. Cómo se programa cada cosa: `docs/PROGRAMAR.md`. El repositorio va en español e inglés: si cambias un documento que tiene `.en.md` al lado (README, guías, PRD, docs…), cambia también esa traducción y ejecuta `node scripts/documentacion.mjs --sellar-md` en `web/`.
- No leas ni muestres `.env`. No empaquetes instaladores sin que te lo pidan.
