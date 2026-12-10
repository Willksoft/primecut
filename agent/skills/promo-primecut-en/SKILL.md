---
name: promo-primecut-en
description: Create the promo or ad for a product or app with Prime Cut Pro at the quality of the Prime Cut promo “Bring your ideas to life”: script paced to the music, real interface with zooms and cursor, catalog pieces with real content, light background and a brand close. Use it when asked for a promo, a launch ad, a product video or “like the Prime Cut promo”. English edition of the `promo-primecut` skill.
---

# Promos in the style of Prime Cut Pro's

It is for announcing a product, an app or a service. It is built as a `.primecut` project with the `primecut` MCP server or the console (first read the `primecut` skill / `primecut_guia`). What follows is the method, not a fixed template.

## 1. Ask for the material before drawing anything

- **The brand:** name, logo (SVG or PNG), slogan, one main color and where it leads (web, store, “for Windows”).
- **The real product:** screenshots or recordings of its screen, product photos. Never invent a “similar” interface: it looks fake. If there are no screenshots, ask for them.
- **The script or the idea:** what whoever watches must understand, in one sentence. And which three to six things to show.
- **The music:** the user's file. If there is none, ask; do not add sound effects on your own unless they give you a “sound direction”, and then on separate layers that can be deleted.
- **Duration and format:** 30 to 60 s for social media; 16:9 for web and presentations, 9:16 for stories.

Check whatever the close promises: do not write that it works on a system or does something the product does not do; warn first.

## 2. Listen to the music

`primecut_analizar_video` also works for a video with the song; with a loose audio, use its hits. Each scene starts on a hit or a bar. At 120 beats per minute a bar is 2 s: scenes last 4, 6 or 8 s; bursts, 2 s.

## 3. Structure that worked

| Block | What happens | Duration |
|---|---|---|
| Hook | One idea in large letters animated word by word | 4 to 8 s |
| The brand | The logo appears with a simple animation, without many colors, with the name **beside it** | 4 s |
| The product | The real interface, entering, with a slow zoom to what is used and a cursor doing the action | 8 s |
| Three to six capabilities | One per scene, with its short title on top and the proof below | 6 to 8 s each |
| Bursts | A lot of catalog or many results, one change per hit | 2 to 12 s |
| Before and after | If it helps to understand the value | 4 + 8 s |
| Figures | Two or three real numbers counting up | 4 to 8 s |
| Close | Light background, logo and name side by side (never the logo above the name), slogan and where to go; the `pc-end` and `pn-end` pieces already do it | 6 s |

## 4. Graphic line

- **White or paper background** as a rule. No loud gradients, decorative shapes, confetti, rays or sale banners.
- **Air and little text:** a title of up to five words per scene, large, centered or on top; a small sentence below if needed.
- **Real elements, large and with soft shadow:** glass, notifications over serene photos, cards with their content. No empty cards, no filler bars: names, photos and texts that can be read.
- **Motion:** entrances with a short bounce or a rise that decelerates (`curva: "frena"`), slow zooms (from 1 to 1.08 over the whole scene), and each scene leaves before the next one enters.
- **Other brands:** no logos or names of other companies; generic apps and people.

## 5. Building it

1. `primecut_nuevo` with the format and duration; the music as a `sonido` layer.
2. One scene at a time with `primecut_capas`: background, content and title. Give each layer a `nombre` (“3 · Cut: title”).
3. Interface screenshots as `foto` layers, with `claves` of `x`, `y` and `escala` for the zoom; the cursor is a `forma` or the catalog's click piece (group “Clicks”).
4. For elements with shine and glass use the groups “Light and glass” and “Glass”, or the materials (`material`) on shapes and texts.
5. Markers on the hits (`primecut_ajustes` with `marcadores`).

## 6. Review frame by frame

- `primecut_ver_cuadros` on each scene: at the start, in the middle and at the end. Look for cut-off text, things stuck to the edge, empty or unreadable scenes and two things moving at once for no reason.
- Fix and look again. Do at least two rounds.
- Say what came out different from the script and what could not be done. You have not heard the music: ask them to check it is in time.

The person exports in the app (`primecut_abrir`).
