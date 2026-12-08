<!-- fuente: CONTRIBUTING.md 4143dda17434 -->
# Contributing to Prime Cut Pro

*[Español](CONTRIBUTING.md) · English*

Thank you for wanting to help. Prime Cut Pro is open source under the [MIT license](LICENSE): what you contribute is
published under that same license. The interface text, the documentation and the code comments are written in Spanish.

## Create items without touching the code

- **Plugins** (`.pcp`): tools with their settings and a preview that combine animations, parts and transitions in one
  go, like the panels in After Effects packages. They are created in the Plugins module («Plugins») → Create
  («Crear») (no code), installed by double-clicking the `.pcp`, and they don't run code. How they are made:
  [`agent/skills/primecut/plugins.md`](agent/skills/primecut/plugins.md). An AI can also create them:
  `node agent/cli.ts plugins` (or `primecut_plugins` through MCP).
- **Your library**: items, templates, styles and effects that you save from the editor (Save as item («Guardar como
  elemento»)…) are exported together in Settings → My library («Configuración → Mi biblioteca») and another person
  imports them.

What you make this way is yours: you can distribute it under whatever license you want. If you want it to ship with the
application, open a *pull request* (below) or an *issue* with the file.

## Change the application

1. **Set up your machine:** Windows 10/11, [.NET 10 SDK](https://dotnet.microsoft.com), [Node.js 24](https://nodejs.org)
   and FFmpeg in the `PATH`. `run.cmd` builds the interface and the application and opens it.
2. **Read first:** [`AGENTS.md`](AGENTS.md) (structure and rules) and
   [`agent/skills/primecut/desarrollo.md`](agent/skills/primecut/desarrollo.md) (what is in charge of what, tests,
   Windows). For parts, effects, transitions, materials or ready-made projects inside the code:
   [`agent/skills/primecut/ampliar.md`](agent/skills/primecut/ampliar.md), and with code examples for each thing,
   [`docs/PROGRAMAR.en.md`](docs/PROGRAMAR.en.md).
3. **Where everything is:** the interface in `ui/` (the model, pure and tested, in `ui/src/model`), the application in
   `src/PrimeCut.App`, the export engine in `src/PrimeCut.Engine`, the console and the MCP server in `agent/`, and the
   website in `web/`.
4. **Check before sending anything:**
   ```
   npm run check                 # tipos, linter y todas las pruebas
   npm --prefix ui run build
   dotnet build -c Release
   ```
5. **Write down the change** in `web/lib/novedades.ts` (and in English in `web/lib/en/novedades.ts`) and run
   `npm run cambios` (it generates `CHANGELOG.md` and `CHANGELOG.en.md`; the website documentation is generated when it
   is built); if the scope or what is pending changes, also in [`PRD.md`](PRD.en.md).
6. **Send a pull request** to `main` of [Willksoft/primecut](https://github.com/Willksoft/primecut) with what changes,
   why, and how you tested it (screenshots if it is visible).

## Code rules

- No `any`: what comes from outside (JSON, MCP, ffprobe) is `unknown` and is narrowed with a reader or an interface.
- A `catch` is never empty: it does something or says in a comment why it is ignored.
- A file that goes past about 800 lines is split by topic.
- What is new in the application also has to reach the AIs: `agent/` and the skill (`agent/skills/primecut`, with its
  identical copies in `.claude/skills` and `.agents/skills`).
- Buttons with short, one-line text; icons from `ui/src/icons.tsx`.

## Other people's material

Do not upload sounds, music, photos, videos, fonts or icons that are not yours or that don't have a license allowing
them to be distributed (CC0, CC BY, OFL, MIT, Apache…). If you add something with a free license, note it in
[`AVISOS-DE-TERCEROS.md`](AVISOS-DE-TERCEROS.en.md) with its origin and its license. What is already marked there as "no
rights to distribute" will be replaced over time: contributing your own or free replacements is a great help.

## Brand

"Prime Cut Pro", its logo and its isotype are not under the MIT license. If you publish a modified version, give it
another name and another logo.

## Bugs and ideas

Open an *issue* on GitHub with what happened, what you expected and the steps to reproduce it (app version, Windows
and, if you can, the project). Settings → Help («Configuración → Ayuda») and <https://primecutpro.vercel.app/soporte>
explain how to get that information.
