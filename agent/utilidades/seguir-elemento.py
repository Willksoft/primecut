#!/usr/bin/env python3
"""
Sigue un elemento de un video cuadro a cuadro: dónde está su centro y a qué escala, para escribir sus claves.

    python agent/utilidades/seguir-elemento.py VIDEO --referencia 204 --caja 92,370,330,420 --desde 128 --hasta 230 \
        [--paso 1] [--ancho 1280] [--radio 90] [--escalas 0.5,2.5] [--minimo 0.55] --salida attention.json

`VIDEO`: el video, o una carpeta con sus cuadros como `n0000.png` (el número es el del cuadro). `--referencia`: el cuadro
donde se ve bien el elemento; `--caja`: su recorte en ese cuadro como **x0,y0,x1,y1** (esquinas, no ancho y alto; en
píxeles, con el video escalado a `--ancho`).
Recorre de la referencia hacia atrás y hacia delante, buscando cerca de donde lo dejó (`--radio` píxeles) y a una escala
parecida (de un cuadro a otro cambia poco); en el primero busca en todo el cuadro y en todo el margen de `--escalas`.
Escribe [[cuadro, x, y, escala, parecido], ...]: el centro del elemento en píxeles, su escala respecto a la referencia y
cuánto se parece (de 0 a 1; por debajo de `--minimo` se da por perdido y va null). Con fondos que se mueven o elementos
que cambian (un texto que se escribe), elige como referencia el cuadro en que está completo y recorta solo lo que no cambia.
Hace falta Python con OpenCV (cv2) y numpy; para leer el video, FFmpeg.
"""
import argparse
import json
import os
import subprocess
import sys

import cv2
import numpy as np


def lector(origen, ancho):
    """Una función cuadro -> imagen gris (float32), de una carpeta de PNG o del video con FFmpeg (guarda lo leído)."""
    if os.path.isdir(origen):
        def leer(n):
            im = cv2.imread(os.path.join(origen, f'n{n:04d}.png'), cv2.IMREAD_GRAYSCALE)
            if im is None:
                return None
            if im.shape[1] != ancho:
                im = cv2.resize(im, (ancho, round(im.shape[0] * ancho / im.shape[1])), interpolation=cv2.INTER_AREA)
            return im.astype(np.float32)
        return leer
    sonda = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', origen], capture_output=True, text=True)
    w, h = (int(v) for v in sonda.stdout.strip().split(',')[:2])
    alto = round(h * ancho / w / 2) * 2
    hechos = {}

    def leer(n):
        if n not in hechos:
            run = subprocess.run(['ffmpeg', '-v', 'error', '-i', origen, '-vf', f"select='eq(n\\,{n})',scale={ancho}:{alto}:flags=area", '-vframes', '1', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True)
            if len(run.stdout) != ancho * alto:
                return None
            hechos[n] = np.frombuffer(run.stdout, np.uint8).reshape(alto, ancho).astype(np.float32)
        return hechos[n]
    return leer


def pico(mapa):
    """El máximo con medio píxel de precisión (parábola en x y en y)."""
    _, valor, _, (x, y) = cv2.minMaxLoc(mapa)
    dx = dy = 0.0
    if 0 < x < mapa.shape[1] - 1:
        a, b, c = mapa[y, x - 1], mapa[y, x], mapa[y, x + 1]
        dx = 0.5 * (a - c) / (a - 2 * b + c) if a - 2 * b + c != 0 else 0
    if 0 < y < mapa.shape[0] - 1:
        a, b, c = mapa[y - 1, x], mapa[y, x], mapa[y + 1, x]
        dy = 0.5 * (a - c) / (a - 2 * b + c) if a - 2 * b + c != 0 else 0
    return valor, x + dx, y + dy


def busca(im, plantilla, escalas, cerca, radio):
    """El mejor sitio (centro x, y), escala y parecido."""
    mejor = (-1, 0, 0, 1)
    for s in escalas:
        t = cv2.resize(plantilla, None, fx=s, fy=s, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_LINEAR)
        th, tw = t.shape
        if th < 4 or tw < 4 or th >= im.shape[0] or tw >= im.shape[1]:
            continue
        if cerca is None:
            x0, y0, zona = 0, 0, im
        else:
            cx, cy = cerca
            x0 = int(max(0, cx - tw / 2 - radio))
            y0 = int(max(0, cy - th / 2 - radio))
            x1 = int(min(im.shape[1], cx + tw / 2 + radio))
            y1 = int(min(im.shape[0], cy + th / 2 + radio))
            zona = im[y0:y1, x0:x1]
            if zona.shape[0] < th or zona.shape[1] < tw:
                continue
        if t.std() < 1e-3:
            continue
        valor, x, y = pico(cv2.matchTemplate(zona, t, cv2.TM_CCOEFF_NORMED))
        if valor > mejor[0]:
            mejor = (valor, x0 + x + (tw - 1) / 2, y0 + y + (th - 1) / 2, s)
    return mejor


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('video')
    p.add_argument('--referencia', type=int, required=True)
    p.add_argument('--caja', required=True, help='x0,y0,x1,y1 en la referencia')
    p.add_argument('--desde', type=int, required=True)
    p.add_argument('--hasta', type=int, required=True)
    p.add_argument('--paso', type=int, default=1)
    p.add_argument('--ancho', type=int, default=1280)
    p.add_argument('--radio', type=float, default=90)
    p.add_argument('--escalas', default='0.5,2.5')
    p.add_argument('--minimo', type=float, default=0.55)
    p.add_argument('--salida')
    a = p.parse_args()

    leer = lector(a.video, a.ancho)
    ref = leer(a.referencia)
    if ref is None:
        sys.exit(f'No pude leer el cuadro {a.referencia}.')
    x0, y0, x1, y1 = (int(round(float(v))) for v in a.caja.split(','))
    if x1 <= x0 or y1 <= y0:
        sys.exit(f'La caja es x0,y0,x1,y1 (dos esquinas): {a.caja} deja un recorte vacío. ¿Pusiste ancho y alto?')
    plantilla = ref[y0:y1, x0:x1].copy()
    smin, smax = (float(v) for v in a.escalas.split(','))
    todas = list(np.exp(np.linspace(np.log(smin), np.log(smax), 61)))
    resultado = {}
    for sentido in (-1, 1):
        cerca, escala = ((x0 + x1 - 1) / 2, (y0 + y1 - 1) / 2), 1.0
        n = a.referencia
        while (n >= a.desde if sentido < 0 else n <= a.hasta):
            im = leer(n)
            if im is None:
                break
            escalas = [escala * f for f in np.linspace(0.94, 1.06, 13)]
            valor, x, y, s = busca(im, plantilla, escalas, cerca, a.radio)
            if valor < a.minimo:
                # Perdido cerca: se busca en todo el cuadro y a todas las escalas.
                valor, x, y, s = busca(im, plantilla, todas, None, 0)
            if valor >= a.minimo:
                cerca, escala = (x, y), s
                resultado[n] = [n, round(float(x), 2), round(float(y), 2), round(float(s), 4), round(float(valor), 3)]
            else:
                resultado[n] = [n, None, None, None, round(float(valor), 3)]
            n += sentido * a.paso
    filas = [resultado[k] for k in sorted(resultado)]
    texto = json.dumps(filas)
    if a.salida:
        with open(a.salida, 'w', encoding='utf8') as f:
            f.write(texto)
    for fila in filas:
        print(*fila)


if __name__ == '__main__':
    main()
