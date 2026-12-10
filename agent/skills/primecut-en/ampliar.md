# Creating in the app what does not exist

For agents **with access to the code** (this repository). When a video calls for an effect, transition, piece, material or movement the app does not have, it is added **as something reusable** that anyone can place and customize, never glued to that video. If you only have the `primecut_*` tools, say so and propose the closest thing.

Interface texts and comments are in Spanish. The pure model is in `ui/src/model` (no browser, with tests beside it); what draws, in `ui/src/media`; export, in `src/PrimeCut.Engine`.

## Without touching the code: the personal library

A material, gradient or finish with other colors, a text style (with its blend) or one for several texts, an **element or a transition** (text, shape, piece and adjustment layers), a movement, an effect (also a **new** one, with formulas over the engine's numbers: `guardarEfectoNuevo`, see the `numerosDeEfecto` catalog), a preset, a speed curve, your own photo (`mi-img:…`), a video or sound (folder `medios/`) or a **template** (a whole project with its photos, videos and sounds) **need no code**: `primecut_referencia` reads a reference image and proposes a palette and gradient; `primecut_biblioteca` saves it (`guardar…`) in `Documentos/Prime Cut Pro/Biblioteca propia/biblioteca.json` (format version 2, `ui/src/model/mylibrary.ts`: `materiales`, `packs`, `estilos`, `elementos`, `movimientos`, `acabados`, `efectos`, `efectosNuevos`, `preajustes`, `curvas`, `imagenes`, `medios`, `proyectos`, `plugins`; version 1 is still read), with `exportar` and `importar` to pass it to someone else (a `.zip` also carries `medios/`; format in `ui/src/model/zip.ts`), and it shows up in the catalogs and, with the app open, in its panels (Text, Materials, Animations, Templates and Graphics → “From templates”; right-click on timeline layers → “Save as my element / transition”). Each item is checked on the way in (no photos, videos or machine paths). Code (`ui/src/model/textpacks.ts`, `gradients.ts`, `material-presets.ts`) is only needed for what goes **in the factory app**, for a new drawing (one more gradient pattern, a piece) or for an effect that needs a new drawing in the shader (moving the numbers that already exist is not enough: `ui/src/media/gl.ts` and `src/PrimeCut.Engine/Effects.cs`).

## Before writing

Check whether it already exists (`primecut_catalogo` and the code). A design that only changes color, background or text is not new: it goes as a setting or variant (`styles`) of the existing one.

## What to touch depending on what is missing

| Missing | Where | Watch out |
|---|---|---|
| **Animated or camera effect** | `model/animfx.ts` (`fx(grupo, id, nombre, (t, fuerza) => números)`); camera and zone ones, `model/animfx-camera.ts` | With the numbers that already exist (`PARAMS`) nothing else needs touching |
| **A new number per image point** | `PARAMS` (at the end) in `animfx.ts`, the shader in `media/gl.ts` **and** `src/PrimeCut.Engine/Animate.cs` | Same index and same count in both, and `Count` in the engine; otherwise the exported video does not match the viewer or the export fails |
| **Own transition** | `model/ktrans.ts`, `own(grupo, id, nombre, p => ({ a, b }))` | At `p=0` the outgoing one is still; at `p=1` the incoming one is at rest |
| **Clip entrance, exit or movement** | `model/motion.ts` (`ENTRANCES`, `COMBOS`) | At `k=0` the image stays in place |
| **Animated piece** | The card in a `model/kit-*.ts` (`KitKind`) and its drawing in `media/`, `DRAW['tipo'] = (b) => …` (see `media/particles.ts`); import it in `media/graphics.ts` and add the card to `KIT` in `model/kit.ts` | Nothing truly random (use `hash`): viewer and export must give the same result. Wrap in `unit()` whatever is painted with several strokes, so it can be split into parts |
| **Material or gradient** | `model/material-presets.ts`, `model/gradients.ts`; if it is a new material, its shader in `media/material.ts` | Glass blurs what is underneath: check it over a photo, not over black |
| **Camera: lens, movement or depth of field** | One more recipe in `CAMERA_PRESETS` of `model/camera-presets.ts` (`lens`, `move`, `field`); its test in `model/cameras.test.ts` | The keyframes belong to the camera (in order, within its duration and within what `CAMERA_PROPS` allows); the agent catalog (`que: "camaras"`) and the module card come out of the list on their own |
| **Change how the edge of “Remove background” is adjusted** | `model/cutout.ts` (`edgeSteps`: blur and ramp), the `cutOut` step of `media/gl.ts` **and** `Matted` in `src/PrimeCut.Engine/Renderer.cs` | Viewer and export must do the same math; check it over a flat colored background, not over black |
| **Change the person cutout model** | The `.onnx` in `assets/modelos/`, `src/PrimeCut.Engine/Matting.cs` (input and normalization) and `MattePixels.cs`; bump `Matting.Version` and note origin and license in `assets/modelos/NOTICE.md` | Permissive licenses only (Apache-2.0, MIT, BSD); nothing GPL. Compare it with real frames and measure stability as in `docs/QUITAR-FONDO.md` |
| **Ready-made project (a recreation)** | A `MotionPlan` like those in `model/templates.ts` or `model/prism.ts`, and its card **at the beginning** of `PROJECTS` in `model/ready.ts` | Layers named “Group: part”: that way each group enters the library on its own (`model/library.ts`) |
| **Built-in plugin** (settings with preview and “Apply”) | One more `PluginDef` in `PLUGINS` of `model/plugins.ts` (format in the `plugins` guide); if it needs a piece, the piece first | It only asks for animations, pieces and transitions that exist (the test `agent/plugins.test.ts` checks it option by option). Your own needs no code: `primecut_plugins crear` |
| **A custom font used by a ready-made project** | `node tools/letras/incluir-letra.mjs letra.woff2 --peso 200 --origen "…"` (copies it to `ui/public/letras/` and lists it in `model/letras-incluidas.json`) | Without it the project depends on its author's library; the test `bundled-fonts.test.ts` requires it. Free licenses only (OFL), with their notice inside the file |

## After adding it

1. Make the AI reach it too: `agent/layers.ts` or `agent/tools.ts` if needed, and the skill (`SKILL.md` and its copies in `.claude/skills` and `.agents/skills`, identical).
2. Help (`ui/src/model/help.ts`) and `README.md`.
3. Check, in this order:

```
cd ui && npx tsc -b && npm test && npm run build
node --test agent/agent.test.ts
dotnet build -c Release
```

4. Look at it: `node agent/cli.ts mirar <proyecto> --segundos "0.2|1|2.5"`, also in the middle of the move.
5. If you touched the engine, compare a short exported video with the viewer (export only with the person's permission).

Do not read `.env`, do not package installers and do not commit unless asked.
