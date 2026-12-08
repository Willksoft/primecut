# Contribuir a Prime Cut Pro

*Español · [English](CONTRIBUTING.en.md)*

Gracias por querer ayudar. Prime Cut Pro es código abierto con [licencia MIT](LICENSE): lo que aportes se publica con
esa misma licencia. Los textos de la interfaz, la documentación y los comentarios del código van en español.

## Crear elementos sin tocar el código

- **Plugins** (`.pcp`): herramientas con sus ajustes y una vista previa que combinan animaciones, piezas y
  transiciones de un golpe, como los paneles de los paquetes de After Effects. Se crean en el módulo «Plugins» →
  «Crear» (sin código), se instalan con doble clic en el `.pcp` y no ejecutan código. Cómo se hacen:
  [`agent/skills/primecut/plugins.md`](agent/skills/primecut/plugins.md). Una IA también los crea:
  `node agent/cli.ts plugins` (o `primecut_plugins` por MCP).
- **Tu biblioteca**: elementos, plantillas, estilos y efectos que guardas desde el editor («Guardar como elemento»…)
  se exportan juntos en Configuración → Mi biblioteca y otra persona los importa.

Lo que hagas así es tuyo: lo puedes repartir con la licencia que quieras. Si quieres que venga de serie con la
aplicación, abre un *pull request* (abajo) o un *issue* con el archivo.

## Cambiar la aplicación

1. **Prepara el equipo:** Windows 10/11, [.NET 10 SDK](https://dotnet.microsoft.com), [Node.js 24](https://nodejs.org)
   y FFmpeg en el `PATH`. `run.cmd` compila la interfaz y la aplicación y la abre.
2. **Lee antes:** [`AGENTS.md`](AGENTS.md) (estructura y reglas) y
   [`agent/skills/primecut/desarrollo.md`](agent/skills/primecut/desarrollo.md) (quién manda en cada cosa, pruebas,
   Windows). Para piezas, efectos, transiciones, materiales o proyectos listos dentro del código:
   [`agent/skills/primecut/ampliar.md`](agent/skills/primecut/ampliar.md), y con ejemplos de código para cada cosa,
   [`docs/PROGRAMAR.md`](docs/PROGRAMAR.md).
3. **Dónde está cada cosa:** la interfaz en `ui/` (el modelo, puro y con pruebas, en `ui/src/model`), la aplicación en
   `src/PrimeCut.App`, el motor de exportación en `src/PrimeCut.Engine`, la consola y el servidor MCP en `agent/`, y la
   web en `web/`.
4. **Comprueba antes de mandar nada:**
   ```
   npm run check                 # tipos, linter y todas las pruebas
   npm --prefix ui run build
   dotnet build -c Release
   ```
5. **Apunta el cambio** en `web/lib/novedades.ts` (y en inglés en `web/lib/en/novedades.ts`) y ejecuta `npm run cambios` (genera `CHANGELOG.md`; la
   documentación de la web se genera al construirla); si cambia el alcance o lo pendiente, también en [`PRD.md`](PRD.md).
6. **Manda un pull request** a `main` de [Willksoft/primecut](https://github.com/Willksoft/primecut) con qué cambia, por
   qué y cómo lo probaste (capturas si se ve).

## Reglas del código

- Nada de `any`: lo que llega de fuera (JSON, MCP, ffprobe) es `unknown` y se estrecha con un lector o una interfaz.
- Un `catch` nunca va vacío: hace algo o dice en un comentario por qué se ignora.
- Un archivo que pasa de unas 800 líneas se parte por temas.
- Lo nuevo de la aplicación también tiene que llegar a las IA: `agent/` y la skill (`agent/skills/primecut`, con sus
  copias idénticas en `.claude/skills` y `.agents/skills`).
- Botones con textos cortos, en una línea; iconos propios de `ui/src/icons.tsx`.

## Material de otros

No subas sonidos, músicas, fotos, videos, letras ni iconos que no sean tuyos o que no tengan una licencia que permita
repartirlos (CC0, CC BY, OFL, MIT, Apache…). Si añades algo con licencia libre, anótalo en
[`AVISOS-DE-TERCEROS.md`](AVISOS-DE-TERCEROS.md) con su origen y su licencia. Lo que ya está marcado allí como «sin
derechos para repartirlo» se irá sustituyendo: aportar recambios propios o libres es muy buena ayuda.

## Marca

«Prime Cut Pro», su logo y su isotipo no están bajo la licencia MIT. Si publicas una versión modificada, ponle otro
nombre y otro logo.

## Fallos e ideas

Abre un *issue* en GitHub con lo que pasó, lo que esperabas y los pasos para repetirlo (versión de la aplicación,
Windows y, si puedes, el proyecto). Configuración → Ayuda y <https://primecutpro.vercel.app/soporte> explican cómo
sacar esos datos.
