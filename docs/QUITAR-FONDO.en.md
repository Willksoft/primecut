<!-- fuente: docs/QUITAR-FONDO.md 90bbf8863bae -->
# Background removal: how it works and what was measured

The app separates a person from the background in videos and photos, with no internet, no GPU and no Python. It is for
seeing the person alone (to change the background) and, above all, so that texts, shapes, pieces or photos pass **behind
them** (“behind the person”).

## How it works

1. **It is analyzed once.** `PrimeCut.Engine/Matting.cs` decodes the video with FFmpeg, runs each frame through MODNet
   (ONNX Runtime on the CPU) and blends each frame with its neighbors (`Reach`, 2 by default) so it does not flicker.
2. **It is refined with the real frame.** A guided filter (`MattePixels.cs`, idea by He, Sun and Tang) takes the cutout,
   which comes out at the model's size, to the video's resolution and fits it to the image's edges (hair, fingers, fabric).
3. **It is saved as a grayscale video** (one frame per frame of the original; white = person, black = background,
   grays = soft edges) next to the project. The clip stores which cutout it uses and the edge settings.
4. **Viewer and export do the same math** (`ui/src/model/cutout.ts`, `media/gl.ts`, `Renderer.cs`).
5. **The same video is analyzed only once**: the other clips that use it reuse the cutout.

From an agent: `primecut_quitar_fondo` (actions `estado`, `quitar`, `analizar`, `ponerFondo`, `ajustar`,
`descartar`) and, in `primecut_capas`, `detras: true` on the layer that must pass behind the person.

## What it weighs

| Piece | Size | License |
|---|---|---|
| `assets/modelos/modnet.onnx` (MODNet, fp16 weights) | 12.4 MB | Apache-2.0 |
| ONNX Runtime (`onnxruntime.dll`, win-x64) | 12.4 MB | MIT |

Origin, changes and licenses are in `assets/modelos/NOTICE.md`. No model with a GPL license is used (for example,
the Robust Video Matting weights are GPL-3.0).

## What was measured (4-core laptop, no GPU)

Test shot: `RealtorVideo/Person_walking_showing_property_….mp4` (720×1280, 24 fps, 10 s, 240 frames).

| Model detail | Time per frame | A 40 s video at 30 frames (1,200) |
|---|---|---|
| 192 (fast) | 169 ms | about 3.5 minutes |
| 256 | 276 ms | about 5.5 minutes |
| **352 (default)** | **401 ms** | **about 8 minutes** |

Measured over 2 s (48 frames) with the machine idle. With the machine busy, the same analysis took more than double
(996 ms per frame): it is best not to work on something heavy at the same time. The app does it in the background, with
a progress bar, and it can be canceled.

**Stability.** Difference between two consecutive frames of the shot's cutout: 1.74 out of 255 on average and 3.67 at the
peak (this includes the person's real movement). No isolated jumps, which would be flicker.

**Look.** Composited over flat green and over dark blue, with frames every 20 and up close: blond hair comes out soft and
with no hard cuts, hands and tablet clean. Remaining defects: a thin light glow around the head when the sky is very
bright (the “halo” setting is there to reduce it) and some fine noise at the edge of the trousers and at the feet.

## What it does not do

- It is a **portrait** model: it is designed for people. It has not been tested with objects, animals or groups.
- It has only been tested with two vertical clips of a single person; with other shots the result may vary.
- It does not replace a well-done chroma key with a green background.

## For whoever changes the model

Permissive licenses only (Apache-2.0, MIT, BSD). Bump `Matting.Version`, note origin and license in
`assets/modelos/NOTICE.md`, and compare it with real frames and with the stability measurement above.
