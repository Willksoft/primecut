# Development: working on the Prime Cut Pro code

**Internal: it does not ship with the installed app.** It is for whoever has the repository and modifies the interface, the engine, the desktop app or the agent. To make videos, the guide is `lecciones` (with the skill and the standards). To add effects, transitions, pieces or materials: `ampliar`.

## Rules from whoever runs the project

- **Do not export, package or push to GitHub unless asked.** Not exporting while resources are being added, either.
- **Remote: only `willksoft`** (public; branch `main`). `origin` is not touched. To push: `subir.cmd "mensaje"` (`tools/subir.mjs`). No third-party reference videos (`videos-instagram/`, ignored) or test exports (`RealtorVideo/exportado/`).
- **Do not read or show `.env`.** Do not package installers unless asked.
- Interface texts and comments are in **Spanish**. Every new text carries its English in `ui/src/i18n/en.json` (there is a test); in C#, `Idioma.T`.
- **Do not close the person's open app** to build: build to another folder (`dotnet build src/PrimeCut.App -c Release -o <carpeta>`) and use it with `PRIMECUT_APP`.
- **Code quality** (`npm run check` at the root: types for `ui/` and `agent/`, linter and tests; `.github/workflows/ci.yml` runs it too): no `any` (what comes from outside is `unknown` and is narrowed with a reader or an interface: see `str`/`num`/`optNum` in `agent/tools.ts` and `Probe` in `agent/video.ts`); no empty `catch` (do something or explain in a comment why it is ignored); no unused code; a file over about 800 lines is split by topic (like `ui/src/styles/` and the `MainWindow` partials). The agent is written in TypeScript that Node runs without type checking: `tsc -p agent` is what checks them.
- Interface conventions: panels and the module bar come from the layouts (`ui/src/model/layouts.ts`), not loose CSS; each category opens on “All” with a dropdown (`Dropdown.tsx`), not with cards; each design appears **once** (color, background and finish go in settings); AI control is on by default; whatever is animated carries motion blur and screen changes, a transition.
- **Everything in each ready-made project goes to the library** (elements, backgrounds, texts, materials, animations and reusable movements): each project as loose layers named “Group: part” enters on its own.
- Everything new in the app also goes to the agent (`agent/`), the help and the skill, so any AI can do the same as a person. The three copies of the skill (`agent/skills`, `.claude/skills`, `.agents/skills`) must be identical (a test requires it).
- Mac and Linux: src/PrimeCut.Mac and mac/ (mac/LEEME.md); Windows-specific code, in #if PRIMECUT_MAC or Shims/.
- Open source (MIT): only models and libraries with a permissive license (Apache-2.0, MIT, BSD), nothing GPL; origin and license in `assets/modelos/NOTICE.md`.

## Checking a change

- `npm run build` and `npm test` in `ui/` (plus `npx tsc -b`); `node --test agent/agent.test.ts agent/robustez.test.ts`; `dotnet build -c Release`.
- The real app: `"Prime Cut Pro.exe" --selftest <nombre> <informe.json> <video> <video>` with the tests in `ui/src/selftest.ts` (`home`, `edit`, `tools`, `panel`, `text`, `montage`, `perf`, …). `tests/autoprueba.ps1` launches and checks it (in CI, `home`).
- **Always compare with the previous version** (build the earlier one separately, e.g. with `git worktree add`) to know what fails **now** and what already failed.

## Git and merges (several branches at once)

- **`git checkout --theirs <archivo>` replaces the whole file**, not just the conflicting chunk: the other side's changes were lost. Resolve **chunk by chunk** (remove the side you do not want between the `<<<<<<<` / `=======` / `>>>>>>>` markers) or with a three-way merge (`git merge-file`). Then run tests.
- Two agents fixed the same thing in two ways (accepting `web:` fonts): after merging, leave **a single** validation.
- Before `git worktree remove`, remove the **links** (`rmdir` of the junction to `node_modules`): otherwise it takes the target with it.
- Do not `git add -A` on a folder that may hold gigabytes (leftovers of a cut-off export): look at what is there first. If `git add` stops halfway, delete `.git/index.lock` (check that no other `git` is running).
- Parallel agents each go on their own branch; **check** what they deliver (skill copies and absolute paths slip past them).
- A project with a cutout (`quitar fondo`) analyzed inside a working copy points to that folder: do not delete it before making the paths relative.

