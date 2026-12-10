# Fonts: always replicate them

## Fonts: always replicate them

Every text in the reference video must come out with **its font** (or the closest one, said clearly). Never leave the default “because I don't know which it is”. A method that works:

1. **Get a clean text**: a frame where the word is **whole, still and big** (not halfway through its entrance with blur) and crop it tight (`ffmpeg -ss <s> -i video -frames:v 1 -vf "crop=ancho:alto:x:y" recorte.png`). If the text sits on a very busy background, look for another moment.
2. **Measure the letters' color** (several pixels, over different backgrounds) and pass it to the utility.
3. **Compare with candidates**: `python comparar-fuentes.py recorte.png "Texto" --color "#e4babd" --fuentes playfair-display dm-serif-display bodoni-moda poppins` (it is in the `utilidades` folder next to the console; it needs Python with Pillow and numpy and, the first time, internet to download the fonts from Google Fonts; without Python, compare by eye with `primecut_comparar` following the other steps). For each shape it gives the similarity, the slant tried and the **stroke thickness** (thickness of the “I” ÷ its height), and leaves a sheet with your crop, the mask it deduced and the best ones. The similarity is **indicative** (with noise it overestimates the weight); **look at the sheet**.
4. **Decide the weight with the thickness**: measure the same in the example (width of a stem at half height ÷ capital height) and pick the weight whose number matches (Playfair Display: 400 = 0.13 · 700 = 0.225 · 900 = 0.29; the example gave 0.225 → 700).
5. **Check whether it is a true italic or a slanted upright**: flat feet on “n”, “p”, “i” and an “f” that does not drop below the line = slanted upright. The application only **slants** (`cursiva: true`); it does not have the drawn italic: use the upright family and `cursiva`, and say so if the original was a drawn italic.
6. **Put the font in the project**: the application's fonts come from `primecut_catalogo` with `que: "fuentes"`; Google Fonts ones are passed as `web:<familia>:latin:<pesos>:<Nombre>` (e.g. `web:playfair-display:latin:400-700:Playfair Display`). Do not write it from memory: `primecut_web` with `accion: "fuentes"` searches among ~2,000 free ones and gives you the exact id and its weights (guide `internet`). `sys:<nombre>` only exists on this machine: do not use it in anything that is shared.
7. **Check on screen** with `primecut_comparar` at the same instant (width, serifs, slant). With a `zona` tight around the whole text and `tinta: true` it gives in numbers the `letra`, how much to move it, the weight (“grosor”) and the spacing (“anchoPx”).
8. **Leave it written down**: in the project's `LEEME`, which font was used for what and whether it is exact or approximate (and why), so whoever continues can repeat it without measuring again.

Usual equivalents when the original uses a paid or system font (approximate: confirm with the sheet):

| If the original looks like… | Try |
|---|---|
| SF Pro, Helvetica Neue, Segoe UI | Inter |
| Gilroy, Circular, Proxima Nova | Poppins, Montserrat, DM Sans |
| Futura | Jost |
| Avenir | Nunito Sans |
| Didot, Bodoni | Bodoni Moda, Playfair Display |
| Playfair and similar | Playfair Display (the application only slants: `cursiva`) |
| Headline serif with very strong stroke contrast | DM Serif Display, Abril Fatface, Gloock |
| Fine editorial serif | Instrument Serif, Cormorant |
| Code mono | JetBrains Mono, IBM Plex Mono |

## Variants the catalog does not have (Display, “l” with a tail, thin weights)

If the family is right but the text comes out wider or heavier, check whether it is another **variant**: a headline optical size (Inter Display = Inter with `opsz` 32: narrower, tighter letters), a thin weight (ExtraLight 200, Thin 100) or a feature (Inter's “l” with a tail is `cv05`). The application does not set axes or features when painting: **freeze** them into a new font and import it.

1. `python congelar-fuente.py inter --ejes opsz=32,wght=200 --rasgos cv05 --nombre "Inter Display ExtraLight Cola" --salida letra.woff2` (in `utilidades`; it downloads the variable font from Google Fonts).
2. `biblioteca importarLetra --archivo letra.woff2` gives the `fuente` (`own:…`); the layer's `peso` is the one in the name (ExtraLight = 200).
3. **How to decide**: paint a grid (optical sizes × weights, all at the same em) with the application and measure against the original. The ratio between the widths of two lines does not depend on spacing: pick the optical size. The **x-height** gives the scale (`letra`); the **edges of each word**, the spacing (`espaciado`, in ems: the one that leaves the edges within 1-2 px). The ink gives the thickness, but the application paints 12-15% more ink than the original (it happened the same in two texts of the same video): do not go below the named weight because of it.
4. A gap that does not fit a space (dash and name in a signature): two texts, each in its place; the one between words, with `espaciadoPalabras` (in ems).

Usual candidates: didones (Playfair Display, DM Serif Display, Bodoni Moda, Abril Fatface, Gloock, Instrument Serif), geometric (Poppins, Montserrat, DM Sans, Inter) and screen fonts (Inter, SF Pro → Inter). In the test with the example's “Luxury” the utility gave Playfair Display with slant 0.2–0.3 (correct) but with weight 900: with a noisy crop the similarity overestimates the weight, and the thickness (0.29 against 0.225 measured) corrected it to 700.

