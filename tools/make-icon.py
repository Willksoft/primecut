"""
Genera el icono de la aplicación a partir de assets/logo.svg (el isotipo de seis pétalos, el mismo de la web y de
ui/src/marca.ts): el logo en blanco sobre una ficha negra redondeada, en las proporciones del icono de la web (el
isotipo ocupa el 59 % del alto de la ficha, centrado). Requiere Pillow. El SVG solo usa M, L, Q, A y Z, y puede
tener varios trozos (cada pétalo es uno).
"""
import math
import re
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SVG = (ROOT / 'assets' / 'logo.svg').read_text(encoding='utf-8')
SIZE = 1024
SMOOTH = 3  # se dibuja más grande y se reduce para suavizar los bordes
MARGIN = 40  # aire alrededor de la ficha, sobre 1024
RADIUS = 0.21  # esquinas de la ficha, en proporción a su lado
HEIGHT = 0.589  # alto del isotipo, en proporción a la ficha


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


def quad(start, control, end, steps=24):
    """Puntos de una curva cuadrática (Q)."""
    (x0, y0), (cx, cy), (x1, y1) = start, control, end
    for i in range(1, steps + 1):
        t = i / steps
        yield ((1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1,
               (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1)


def outlines(data):
    """Cada trozo del trazo (de M a Z) como una lista de puntos."""
    tokens = re.findall(r'[MLQAZ]|-?\d+(?:\.\d+)?', data)
    shapes, points, i, command = [], [], 0, ''
    while i < len(tokens):
        if tokens[i] in 'MLQAZ':
            command = tokens[i]
            i += 1
        if command == 'Z':
            if points:
                shapes.append(points)
            points = []
            command = ''
            continue
        if command == '':
            i += 1  # un número sin orden delante: no dibuja nada
            continue
        if command == 'M':
            if points:
                shapes.append(points)
            points = [(float(tokens[i]), float(tokens[i + 1]))]
            i += 2
            command = 'L'  # unas coordenadas sueltas después de M son líneas
        elif command == 'L':
            points.append((float(tokens[i]), float(tokens[i + 1])))
            i += 2
        elif command == 'Q':
            control = (float(tokens[i]), float(tokens[i + 1]))
            end = (float(tokens[i + 2]), float(tokens[i + 3]))
            points.extend(quad(points[-1], control, end))
            i += 4
        else:
            rx, ry, rotation, large, sweep, x, y = map(float, tokens[i:i + 7])
            points.extend(arc(points[-1], rx, ry, rotation, large == 1, sweep == 1, (x, y)))
            i += 7
    if points:
        shapes.append(points)
    return shapes


shapes = outlines(re.search(r'<path[^>]*\sd="([^"]+)"', SVG).group(1))
xs = [x for shape in shapes for x, _ in shape]
ys = [y for shape in shapes for _, y in shape]
left, top, right, bottom = min(xs), min(ys), max(xs), max(ys)

big = SIZE * SMOOTH
image = Image.new('RGBA', (big, big), (0, 0, 0, 0))

tile = Image.new('RGBA', (big, big), (0, 0, 0, 255))
mask = Image.new('L', (big, big), 0)
margin = MARGIN * SMOOTH
side = big - 2 * margin
ImageDraw.Draw(mask).rounded_rectangle([margin, margin, big - margin, big - margin], radius=round(side * RADIUS), fill=255)
image.paste(tile, (0, 0), mask)

scale = side * HEIGHT / (bottom - top)
offset_x = big / 2 - (left + right) / 2 * scale
offset_y = big / 2 - (top + bottom) / 2 * scale
draw = ImageDraw.Draw(image)
for shape in shapes:
    draw.polygon([(offset_x + x * scale, offset_y + y * scale) for x, y in shape], fill=(255, 255, 255, 255))

image = image.resize((SIZE, SIZE), Image.LANCZOS)
target = ROOT / 'src' / 'PrimeCut.App' / 'PrimeCut.ico'
image.save(target, sizes=[(s, s) for s in (16, 20, 24, 32, 40, 48, 64, 128, 256)])
image.resize((256, 256), Image.LANCZOS).save(ROOT / 'assets' / 'icono.png')
print(target)
