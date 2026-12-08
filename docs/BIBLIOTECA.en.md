<!-- fuente: docs/BIBLIOTECA.md aea558fc0473 -->
# Library, packs and plugins

*[Español](BIBLIOTECA.md) · English*

Everything you can create, save, share and install in Prime Cut Pro without touching the code: packs of text styles,
effects, transitions, animations and sounds, templates and plugins. Also how to use the LUTs, effects, transitions and
animations it already ships with.

The app interface is in Spanish: names in **bold** or «quotes» are the Spanish labels you will see on screen, with
their meaning next to them the first time.

> In the app: **Configuración → Mi biblioteca** (Settings → My library: export, import and see your own things) and
> **Configuración → Ayuda** (Settings → Help: the same steps, with search). For an AI: `primecut_biblioteca` and
> `primecut_plugins` (see [the skill](../agent/skills/primecut/plugins.md)).

## 1. What your own library is

It is your collection of things made by you (or by your AI) to use again: text styles, effects, transitions,
movements, templates, plugins, curves, photos and fonts. It lives on your computer, in `Documents\Prime Cut Pro\Biblioteca
propia`, and it is **a single JSON file** (`biblioteca.json`, version 2). What you save appears right away in its
module, in its own category («Mis…», "My…"), and stays for all your projects.

**A pack is a part of the library exported to a file**: a text pack carries text styles; an effects pack, effects; a
transitions pack, transitions… Whoever imports it adds it to theirs: nothing gets overwritten.

## 2. What can be saved and how

| What | How you create it in the app | Where it shows up afterwards |
|---|---|---|
| **Text style** (font, color, outline, shadow, animation and blending) | Select the text → «⋯» menu in the right panel → **Guardar como mi estilo** (Save as my style) | **Texto** (Text) panel, at the top |
| **Multi-text style** (2 to 4 texts with their timing: title + subtitle, lower third…) | Select 2 to 4 texts on the timeline → right-click → **Guardar como mi estilo de textos** | **Texto → Estilos** (or **Animados**), category «Mis estilos de varios textos» |
| **My effect** (several effects together with their settings) | Add and tune the effects on a layer → right panel → **Guardar como efecto mío** | **Efectos → Mis efectos** panel |
| **Transition** (shapes, veils and adjustment layers that cover a cut) | Select the layers → right-click → **Guardar como mi transición** | **Gráficos → De plantillas → Transiciones** |
| **Element** (a group of layers: a button, a card, a background) | Select the layers → right-click → **Guardar la capa como mi elemento** (or «⋯» → **Guardar como elemento**) | **Gráficos → De plantillas** |
| **Movement** (an animated entrance with its keys) | A layer with keyframes → right-click → **Guardar su movimiento como mío** | **Animaciones** (Animations) module |
| **Clip preset** (look, blending, color, filter and effects of a video or photo) | Select the clip → «⋯» → **Guardar preajuste** | The clip's right panel |
| **Speed curve** | Speed curve editor → **Guardar como curva mía** | The same editor |
| **Template** (the whole project) | **Plantillas → Guardar este proyecto como plantilla** (or Settings → My library → «Guardar plantilla») | **Plantillas** (Templates), first |
| **Font** (.ttf, .otf, .woff, .woff2) | Font panel → **Importar letra…** | The font list |
| **Plugin** (a tool with settings and a preview) | **Plugins → Crear** module (no code; «JSON» tab for the rest) | **Plugins** module |
| **Custom piece** (an animation drawn with a script) | An AI with `primecut_crear_pieza` and `guardarComo` | **Gráficos**, in its group |
| **Material and finish** (metal, glass, gradients with your colors) | For now, an AI with `primecut_biblioteca` (`guardarMaterial`, `guardarAcabado`) | **Materiales** module, «Mis materiales» |
| **New effect** (an effect made with formulas) | An AI with `primecut_biblioteca` (`guardarEfectoNuevo`) | **Efectos** panel |

Limit: 300 of each type; an element, up to 60 layers; a movement, up to 24 keys.

## 3. Making a pack

1. **Make the pieces** in a project: texts with their style, tuned effects, transitions built over a cut, animated
   entrances…
2. **Save them** to your library, each with its name (table above). A good name says what it is and which pack it
   comes from: «Neon · Title», «Neon · Lower third».
3. **Export them**: Settings → **Mi biblioteca** → in **Qué exportar** (What to export) pick the part (Text styles,
   Effects, Transitions, Movements, Templates, Plugins…) or «Todo» (Everything) → **Exportar**. You get a `.json` file.
4. **Test it** before sharing: import it on another computer, or ask someone to, and check that everything shows up.

| Pack | What to pick in «Qué exportar» | Carries |
|---|---|---|
| Text | Estilos de texto | Single-text and multi-text styles |
| Effects | Efectos | «Mis efectos», new effects and clip presets |
| Transitions | Transiciones | The saved transitions |
| Animations | Movimientos y curvas | Entrance movements and speed curves |
| Elements | Elementos | Buttons, cards, backgrounds and layer groups |
| Templates | Plantillas | Whole projects (with their small photos) |
| Materials | Materiales y acabados | Metals, glass and gradients |
| Plugins | Plugins | Your own plugins (they are also shared on their own as `.pcp`, see §6) |

**With videos, sounds or large photos**, the `.json` is not enough: an AI makes the `.zip` (or `.primecutlib`) package
with `primecut_biblioteca` `{accion:"exportar", archivo:"my-pack.zip"}`. It carries `biblioteca.json` and the
`medios/` folder.

Paid fonts must not be shared: the pack keeps the font name and whoever does not have it will see another one.

## 4. Installing a pack

