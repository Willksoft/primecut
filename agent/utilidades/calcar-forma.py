#!/usr/bin/env python3
"""
Calca una forma grande y borrosa de un cuadro del video (una palabra gigante desenfocada de fondo, una mancha, un
logotipo difuminado) como capa «free» editable, y dice con qué desenfoque y qué fuerza de arriba abajo se ve.

    python agent/utilidades/calcar-forma.py CUADRO.png [--oscura | --clara] [--quitar x0,y0,x1,y1 ...] \
        [--color "#000000"] [--nombre "Fondo: day"] > forma.capa.json

Para qué: hay fondos con letras enormes y muy desenfocadas que ninguna tipografía conocida encaja del todo (cambia la
inclinación, el tamaño o el corte). Calcarlas da la forma exacta en su sitio, como una capa de formas normal (se mueve,
se escala, se colorea y se desenfoca); no es un recorte del video: es un dibujo vectorial de su silueta.

Cómo: se borra lo que tapa la forma (textos y cosas pequeñas y oscuras, más las cajas de `--quitar`), se calcula el
fondo sin la forma (lo más claro, o lo más oscuro con `--clara`, de cada zona grande), y cada píxel se compara con lo
más marcado de su alrededor: así se recoge la forma entera aunque sea más fuerte arriba que abajo. El contorno se
simplifica (±1,2 píxeles) y va con «huecos» (los ojos de las letras).

Escribe la capa en JSON (caja = el cuadro entero: ancho W/H, alto 1, centro 0,5 0,5). En la salida de errores dice el
desenfoque que mejor la reproduce (`propiedades.desenfoque`, en altos del cuadro a 1080 de alto) y la fuerza por franjas
de altura: para ponerla con un degradado («relleno: degradado», ángulo 90: `color` arriba, `color3` en medio y
`color2` abajo, con transparencia en hexadecimal de 8 cifras). Hace falta Python con OpenCV (cv2), numpy, scipy y Pillow.
"""
import argparse
import json
import sys

import cv2
import numpy as np
from PIL import Image
from scipy.optimize import minimize_scalar


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('cuadro')
    tono = p.add_mutually_exclusive_group()
    tono.add_argument('--oscura', action='store_true', help='forma más oscura que el fondo (por defecto)')
    tono.add_argument('--clara', action='store_true', help='forma más clara que el fondo')
    p.add_argument('--quitar', nargs='*', default=[], help='cajas x0,y0,x1,y1 (píxeles del cuadro) que no son la forma')
    p.add_argument('--borde', type=int, default=12, help='píxeles del borde del cuadro que no se miran')
    p.add_argument('--minimo', type=float, default=2500, help='área mínima de cada trozo (píxeles)')
    p.add_argument('--color', default='#000000')
    p.add_argument('--nombre', default='Forma calcada')
    a = p.parse_args()

    img = np.asarray(Image.open(a.cuadro).convert('L')).astype(np.float32)
    H, W = img.shape
    if a.clara:
        img = 255 - img
    # Lo que tapa la forma: lo pequeño y muy marcado (textos, cruces) y las cajas pedidas.
    tapa = cv2.dilate((img < np.percentile(img, 50) - 60).astype(np.uint8), np.ones((9, 9), np.uint8))
    b = a.borde
    tapa[:b, :] = 1
    tapa[-b:, :] = 1
    tapa[:, :b] = 1
    tapa[:, -b:] = 1
    for caja in a.quitar:
        x0, y0, x1, y1 = (int(round(float(v))) for v in caja.split(','))
        tapa[max(0, y0):y1, max(0, x0):x1] = 1
    limpia = cv2.inpaint(np.clip(img, 0, 255).astype(np.uint8), tapa, 15, cv2.INPAINT_TELEA).astype(np.float32)
    fondo = cv2.GaussianBlur(cv2.dilate(limpia, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (151, 151))), (0, 0), 40)
    D = np.clip(fondo - limpia, 0, None)
    # Cada sitio contra lo más marcado de su alrededor: la forma entera aunque su fuerza cambie de arriba abajo.
    envolvente = cv2.GaussianBlur(cv2.dilate(D, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (121, 121))), (0, 0), 30)
    nucleo = float(np.percentile(D, 97))
    m = ((cv2.GaussianBlur(D / np.maximum(envolvente, 6), (0, 0), 1.0) > 0.5) & (D > 0.25 * nucleo)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    trozos, _ = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    contornos = []
    for c in trozos:
        if cv2.contourArea(c) < a.minimo:
            continue
        puntos = cv2.approxPolyDP(c, 1.2, True)[:, 0, :]
        contornos.append({'puntos': [[round(float(x) / W - 0.5, 5), round(float(y) / H - 0.5, 5)] for x, y in puntos]})
    if not contornos:
        sys.exit('No encontré ninguna forma (prueba con --clara, quita menos o baja --minimo).')

    # El desenfoque que mejor la reproduce y su fuerza por franjas de altura.
    mm = m.astype(np.float32)
    libre = tapa == 0

    def error(sigma):
        bl = cv2.GaussianBlur(mm, (0, 0), sigma)
        k = float((bl * D)[libre].sum() / ((bl * bl)[libre].sum() + 1e-6))
        return float(((D - k * bl)[libre] ** 2).mean())

    sigma = float(minimize_scalar(error, bounds=(1, 40), method='bounded').x)
    bl = cv2.GaussianBlur(mm, (0, 0), sigma)
    print(f'Forma: {len(contornos)} trozos, {sum(len(c["puntos"]) for c in contornos)} puntos.', file=sys.stderr)
    print(f'Desenfoque: propiedades.desenfoque ~ {sigma / H:.4f}.', file=sys.stderr)
    for y0 in range(0, H, H // 6):
        franja = slice(y0, y0 + H // 6)
        ok = libre[franja]
        k = float((bl[franja] * D[franja])[ok].sum() / ((bl[franja] ** 2)[ok].sum() + 1e-6))
        print(f'  filas {y0:4d}-{min(H, y0 + H // 6):4d}: {k:5.1f} niveles de 255 (opacidad ~ {k / 255:.3f})', file=sys.stderr)
    capa = {
        'tipo': 'forma', 'nombre': a.nombre, 'forma': 'free', 'contornos': contornos, 'huecos': True,
        'ancho': round(W / H, 5), 'alto': 1, 'x': 0.5, 'y': 0.5, 'color': a.color,
    }
    json.dump(capa, sys.stdout, ensure_ascii=False)


if __name__ == '__main__':
    main()
