# What the app does (primecut_acciones)

The app opens off screen, runs the actions in order with the same functions as its buttons and saves the project. If one fails, nothing is saved; the previous version stays in `<project>.antes`. Names are Spanish: they are the API. `capa` is a number from `primecut_ver` or its name; `principal` is the clip number on the main track (numbering as it stands when each action runs). `en` is a second of the video.

```json
[
  {"accion":"quitarSilencios","minimo":0.5},
  {"accion":"subtitulos","idioma":"en","estilo":"palabra:inmobiliaria"},
  {"accion":"taparZona","en":1.2,"recuadro":{"x":0.5,"y":0.3,"ancho":0.2,"alto":0.2},"modo":"pixelar"},
  {"accion":"exportar","preajuste":"reels","nombre":"Final"}
]
```

## Speech, subtitles and cutting

- `transcribir` — listens and returns every word with its time: `idioma` (es, en, pt, auto). You cannot hear; this is how you know what is said.
- `subtitulos` — automatic subtitles or captions: `idioma`; `estilo` (an id from `plantillasDeSubtitulos`: `viral`, `palabra:<id>` one word at a time, `texto:<id>`, `anim:<id>` go word by word; `estilo:<id>` or none, whole sentences); `color`, `colorTexto`, `altura` (arriba, centro, abajo or 0 to 1).
- `ponerSubtitulos` — yours: `lineas [{de,a,texto}]`, `srt` (path) or `palabras [{de,a,texto}]` (one per word: each enters at its exact moment); plus the style fields above.
- `estiloSubtitulos` (new style, same text and times), `plantillasDeSubtitulos` (lists the styles), `leerSubtitulos`, `guardarSubtitulos` (`archivo` .srt).
- `traducirSubtitulos` — puts the subtitles in another language keeping style and times: `textos` [your translation of each of the `frases` returned by `leerSubtitulos`, in order].
- `elegirTomas` — several takes of the same thing on the main track: keeps the best take of each sentence. `guion` (the script, one sentence per line: assembled in that order, the rest removed); `aplicar` false only lists sentences and takes; `elegir [[sentence, take]]` changes the proposal (take 0 removes it); `idioma`.
- `clipsCortos` — short clips from a long talking video: listens, picks the best moments and puts each one in its own timeline, vertical and with captions. First with `aplicar: false` (lists the `momentos` with their time and title), then `momentos: [1, 3]`. `cuantos` (5), `segundos` (30), `vertical`, `captions`, `estilo`, `idioma`. On a file, the frame becomes 9:16 for every timeline: work on a copy if the original is horizontal.
- `videoAlRitmo` — changes shot on the beats of a song in the project (add it first with `primecut_agregar_medio`): `cancion` (its name), `medios` [names], `ritmo` (tranquilo calm, normal, rapido fast), `segundos` (30: its best part; 0: all of it), `movimiento` (camera punch on each change).
- `quitarSilencios` — `nivel` dB (-35), `minimo` s (0.6), `margen` s (0.15), `principales`.
- `quitarPalabras` — cut by the text: `palabras` [numbers given by transcribir], `muletillas` true (filler words), `pausas` seconds; `idioma`.
- `cortar` (`en`; `capa` to cut a layer), `recortarInicio` / `recortarFinal` (`principal` or `capa`, `en`), `borrarTramo` (`de`, `a`), `borrar` / `duplicar` (`capas` or `principales`).

## Picture

