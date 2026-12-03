"""
Genera el icono de la aplicación a partir de assets/logo.svg: el logo sobre una
ficha negra redondeada, en blanco. Requiere Pillow. El SVG solo usa M, L, A y Z.
"""
import math
import re
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SVG = (ROOT / 'assets' / 'logo.svg').read_text(encoding='utf-8')
SIZE = 1024
SMOOTH = 3  # se dibuja más grande y se reduce para suavizar los bordes


def arc(start, rx, ry, rotation, large, sweep, end, steps=40):
    """Puntos de un arco SVG (conversión de extremos a centro de la especificación)."""
    (x1, y1), (x2, y2) = start, end
    phi = math.radians(rotation)
    cos, sin = math.cos(phi), math.sin(phi)
    dx, dy = (x1 - x2) / 2, (y1 - y2) / 2
    px, py = cos * dx + sin * dy, -sin * dx + cos * dy
    scale = px * px / (rx * rx) + py * py / (ry * ry)
    if scale > 1:
        rx, ry = rx * math.sqrt(scale), ry * math.sqrt(scale)
    number = rx * rx * ry * ry - rx * rx * py * py - ry * ry * px * px
    factor = math.sqrt(max(0, number / (rx * rx * py * py + ry * ry * px * px)))
    if large == sweep:
        factor = -factor
    cxp, cyp = factor * rx * py / ry, -factor * ry * px / rx
    cx = cos * cxp - sin * cyp + (x1 + x2) / 2
    cy = sin * cxp + cos * cyp + (y1 + y2) / 2
    first = math.atan2((py - cyp) / ry, (px - cxp) / rx)
    delta = math.atan2((-py - cyp) / ry, (-px - cxp) / rx) - first
    if sweep and delta < 0:
        delta += 2 * math.pi
    if not sweep and delta > 0:
        delta -= 2 * math.pi
    for i in range(1, steps + 1):
        angle = first + delta * i / steps
        yield (cx + rx * math.cos(angle) * cos - ry * math.sin(angle) * sin,
               cy + rx * math.cos(angle) * sin + ry * math.sin(angle) * cos)


def outline(data):
    tokens = re.findall(r'[MLAZ]|-?\d+(?:\.\d+)?', data)
    points, i, command = [], 0, ''
    while i < len(tokens):
        if tokens[i] in 'MLAZ':
            command = tokens[i]
            i += 1
        if command == 'Z':
            break
        if command in 'ML':
            points.append((float(tokens[i]), float(tokens[i + 1])))
            i += 2
        else:
            rx, ry, rotation, large, sweep, x, y = map(float, tokens[i:i + 7])
            points.extend(arc(points[-1], rx, ry, rotation, large == 1, sweep == 1, (x, y)))
            i += 7
    return points


width, height = map(float, re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', SVG).groups())
shape = outline(re.search(r'<path d="([^"]+)"', SVG).group(1))

big = SIZE * SMOOTH
image = Image.new('RGBA', (big, big), (0, 0, 0, 0))

tile = Image.new('RGBA', (big, big), (0, 0, 0, 255))
mask = Image.new('L', (big, big), 0)
margin = 40 * SMOOTH
ImageDraw.Draw(mask).rounded_rectangle([margin, margin, big - margin, big - margin], radius=230 * SMOOTH, fill=255)
image.paste(tile, (0, 0), mask)

scale = big * 0.66 / max(width, height)
offset_x, offset_y = (big - width * scale) / 2, (big - height * scale) / 2
ImageDraw.Draw(image).polygon([(offset_x + x * scale, offset_y + y * scale) for x, y in shape], fill=(255, 255, 255, 255))

image = image.resize((SIZE, SIZE), Image.LANCZOS)
target = ROOT / 'src' / 'PrimeCut.App' / 'PrimeCut.ico'
image.save(target, sizes=[(s, s) for s in (16, 20, 24, 32, 40, 48, 64, 128, 256)])
image.resize((256, 256), Image.LANCZOS).save(ROOT / 'assets' / 'icono.png')
print(target)
