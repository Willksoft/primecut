# Build a video from scratch

## Build a video from scratch

1. Clarify only what changes the result: format, duration, texts, logo and photos. Decide the rest yourself.
2. Look first at `primecut_plantillas`. If one fits, start from it and change texts and logo. `tpl-lanzamiento` (vertical), `tpl-botones` (4:5) and `tpl-producto` (landscape) come in layers with gradients and buttons.
3. Otherwise, search pieces in the catalog or build your own layers. Do not invent types, styles, shapes or filters.
4. Before filling in a piece, request `primecut_pieza`: it says what each `segundoTexto` line is and in what order the colors go.
5. Leave 2 to 4 seconds per scene so it can be read.
6. Look at the result with `primecut_ver_cuadros` and fix.

## Edit several takes with instructions

1. Put the takes on the main track, in order: `primecut_agregar_medio` with `donde: "principal"`.
2. `primecut_acciones` with `{"accion":"elegirTomas","aplicar":false}`: it gives each sentence and its takes, with their flaws and the proposal. You cannot hear the tone: if two are clean, say so in the summary.
3. Apply it, with `elegir` if you change something. If the person gave a script, pass it in `guion`.
4. Then `quitarSilencios`, `subtitulos` and, if asked, `reencuadrarVertical`, music or titles.
5. `primecut_ver`: remove any loose pieces shorter than 0.4 s.
