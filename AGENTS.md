# Prime Cut Pro

Editor de video para Windows (C# WPF + WebView2, React + TypeScript, FFmpeg). Los textos de la interfaz y los comentarios van en español.

## Crear o editar videos (proyectos .primecut)

Lee `agent/skills/primecut/SKILL.md` y usa el servidor MCP `primecut` o la consola `node agent/cli.ts ayuda`. Si algo falla: `node agent/cli.ts diagnostico` y `guia --tema problemas`. No hace falta tocar el código de la aplicación para hacer un video.

## Trabajar en el código

- Para añadir efectos, transiciones, piezas, materiales o proyectos listos, lee `agent/skills/primecut/ampliar.md`.
- Interfaz: `ui/` (modelo puro en `ui/src/model`). Aplicación: `src/Corte.App`. Motor: `src/Corte.Engine`. Consola y MCP: `agent/`.
- Comprobar: `npm run build` y `npm test` en `ui/`; `node --test agent/agent.test.ts agent/robustez.test.ts`; `dotnet build -c Release`.
- No leas ni muestres `.env`. No empaquetes instaladores sin que te lo pidan.
