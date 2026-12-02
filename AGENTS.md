# Prime Cut Pro

Editor de video para Windows (C# WPF + WebView2, React + TypeScript, FFmpeg). Los textos de la interfaz y los comentarios van en español.

## Crear o editar videos (proyectos .primecut)

Lee `agent/skills/primecut/SKILL.md` y usa el servidor MCP `primecut` o la consola `node agent/cli.ts ayuda`. Si algo falla: `node agent/cli.ts diagnostico` y `guia --tema problemas`. No hace falta tocar el código de la aplicación para hacer un video.

**Antes de empezar un video lee `agent/skills/primecut/lecciones.md`** (`guia --tema lecciones`): prompt maestro y los errores ya cometidos (texto y persona, tipografías, motion graphics, audio, exportar, rutas, git). Las tipografías del video se replican siempre: `agent/utilidades/comparar-fuentes.py`.

## Trabajar en el código

- **Antes de tocar el código lee `agent/skills/primecut/desarrollo.md`** (reglas de quien manda, git y fusiones, pruebas, Windows, mapa del código). Es interno: no viaja con la aplicación.
- Para añadir efectos, transiciones, piezas, materiales o proyectos listos, lee `agent/skills/primecut/ampliar.md`.
- Interfaz: `ui/` (modelo puro en `ui/src/model`). Aplicación: `src/Corte.App`. Motor: `src/Corte.Engine`. Consola y MCP: `agent/`.
- Comprobar: `npm run build` y `npm test` en `ui/`; `node --test agent/agent.test.ts agent/robustez.test.ts`; `dotnet build -c Release`.
- No leas ni muestres `.env`. No empaquetes instaladores sin que te lo pidan.