- **In the app**: Settings → **Mi biblioteca** → **Importar** → pick the `.json` (or the `.zip`). It is added to your
  library and tells you how much of each thing came in. What you already had is not touched.
- **With a `.zip` that brings videos or sounds**: the app imports what is drawn and warns you; to copy the files to
  this computer, an AI imports it with `primecut_biblioteca` `{accion:"importar", archivo}`.
- **An AI**: `primecut_biblioteca {accion:"importar", archivo}`.
- **Removing something**: Settings → Mi biblioteca; everything of yours is listed below with its trash can.

Everything that comes from outside is checked before it gets in (colors, sizes, types, limits): an odd file breaks
nothing and code is never run.

## 5. Sound packs

Your sounds live in **`Documents\Prime Cut Pro\Sonidos`**, **one subfolder per category** (`Whoosh`, `Clics`,
`Músicas`…). Formats: MP3, WAV, M4A, OGG, FLAC, AAC and Opus. The **Audio** module shows them by category, with search.

**Making a sound pack**

1. Make a folder with the pack's name and, inside, one subfolder per category with its audio files.
2. Name each file the way you want it to appear («Soft whoosh.wav»).
3. Zip the folder and add a `LEEME.txt` (read me) with the sounds' license (who made them and whether they can be used
   commercially).

**Installing it**

- Unzip its subfolders into `Documents\Prime Cut Pro\Sonidos` and open **Audio**: they show up as categories.
- Or, sound by sound: **Audio → Acciones → Añadir a mi biblioteca…** (Actions → Add to my library…)
- An AI: `primecut_biblioteca {accion:"guardarMedio", nombre, archivo}` for the ones a template uses.

Always check a sound's rights before using it in something commercial.

## 6. Plugins

A plugin is an automated tool, like the panels in After Effects packages: some settings with a preview and some
actions applied in one go (animate a text, add a counter, a pixel wipe on a cut). **It does not run code**: it combines
animations, pieces and transitions that already exist.

**Making one**

- **No code**: **Plugins → Crear** module. You set name, group, author and version, its settings (direction, options,
  chips, slider, number, color, switch or text) and what it does with each value. The preview shows the result while
  you build it.
- **With JSON**: the creator's «JSON» tab. The full format, with an example, is in
  [`agent/skills/primecut/plugins.md`](../agent/skills/primecut/plugins.md).
- **An AI**: `primecut_plugins {accion:"crear", definicion}`.

**Sharing it**: on the plugin's card, **Exportar** saves a `.pcp` (Prime Cut Plugin: a zip with `plugin.json`).
«Copiar» (Copy) puts its JSON on the clipboard.

**Installing it**

- **Double-click** the `.pcp`: Prime Cut Pro opens and asks «¿Instalar este plugin?» (Install this plugin?).
- **Plugins → Instalar**: pick the `.pcp`, drag it onto the module or paste its text.
- **By folder**: copy it into `Documents\Prime Cut Pro\Plugins`; it installs when the module opens.
- **Updating it**: install the new one on top (same id). If it carries another `version`, it says so: «de la 1.0 a la
  1.1» (from 1.0 to 1.1).

**Using it**: select the layer (or the cut, if it adds a transition), open the plugin, move its settings while watching
the preview and press **Aplicar** (Apply).

## 7. Using what ships with it

### LUTs
Top bar → **LUTs**: the thumbnails show how each one looks. One click applies it to the selection; dragged onto a clip,
only to that one; on an empty spot above, as an adjustment layer for everything below. The strength is set in the right
panel (Color → LUT).

> You cannot import your own LUTs (`.cube`) yet: only the ones that come with the app.

### Effects
Top bar → **Efectos** (339 animated: camera, impacts, zoom, spins, glitch, retro, light, waves, mirrors, drawing,
ambience, 3D…). Same as LUTs: on a layer it is only its own, and on an empty spot it creates an adjustment layer.
Strength, duration and speed, in the right panel. Your combinations appear at the top, in **Mis efectos**. The star
saves favorites.

### Transitions
Top bar → **Transiciones** (1,394). They go on the selected cut or the one nearest the playhead; their duration is
changed in the right panel. Yours are in **Gráficos → De plantillas → Transiciones** and go over the cut.

### Animations
- **Entrances, exits and loops** for text, shapes and pieces: right panel → Animación, or the **Animaciones** module
  (drag onto the layer). Your saved movements show up there.
- **Letters that move one by one**: Animaciones → animators (by letter, word or line).
- **Keyframes and curves**: right panel → Propiedades (Properties); each property with its keys, its curve and, if you
  like, an expression (`wiggle(2, 0.05)`, `loopOut()`…).

### Text
**Texto** panel: 58 styles and animated ones. Yours at the top.

## 8. For people who make packs for others

- Test the pack in an empty library (another Windows user or the trial version) before sharing it.
- Put author and version on plugins and bump it with each change.
- No third-party material without rights (sounds, photos, fonts).
- The library format is readable JSON: `{"version":2, "estilos":[…], "packs":[…], "efectos":[…],
  "elementos":[…], "movimientos":[…], "materiales":[…], "acabados":[…], "proyectos":[…], "preajustes":[…],
  "curvas":[…], "efectosNuevos":[…], "imagenes":[…], "medios":[…], "plugins":[…]}`. It can be written by hand or with
  an AI; whatever is invalid is dropped on import.
- To add something **built in** to the app (effects, transitions, pieces, ready-made projects) with code, see
  [`docs/PROGRAMAR.en.md`](PROGRAMAR.en.md), [`agent/skills/primecut/ampliar.md`](../agent/skills/primecut/ampliar.md)
  and [`CONTRIBUTING.en.md`](../CONTRIBUTING.en.md).
