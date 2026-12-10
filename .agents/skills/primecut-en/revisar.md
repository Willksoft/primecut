# Reviewing, measuring and going back

## Reviewing, measuring and going back

- **Before calling a video finished:** `primecut_revisar` reads the layers and says what a contact sheet of frames does not show (missing files, layers past the end, texts outside the frame or very small, repeated layers, empty settings, hard cuts, entrances without animation), each with its fix. Fix the errors and the warnings; the notes are opinion.
- **Recreating with numbers:** `primecut_fidelidad` compares your project with the reference video frame by frame (SSIM and mean difference, two pairs per second of the requested stretch) and points out the worst ones (`peoresCuadros`, with their second): start with them and look at them with `primecut_comparar {cuadros}`. If the original has photos you do not have, those seconds score lower even when the edit is right.
- **Going back:** every change first saves a copy of the project (up to 40, in “.versiones” next to the file). `primecut_versiones` lists them, saves a named one before a big change (`guardar`), compares which layers changed (`comparar`) and goes back to one (`restaurar`; the current state remains as “antes-de-restaurar”). In the open project it is not needed: the person undoes with Ctrl+Z.
- **Resources from the internet:** `primecut_traer` downloads a photo, logo, video, sound, font or table from a direct address and gives you its path. It does not download programs, pages or addresses of the machine itself. Bring only what the person asked for or allowed, and say where you got it.
- **Brand:** `primecut_marca` saves once a brand's colors, font, logo and tone and applies them to any project. Check whether there is one already (`listar`) before asking them for the colors.
- **How long it will take:** `primecut_estimar` gives the order of magnitude of the export without exporting, which layers are the most expensive (blurs) and how to bring it down. For several projects in a row, `primecut_lote` (only if asked).

## Many versions of the same video

With well-named layers, `primecut_variantes` makes one version per row of a table: `{"Titular":"Oferta de junio","Bajada":"Solo hoy","Titular.color":"#ff4d66","archivo":"junio"}`. The table goes in `filas` or in a `.csv` (first row = layer names; it works for texts of pieces and of text layers). Start from a template (`primecut_desde_plantilla`) or from your own edit, and look at one or two versions with `primecut_ver_cuadros` before accepting them all: a longer text may not fit.
