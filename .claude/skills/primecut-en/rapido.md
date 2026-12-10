# Working fast (fewer steps, less context)

This guide sums up what avoids going in circles. To recreate a video, the route rules: read `recrear`.

## Study once

`primecut_estudiar {video}` sees hard cuts **and** soft changes (fades, wipes and content that changes over the same background). No scene stays longer than 4.5 s without being split at its biggest change, and the response brings **several frames per scene** (start, middle and end) with their second, in few sheets. Texts with OCR are read in **all** scenes, at several moments of each.

**One single call**: it brings the detail of every scene. Do not repeat it scene by scene or pull frames by hand for each layer; `escena: N` only to see a doubt larger. If the video is so long that it gets trimmed, it says so (texts are never dropped).

## Tracks without fighting

In `primecut_capas`, `pista` is a preference, not a wall. If it is missing, taken or invalid, the layer goes by itself to the nearest free track and the response brings an `aviso` in one line. Order is given:

- by the **order of the list**: the first layer goes at the bottom and the following ones on top;
- with `encima: true` (above whatever coincides) or `debajo: true`;
- with `encima: "Otra capa"` or `debajo: "Otra capa"` to sit right next to that layer.

If tracks truly run out, group the layers into a compound clip or make them not coincide in time: the error explains it.

## Seeing without filling the context

- `primecut_ver` gives a **summary** (one short row per layer, totals by type). Ask for detail with `capa: N` or a stretch with `desde`/`hasta`.
- `primecut_ver_cuadros` and `primecut_comparar` bring fewer frames by default: raise them only when a move needs looking at.
- `primecut_guia` with topic `piezas` gives an **index by families**; ask for a family with `grupo: "Cristal"` or search with `buscar: "orbe"`.
- `primecut_revisar` merges what repeats across many layers into a single notice: do not read it thirty times.

## Names that work

If a field goes by another common name, it is accepted: `salida` is `destino` in `primecut_audio_del_video` and in exports; in a library element, `nombre` and `hasta` are accepted (name prefix and end of the stretch). There is no need to rewrite the whole command.
