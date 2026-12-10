# Things worth knowing

## Things worth knowing

- **Inside a compound:** `primecut_ver` and `primecut_capas` accept `dentro` (a number or the name of its layer, or `principal:N`): its layers are seen and changed as in a project, with their own numbers. In `primecut_ver` they appear marked with `compuesto`. In the console: `--dentro 3`.
- **Layers:** numbered by start second. The numbering changes when adding, moving or removing: use names or look again.
- **Tracks:** a higher number sits on top; without `pista`, each new layer lands above the ones it overlaps in time. Negative ones are for sound. `"pista": "principal"` puts a shape, text or piece on the main track, as the video's base (each scene's background): do not leave it empty.
- **Sound of the pieces:** `primecut_agregar_pieza` adds its sound if the person has it in `Documentos\Prime Cut Pro\Sonidos`. `primecut_capas` does not add sounds by itself.
- **Paths:** full, for videos, photos and logos. Next to the `.primecut` the background image is left and, in `revision`, the sheets you ask for.
- **Viewing frames:** opens the application off-screen for a few seconds. At most 40 frames at a time.
- **Lightweight copies (proxies):** they are only for editing in the window. `primecut_ver_cuadros`, `primecut_comparar` and exporting always read the original video: there is nothing to turn on or remove.
- **Opening:** every time it opens, the application copies the project to “Your projects”. Changes made there do not go back to your file: find it with `primecut_proyectos` and continue on that one.