- `fondoDetras` — another background for a main-track clip whose own was removed: `principal`, `medio` (name of a photo or video in the project).
- `deshacerClip` — `principal` or `capa`: undoes only that clip's last change (open app only).
- `estabilizar` — `principal` or `capa`; `suavizado` 0-60 (30), `obturador` 0-100; both 0 goes back to the original.
- `camaraLenta` — `velocidad` 0.1 to 1; `modo` movimiento (computes the in-between frames, takes minutes), fundido (fast) or no.
- `taparZona` — covers a face, a license plate or an area and follows it: `en`, `recuadro {x,y,ancho,alto}` 0 to 1, `modo` desenfocar (blur) or pixelar, `seguir` (true).
- `seguirMascara` — the mask of a `principal` or `capa` goes with what is inside it from `en`.
- `seguirSuperficie` — pins a `capa` (picture or video above the main track, already placed with its corners) to a moving screen or sign: `en`.
- `seguirObjeto` — sticks a `capa` to something that moves: `en`, `recuadro`.
- `limpiarVideo` — `ruido` 0-100 (50) noise, `parpadeo` true flicker, `lente` -100 to 100 (positive straightens a GoPro or drone); everything at 0 goes back to the original.
- `video360` — a 360-degree `principal` or `capa`: `girar`, `altura`, `apertura` (95), `girarHasta` (turns while the clip lasts), `planeta` true (tiny planet); `quitar` true.
- `quitarFondo` — separates the person from the background (better with `primecut_quitar_fondo`).
- `invertir` (reversed), `congelar` (`en`: 2 s still), `reencuadrarVertical` (to 9:16 following what matters), `pantallaDividida` (`principales` and `capas`; `diseno` columns, rows or grid; `paso`), `capasEditables` (a catalog piece into native layers).

## Sound

- `voces`, `narrar` (`texto`, `voz`, `velocidad` -10 to 10, `en`) — Windows voices.
- `quitarRuido`, `igualarVolumen` — `principales` or `capas`.
- `sonido` — `voz` (voice change), `graves`, `medios`, `agudos` (-12 to 12), `comprimir`, `siseos` (de-ess), `compuerta` (gate), `retumbo` (rumble) and `volumen` (up to 12 dB without clipping), 0 to 100.
- `mezclar` — a whole track: `numero` (0 main, negative the audio tracks), `volumen` 0 to 2, `balance` -1 to 1, `graves`, `agudos`, `altavoz` in 5.1 (front, center, rear, all, lfe); `maestro` (0 to 2) is the whole project; `restablecer` true.
- `bajarMusica` (music layers duck under the voice; `activar` false), `fundidoCruzado` (`capas` that overlap), `separarAudio`, `marcarRitmo` (`cada` beats or "peaks"), `pluginsVst` / `vst` (installed VST3 effects, Windows only; `plugins [{nombre, ajustes}]`).

## Organizing

- `lineaDeTiempo` — several timelines in one project: `nueva`, `duplicar`, `abrir`, `quitar` or `poner` (a name); with nothing, lists them. The open one is exported.
- `compuesto` / `deshacerCompuesto`, `agrupar` (`agrupar` false releases), `pista` (`numero`, `que`: muted, locked, hidden, solo).
- `sincronizarAudio` (takes by their sound), `sincronizarClips` (clips already on the timeline, by their sound), `camara` (`numero`, `en`: multicam).
- `pegarAtributos` — `de` (layer) or `dePrincipal`, `principales` and `capas`, `que` (aspecto: look, or sonido: sound).
- `macros` (lists them, with what each one does), `macro` (`nombre`, on `capas` or `principales`), `grabarMacro` / `terminarMacro` (`nombre`): saves for the person what you do between the two.
- `marcarEscenas` — markers on every shot change: `sensibilidad` 0.05 to 0.95 (0.3).

## Export

`exportar` (or `primecut_exportar`): `preajuste` (youtube, reels, cuadrado, audio, sinRecodificar, instantaneo, proresAlfa, webmAlfa, pngAlfa), or `formato`, `codec`, `ancho`, `alto`, `fps`, `calidad` (alta, media, ligera); `nombre`, `carpeta`, `tramo [from,to]`, `llenar`, `sinAudio`, `canales` ("5.1"), `transparente`, `sonoridad` (LUFS: -14 social media, -16 podcast, -23 television), `hdr`.

## Good to know

- Subtitles and `transcribir` need the speech model: if it is missing, ask the person to download it in Text → Subtitles.
- They take time: transcribing, about twice the length of the video.
- **Export only when asked.** It never overwrites: it numbers the file.
- What the app creates (voice, reversed video, stills, cleaned copies) stays in `generados`, next to the project. Do not delete that folder.
