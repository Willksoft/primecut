#!/usr/bin/env python3
"""
Identifica la tipografía de un texto de un video de referencia: la compara con candidatas de Google Fonts.

    python agent/utilidades/comparar-fuentes.py recorte.png "Luxury" --color "#e4babd" \
        --fuentes playfair-display dm-serif-display bodoni-moda poppins

`recorte.png`: el texto a tamaño real (saca el cuadro con `primecut_cuadros_video` o con ffmpeg y recórtalo; cuanto
más grande y menos fondo, mejor). `texto`: lo que dice, tal cual. `--color`: el color de las letras (si no, se deduce).
Por cada candidata prueba pesos e inclinaciones y dice cuánto se parece (0 a 1, **orientativo**: con un recorte ruidoso
no es decisivo); deja una hoja con la imagen, la máscara que dedujo y las mejores (`--salida`, por defecto `fuentes.png`). Hace falta Python con Pillow y numpy, e internet la primera vez (baja
las letras de https://github.com/google/fonts y las guarda en `--cache`).

Con `--instaladas` prueba también las letras .ttf/.otf/.ttc instaladas en Windows (todas o solo las que
contengan los nombres que se pasen). Es una ayuda, no una prueba: mira siempre la hoja. Con un recorte limpio, de una palabra entera y quieta, un parecido de 0,6 o más suele ser la misma tipografía. Si dos empatan, decide con el grosor del trazo y con los detalles (bolas en las «f», pies planos, «y» con cola).
Después comprueba en el proyecto con `primecut_comparar`. El id para la aplicación es `web:<familia>:latin:<pesos>:<Nombre>`.
"""
import argparse, io, json, os, re, sys, tempfile, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

API = 'https://api.github.com/repos/google/fonts/contents/ofl/'
RAW = 'https://raw.githubusercontent.com/google/fonts/main/ofl/'


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'primecut-fuentes'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def files_of(slug, cache):
    """Los .ttf de una familia (se guardan en la caché): [(nombre, ruta)]."""
    slug = slug.lower().replace('-', '').replace('_', '').replace(' ', '')  # las carpetas de Google Fonts no llevan guiones
    os.makedirs(cache, exist_ok=True)
    index = os.path.join(cache, slug + '.json')
    if os.path.exists(index):
        names = json.load(open(index))
    else:
        listing = json.loads(get(API + slug))
        names = [f['name'] for f in listing if f['name'].lower().endswith('.ttf')]
        json.dump(names, open(index, 'w'))
    out = []
    for name in names:
        path = os.path.join(cache, slug + '__' + re.sub(r'[^\w.\-\[\],]', '_', name))
        if not os.path.exists(path):
            from urllib.parse import quote
            open(path, 'wb').write(get(RAW + slug + '/' + quote(name)))
        out.append((name, path))
    return out


def font_variants(files, label=''):
    """Cada forma de una lista de archivos: (etiqueta, ruta, ejes o None, cursiva)."""
    result = []
    for path in files:
        name = os.path.basename(path)
        if not name.lower().endswith(('.ttf', '.otf', '.ttc')):
            continue
        try:
            font = ImageFont.truetype(path, 100)
        except OSError:
            continue
        italic = 'italic' in name.lower() or 'oblique' in name.lower()
        try:
            axes = font.get_variation_axes()
        except Exception:
            axes = None
        prefix = f'{label}: ' if label else ''
        if axes:
            weight = next((i for i, a in enumerate(axes) if a['name'] in (b'Weight', 'Weight')), None)
            if weight is None:
                result.append((prefix + name, path, None, italic))
                continue
            low, high = axes[weight]['minimum'], axes[weight]['maximum']
            for w in (300, 400, 500, 600, 700, 800, 900):
                if low <= w <= high:
                    values = [a['default'] for a in axes]
                    values[weight] = w
                    result.append((f'{prefix}{name} w{w}', path, values, italic))
        else:
            result.append((prefix + name, path, None, italic))
    return result


def local_variants(folder):
    """Las letras importadas a la biblioteca (.ttf, .otf y .ttc; Pillow no lee .woff)."""
    if not folder or not os.path.isdir(folder):
        return []
    return font_variants([os.path.join(folder, name) for name in sorted(os.listdir(folder))])


