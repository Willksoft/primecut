#!/usr/bin/env python3
"""
Convierte un texto en una forma libre con el contorno de sus letras: para las letras GIGANTES que no caben en el cuadro.

    python agent/utilidades/texto-a-forma.py --fuente RUTA.ttf --texto "Every" --tam 1576 --izquierda -301.7 --base 1007.5 \
        --cuadro 1920x1080 --color "#dfdfdf" --nombre "Every: letras" --solo-visible > every.capa.json

Por qué: la aplicación nunca deja que un bloque de texto se salga del cuadro (lo empuja dentro y lo parte a 0,9 del
ancho), y un texto dibujado pequeño y agrandado con «escala» se ve borroso. Una palabra de 1500 píxeles que solo asoma
a medias («Eve» de «Every») se hace así: una forma «free» con un contorno por trazo de cada letra (con sus curvas como
tiradores) y «huecos» para los ojos de la «e» o la «o». Se mueve, se escala y se colorea como cualquier forma.

`--fuente`: el archivo .ttf/.otf; si es variable, el peso detrás de una arroba (`Inter[wght].ttf@300`).
`--tam`: el tamaño de la letra en píxeles del cuadro (el «em», como en Pillow o CSS). `--izquierda` y `--base`: dónde
empieza la palabra y su línea base, en píxeles del cuadro (`--cuadro`, 1920x1080 si no se dice). Las medidas salen de
ajustar la palabra al cuadro del video (con Pillow: `ImageDraw.text((izquierda, base), texto, font, anchor='ls')`).
`--solo-visible` deja fuera las letras que caen enteras fuera del cuadro. Escribe la capa en JSON (para `capas`).
Hace falta Python con fontTools y Pillow.
"""
import argparse
import json
import sys

from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from PIL import ImageFont


class Contornos(BasePen):
    """Recoge cada trazo como puntos y tiradores (las curvas cuadráticas las pasa a cúbicas BasePen)."""

    def __init__(self, glyphset, transforma):
        super().__init__(glyphset)
        self.t = transforma
        self.trazos = []
        self.actual = None

    def _moveTo(self, p):
        self.actual = {'puntos': [self.t(p)], 'entra': [None], 'sale': [None]}

    def _lineTo(self, p):
        self.actual['puntos'].append(self.t(p))
        self.actual['entra'].append(None)
        self.actual['sale'].append(None)

    def _curveToOne(self, c1, c2, p):
        a = self.actual['puntos'][-1]
        (x1, y1), (x2, y2), b = self.t(c1), self.t(c2), self.t(p)
        self.actual['sale'][-1] = (x1 - a[0], y1 - a[1])
        self.actual['puntos'].append(b)
        self.actual['entra'].append((x2 - b[0], y2 - b[1]))
        self.actual['sale'].append(None)

    def _closePath(self):
        c = self.actual
        # El último punto suele repetir el primero: se juntan (su tirador de entrada pasa al primero).
        if len(c['puntos']) > 1 and abs(c['puntos'][-1][0] - c['puntos'][0][0]) < 1e-6 and abs(c['puntos'][-1][1] - c['puntos'][0][1]) < 1e-6:
            c['entra'][0] = c['entra'][-1]
            for k in ('puntos', 'entra', 'sale'):
                c[k].pop()
        if len(c['puntos']) > 2:
            self.trazos.append(c)
        self.actual = None

    _endPath = _closePath


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--fuente', required=True)
    p.add_argument('--texto', required=True)
    p.add_argument('--tam', type=float, required=True)
    p.add_argument('--izquierda', type=float, required=True)
    p.add_argument('--base', type=float, required=True)
    p.add_argument('--cuadro', default='1920x1080')
    p.add_argument('--color', default='#ffffff')
    p.add_argument('--nombre', default='Letras')
    p.add_argument('--solo-visible', action='store_true')
    a = p.parse_args()

    W, H = (float(v) for v in a.cuadro.lower().split('x'))
    ruta, _, peso = a.fuente.partition('@')
    fuente = TTFont(ruta)
    if peso and 'fvar' in fuente:
        from fontTools.varLib.instancer import instantiateVariableFont

        fuente = instantiateVariableFont(fuente, {'wght': float(peso)})
    escala = a.tam / fuente['head'].unitsPerEm
    glifos = fuente.getGlyphSet()
    cmap = fuente.getBestCmap()
    # Dónde empieza cada letra: lo mide Pillow con el mismo archivo (con su interletrado), igual que al ajustar.
    pil = ImageFont.truetype(ruta, max(8, int(round(a.tam))))
    if peso:
        try:
            pil.set_variation_by_axes([float(peso)])
        except OSError as error:
            print(f'Aviso: Pillow no pudo poner el peso {peso} ({error}); las distancias pueden variar un poco.', file=sys.stderr)

    trazos = []
    for i, letra in enumerate(a.texto):
        if letra.isspace() or ord(letra) not in cmap:
            continue
        x0 = a.izquierda + pil.getlength(a.texto[:i]) * (a.tam / round(a.tam))
        nombre = cmap[ord(letra)]
        ancho_letra = glifos[nombre].width * escala
        if a.solo_visible and (x0 + ancho_letra < 0 or x0 > W):
            continue
        pen = Contornos(glifos, lambda q, x0=x0: (x0 + q[0] * escala, a.base - q[1] * escala))
        glifos[nombre].draw(pen)
        trazos += pen.trazos
    if not trazos:
        sys.exit('No quedó ninguna letra (¿todas fuera del cuadro?).')

    # La caja: todos los puntos y tiradores; los puntos van de -0,5 a 0,5 de ella.
    xs, ys = [], []
    for t in trazos:
        for (x, y), e, s in zip(t['puntos'], t['entra'], t['sale']):
            xs += [x] + [x + h[0] for h in (e, s) if h]
            ys += [y] + [y + h[1] for h in (e, s) if h]
    izq, der, arr, aba = min(xs), max(xs), min(ys), max(ys)
    bw, bh = der - izq, aba - arr
    cx, cy = (izq + der) / 2, (arr + aba) / 2
    r = lambda v: round(v, 5)
    contornos = []
    for t in trazos:
        puntos = [[r((x - cx) / bw), r((y - cy) / bh)] for x, y in t['puntos']]
        tiradores = []
        for e, s in zip(t['entra'], t['sale']):
            if not e and not s:
                tiradores.append(None)
            else:
                e, s = e or (0, 0), s or (0, 0)
                tiradores.append([r(e[0] / bw), r(e[1] / bh), r(s[0] / bw), r(s[1] / bh)])
        contornos.append({'puntos': puntos, **({'tiradores': tiradores} if any(tiradores) else {})})
    capa = {
        'tipo': 'forma', 'nombre': a.nombre, 'forma': 'free', 'contornos': contornos, 'huecos': True,
        'ancho': r(bw / H), 'alto': r(bh / H), 'x': r(cx / W), 'y': r(cy / H), 'color': a.color,
    }
    json.dump(capa, sys.stdout, ensure_ascii=False)


if __name__ == '__main__':
    main()
