# Iconos del paquete MSIX a partir del icono de la app (256x256 con transparencia).
import sys
from pathlib import Path
from PIL import Image

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
icon = Image.open(src).convert('RGBA')


def square(size, margin=0.0):
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    inner = round(size * (1 - 2 * margin))
    canvas.alpha_composite(icon.resize((inner, inner), Image.LANCZOS), ((size - inner) // 2, (size - inner) // 2))
    return canvas


def wide(w, h):
    canvas = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    inner = round(h * 0.7)
    canvas.alpha_composite(icon.resize((inner, inner), Image.LANCZOS), ((w - inner) // 2, (h - inner) // 2))
    return canvas


for scale in (100, 200):
    k = scale / 100
    square(round(150 * k), 0.12).save(out / f'Square150x150Logo.scale-{scale}.png')
    square(round(44 * k)).save(out / f'Square44x44Logo.scale-{scale}.png')
    square(round(50 * k)).save(out / f'StoreLogo.scale-{scale}.png')
    wide(round(310 * k), round(150 * k)).save(out / f'Wide310x150Logo.scale-{scale}.png')
for t in (16, 24, 32, 48, 256):
    square(t).save(out / f'Square44x44Logo.targetsize-{t}.png')
    square(t).save(out / f'Square44x44Logo.targetsize-{t}_altform-unplated.png')
print('ok', len(list(out.iterdir())))