def installed_files(names):
    """Los archivos .ttf/.otf/.ttc instalados en Windows; con nombres, solo los que los contengan."""
    folders = [os.path.join(os.environ.get('WINDIR', 'C:\\Windows'), 'Fonts'),
               os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Microsoft', 'Windows', 'Fonts')]
    found = []
    for folder in folders:
        if not os.path.isdir(folder):
            continue
        for name in sorted(os.listdir(folder)):
            path = os.path.join(folder, name)
            if not os.path.isfile(path) or not name.lower().endswith(('.ttf', '.otf', '.ttc')):
                continue
            if names and not any(n.lower() in name.lower() for n in names):
                continue
            found.append(path)
    return found


def variants(slug, cache):
    """Cada forma que se puede probar: (etiqueta, ruta, ejes o None)."""
    result = []
    for name, path in files_of(slug, cache):
        try:
            font = ImageFont.truetype(path, 100)
        except OSError:
            continue
        italic = 'italic' in name.lower()
        try:
            axes = font.get_variation_axes()
        except Exception:
            axes = None
        if axes:
            weight = next((i for i, a in enumerate(axes) if a['name'] in (b'Weight', 'Weight')), None)
            if weight is None:
                result.append((name, path, None, italic))
                continue
            low, high = axes[weight]['minimum'], axes[weight]['maximum']
            for w in (300, 400, 500, 600, 700, 800, 900):
                if low <= w <= high:
                    values = [a['default'] for a in axes]
                    values[weight] = w
                    result.append((f'{name} w{w}', path, values, italic))
        else:
            result.append((name, path, None, italic))
    return result


def clean(mask):
    """Quita el ruido suelto (abre y cierra con un filtro de 3×3) y se queda con las manchas grandes."""
    img = Image.fromarray((mask * 255).astype(np.uint8))
    opened = img.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    # Una letra fina (trazos de 2 px) desaparece al abrir: entonces solo se cierra, o la máscara sale a trozos.
    if (np.asarray(opened) > 127).sum() < 0.65 * mask.sum():
        opened = img
    img = opened.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
    return np.asarray(img) > 127


def target_mask(image, color):
    """Qué píxeles de la imagen son letra: parecidos a `color` o, sin color, la clase menos frecuente tras Otsu."""
    # Un recorte pequeño se amplía antes: a tamaño real, el trazo de una letra fina mide uno o dos píxeles.
    if image.height < 160:
        k = int(np.ceil(160 / image.height))
        image = image.resize((image.width * k, image.height * k), Image.LANCZOS)
    rgb = np.asarray(image.convert('RGB')).astype(float)
    if color:
        c = np.array([int(color[i:i + 2], 16) for i in (1, 3, 5)], float)
        distance = np.sqrt(((rgb - c) ** 2).sum(2))
        return clean(distance < max(30.0, np.percentile(distance, 12)))
    gray = rgb @ np.array([0.299, 0.587, 0.114])
    hist, edges = np.histogram(gray, bins=64)
    total = hist.sum(); best, cut = -1, 0
    for i in range(1, 64):
        w0 = hist[:i].sum() / total; w1 = 1 - w0
        if w0 == 0 or w1 == 0:
            continue
        m0 = (hist[:i] * edges[:i]).sum() / max(hist[:i].sum(), 1); m1 = (hist[i:] * edges[i:-1]).sum() / max(hist[i:].sum(), 1)
        score = w0 * w1 * (m0 - m1) ** 2
        if score > best:
            best, cut = score, edges[i]
    dark = gray < cut
    return clean(dark if dark.mean() < 0.5 else ~dark)


def normalize(mask, height=64):
    """La caja de las letras, a una altura fija y conservando la proporción (el ancho distingue las tipografías)."""
    ys, xs = np.where(mask)
    if len(ys) < 20:
        return None
    box = mask[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    width = max(8, int(round(box.shape[1] * height / box.shape[0])))
    img = Image.fromarray((box * 255).astype(np.uint8)).resize((width, height), Image.BILINEAR)
    return np.asarray(img) > 127


def candidate_mask(path, axes, text, slant, size=220):
    font = ImageFont.truetype(path, size)
    if axes:
        font.set_variation_by_axes(axes)
    canvas = Image.new('L', (size * (len(text) + 2), size * 2), 0)
    ImageDraw.Draw(canvas).text((size // 2, size // 3), text, font=font, fill=255)
    box = canvas.getbbox()
    if not box:
        return None
    glyphs = canvas.crop(box)
    if slant:
        w, h = glyphs.size
        glyphs = glyphs.transform((int(w + h * abs(slant)), h), Image.AFFINE, (1, slant, -h * slant if slant > 0 else 0, 0, 1, 0), Image.BICUBIC)
    return np.asarray(glyphs) > 127


def stem_ratio(path, axes, size=400):
    """Grosor del trazo de la «I» entre su altura: sirve para decidir el peso (en el ejemplo se mide igual sobre la «I», «l» o «E»)."""
    font = ImageFont.truetype(path, size)
    if axes:
        font.set_variation_by_axes(axes)
    canvas = Image.new('L', (size * 2, size * 2), 0)
    ImageDraw.Draw(canvas).text((size // 2, size // 4), 'I', font=font, fill=255)
    box = canvas.getbbox()
    if not box:
        return 0.0
    y = (box[1] + box[3]) // 2
    xs = [x for x in range(box[0], box[2]) if canvas.getpixel((x, y)) > 128]
    return (xs[-1] - xs[0] + 1) / (box[3] - box[1]) if xs else 0.0


def similarity(a, b):
    """Parecido (0 a 1) de dos formas del mismo alto: se prueban pequeños desajustes de ancho y de posición."""
    best = 0.0
    for stretch in (0.92, 0.96, 1.0, 1.04, 1.08):
        w = max(8, int(round(b.shape[1] * stretch)))
        c = np.asarray(Image.fromarray((b * 255).astype(np.uint8)).resize((w, b.shape[0]), Image.BILINEAR)) > 127
        width = max(a.shape[1], c.shape[1])
        pa = np.zeros((a.shape[0], width), bool); pc = np.zeros_like(pa)
        pa[:, :a.shape[1]] = a; pc[:, :c.shape[1]] = c
        best = max(best, float((pa & pc).sum() / max((pa | pc).sum(), 1)))
    return best


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    p = argparse.ArgumentParser(description='Identifica una tipografía comparándola con Google Fonts.')
    p.add_argument('imagen'); p.add_argument('texto')
    p.add_argument('--fuentes', nargs='+', default=[], help='familias de Google Fonts (playfair-display o playfairdisplay: se acepta con o sin guiones)')
    p.add_argument('--letras', default=os.path.join(os.path.expanduser('~'), 'Documents', 'Prime Cut Pro', 'Biblioteca propia', 'Letras'), help='carpeta de letras importadas (.ttf/.otf)')
    p.add_argument('--instaladas', nargs='*', default=None, metavar='NOMBRE', help='busca también entre las instaladas; con nombres, solo las que los contengan')
    p.add_argument('--color', help='color de las letras, p. ej. #e4babd')
    p.add_argument('--salida', default='fuentes.png'); p.add_argument('--cuantas', type=int, default=8)
    p.add_argument('--cache', default=os.path.join(tempfile.gettempdir(), 'primecut-fuentes'))
    p.add_argument('--inclinaciones', nargs='+', type=float, default=[0, 0.1, 0.2, 0.3], help='cuánto se inclina el recto (0 a 0,3)')
    a = p.parse_args()

    image = Image.open(a.imagen)
    target = normalize(target_mask(image, a.color))
    if target is None:
        sys.exit('No encuentro letras en la imagen: pasa --color con el color de las letras o un recorte más ajustado.')
    results = []
    candidates = [(slug, a.cache) for slug in a.fuentes]
    def add(family, forms):
        for label, path, axes, italic in forms:
            for slant in ([0] if italic else a.inclinaciones):
                try:
                    mask = candidate_mask(path, axes, a.texto, slant)
                except Exception:
                    continue
                norm = normalize(mask) if mask is not None else None
                if norm is not None:
                    results.append((similarity(target, norm), family, label, slant, mask, path, axes))
    add('mis letras', local_variants(a.letras))
    if a.instaladas is not None:
        add('instalada', font_variants(installed_files(a.instaladas), 'instalada'))
    for slug, cache in candidates:
        try:
            forms = variants(slug, cache)
        except Exception as e:
            print(f'{slug}: no se pudo bajar ({e})', file=sys.stderr)
            continue
        add(slug, forms)
    results.sort(key=lambda r: -r[0])
    if not results:
        sys.exit('Ninguna candidata se pudo dibujar.')
    print('parecido  familia · forma · inclinación')
    print('(el grosor es el del trazo de la «I» entre su altura; mídelo igual en el ejemplo para decidir el peso)')
    for s, slug, label, slant, _, path, axes in results[:a.cuantas]:
        print(f'{s:6.3f}  {slug} · {label} · inclinación {slant:g} · grosor {stem_ratio(path, axes):.3f}')

    # hoja: la imagen arriba y las mejores debajo
    rows = results[:a.cuantas]
    width = 900
    sheet = Image.new('RGB', (width, 130 * (len(rows) + 1)), (255, 255, 255))
    ref = image.convert('RGB'); ref.thumbnail((width - 20, 60)); sheet.paste(ref, (10, 2))
    mk = Image.fromarray(((~target) * 255).astype(np.uint8)).convert('RGB'); mk.thumbnail((width - 20, 60)); sheet.paste(mk, (10, 66))
    d = ImageDraw.Draw(sheet)
    for i, (s, slug, label, slant, mask, _, _) in enumerate(rows, 1):
        img = Image.fromarray(((~mask) * 255).astype(np.uint8)).convert('RGB'); img.thumbnail((width - 260, 110))
        sheet.paste(img, (10, 130 * i + 10))
        d.text((width - 240, 130 * i + 30), f'{s:.3f}', fill=(0, 0, 0)); d.text((width - 240, 130 * i + 50), f'{slug}\n{label}\ninclinación {slant:g}', fill=(0, 0, 0))
    sheet.save(a.salida)
    print('hoja:', os.path.abspath(a.salida))


if __name__ == '__main__':
    main()
