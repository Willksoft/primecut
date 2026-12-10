# Exporting with transparency and custom fonts

## Transparent background (alpha)

The project's background (“Black background”) is no longer painted and every element keeps its transparency:
soft edges, blurs, glows and texts come out without a black halo. In the app it is turned on with
**Export → Transparent background**. In the viewer, the **Transparency (grid)** button shows where
there is no image (it only changes the view).

Formats that keep the alpha:

| Format | Codec | Agent preset | Use |
|---|---|---|---|
| MOV | ProRes 4444 (`yuva444p10le`) | `proresAlfa` | Premiere, After Effects, Final Cut |
| WebM | VP9 (`yuva420p`) | `webmAlfa` | Web and browser |
| PNG sequence | folder with `frame_00001.png`… | `pngAlfa` | Frame-based compositing |

In the agent: `primecut_exportar` with `transparente: true` (or a preset from the table) and, if no
preset is used, `formato: "mov"` + `codec: "prores"`, `formato: "webm"` + `codec: "vp9"` or
`formato: "png"`. The PNG sequence leaves a **folder**, not a file: it is opened with “Show in folder”.

What does not keep the alpha, and you are warned before exporting: **transitions**, **blend modes**,
**effect layers** and **glass**. Remove them or export without transparency. GIF has no alpha.
The `sinRecodificar` and `instantaneo` presets cannot do it: you have to re-encode.

## Custom fonts

`.ttf`, `.otf`, `.woff` or `.woff2` files (up to 20 MB) are imported from the font picker
(**Import font…**) or by dragging them onto it. They stay in the person's library, show up in the
**My fonts** group and in `primecut_catalogo` with `que: "fuentes"`.

The font is identified in the project as `own:<id>:<peso>:<Nombre>`. The preview and the
export draw it with the same `FontFace` (it waits for it to load before painting). The file
travels inside the project (`fonts`) and in the `.primecutpack` package, so the project opens on
another computer with the same font. If it is missing, you are warned and that text is drawn with another.

In the agent: `primecut_biblioteca` with
`{"accion": "importarLetra", "archivo": "C:/ruta/Mi Letra.ttf"}` returns `letra` and the `fuente` value
(`own:…`) to put on a text layer or in a piece's `fuente`. To choose a font
installed in Windows, `sys:Nombre` is still valid; for Google Fonts, `web:familia:latin:400-700:Nombre`.
Do not use `sys:` on anything that is going to another computer.

## Fonts installed in Windows

`primecut_catalogo` with `que: "fuentes"` lists the ones really installed (not just `sys:Nombre`), with
their `pesos` and `cursiva`, as well as the app's, the imported ones and those from Google Fonts. By
default it is compact: it gives `total`, shows a part and is narrowed with `buscar` (`limite`, or
`completo: true` to see them all). It is the same detection as the app (`System.Windows.Media.Fonts`),
done from Node with PowerShell and kept during the session.

When you set `sys:Nombre`, the agent checks that it exists: if not, it is rejected and lists the similar
installed ones. It also rejects a `peso` or `cursiva` that family does not have (see `pesos` and `cursiva` in the
catalog). A saved project always keeps the original `sys:` name; if it is opened on a computer
that does not have it, the app warns and offers to change it in all the layers that use it. In the picker,
“Refresh fonts” reads the installed ones again (a font installed while the
app is open also shows up).

### Comparing a reference typeface

`agent/utilidades/comparar-fuentes.py` compares against the imported ones and, with `--instaladas`, against the
ones installed in Windows (all of them or only those containing the names passed). It reads the folder
`Documents/Prime Cut Pro/Biblioteca propia/Letras` (or the one in `--letras`). It needs Python with Pillow and
numpy; it reads `.ttf`, `.otf` and `.ttc` collections (not `.woff`/`.woff2`).

```
python agent/utilidades/comparar-fuentes.py recorte.png "Texto" --color "#e4babd" --fuentes poppins --instaladas "Segoe UI" Arial
```

## Checking the alpha

`ffprobe -v error -select_streams v:0 -show_entries stream=pix_fmt -of default=nw=1 archivo.mov`
must say `yuva444p10le` (ProRes), `yuva420p` (WebM) or `rgba` (PNG). Outside the elements the alpha
is 0, inside 255 and at the edges in between. The PNG sequence is checked frame by frame.