## App tests (`--selftest`)

- The empty timeline already brings a background clip (`-1`): use `isBase`/`isBlank`.
- `edit` needs **two different videos** (the same one twice gets merged) and 40 s of material. `tracks`, `extras`, `frame`, `montage`, `text` and `more` ask for material you do not always have: before blaming a change, run them on the previous version.
- A library card that “takes long to show up” may not have arrived (they load on scroll): look for it. What is loaded separately goes in `LoadGuard`.

## Windows and the console

- Each Bash call starts without `DOTNET_ROOT`: export it (`export DOTNET_ROOT="C:\\Program Files\\dotnet"`) in the same command that launches the app.
- `PRIMECUT_APP` points to the built `.exe` used to take frames and export; after changing the interface or the engine, rebuild **to another folder**.
- A long script pasted into a `<<'E'` got cut off halfway and collapses backslashes: save it to a file and run that.
- Python does not see Git Bash's `/tmp`: use Windows paths or `cygpath -w`.
- Before deleting to free space: **only your own things** (work folder, caches that regenerate). Do not touch the person's data.

## Measuring with FFmpeg and the viewer

- **An exact frame:** `-ss` right at its second sometimes gives the next one: seek half a frame earlier (`seekArgs` in `agent/video.ts`). Test it with `.nut` (exact times), not `.mkv` (it rounds them and hides it); in `.nut` the duration does not count the last frame. Test grays between 16 and 235: outside they are clipped when going through YUV.
- **The still viewer does not recompose:** `present()` on every `requestAnimationFrame` burned almost two cores with a large project, also in the windowless painter (FFmpeg ran 3 to 7 times slower). Whatever changes the image without moving the time marks `repaint` or calls `refresh()`.
- **The graphics card can switch off mid-way** (heavy load, a driver restart) and come back with empty canvases and `ImageBitmap`s. Anything that keeps a hand-made `OffscreenCanvas` or `ImageBitmap` signs up with `alVolverGrafica(() => cache.clear())` (`ui/src/media/grafica.ts`); WebGL painters are requested through `encendido()`. To test it, end the `--type=gpu-process` process of your own test window while it renders frames.
- **The console:** a yes or no after a yes/no option is its value (`--completo true`), not text to look for.

## How the code is laid out (short map)

- `ui/src/model`: the pure model (no browser, with tests beside it): layers, keyframes, composition (`compose.ts`), project (`project.ts`), library (`library.ts`), ready-made projects (`ready.ts`, `instagram/`).
- `ui/src/media`: what draws (the viewer `player.ts`, pieces, texts, glass). The viewer and the fast export use the **same** drawing code.
- `ui/src/store.ts` and `commands.ts`: the interface's state and commands; `ia.ts`: what the agent can do in the open app.
- `src/PrimeCut.App` (WPF + WebView2) carries messages between the interface and the engine; `src/PrimeCut.Engine`: FFmpeg, export (`Exporter`, `Renderer`, `Animate`), person cutout (`Matting`). VST3: `src/PrimeCut.Vst` (`compilar.ps1`).
- `agent/`: the console and the MCP server (`tools.ts`, `layers.ts`, `core.ts`), with their tests; `tools/empaquetar-ia.mjs` assembles the AI part that ships with the app (which guides go is decided there). Harness: `agent/harness/`.
- **Export**: two paths. The fast route (the interface composes each frame with the viewer's code, `Player.capture`) when there are three or more graphics layers; otherwise the engine layer by layer (≈ 4 frames per second per layer).
- When deferring loads, check agent and panels; when optimizing the engine, test video against video (md5): both failed while showing green.
