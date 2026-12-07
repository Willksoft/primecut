#!/usr/bin/env python3
"""
Ajusta un tramo de claves con curva propia («bezier») a un movimiento medido cuadro a cuadro.

    python agent/utilidades/ajustar-curva.py "2:952 3:940 4:930 5:924 6:919 8:911 12:903 20:894 24:894" --fps 60

Cada muestra es «cuadro:valor» (el cuadro n se ve en n/fps; valen decimales). El valor puede ser cualquier cosa medida
en una sola dimensión: la y de la tinta de un texto, el ancho de una forma, una opacidad, un radio. Devuelve:

- `desde` y `hasta`: el segundo de la clave de salida y el de la llegada (y su cuadro con decimales);
- `inicio` y `fin`: el valor en cada una;
- `bezier`: [x1, y1, x2, y2] para la clave de salida (`"bezier": [...]` en `claves`, o el tercer número en `animar`);
- `error`: medio y máximo, en las unidades del valor, y los cuadros que más se apartan.

Lo que se conozca se fija y no se ajusta: `--desde 1.5` (cuadro con decimales en que empieza; si la capa aparece ya
movida, déjalo libre), `--hasta`, `--inicio`, `--fin`. Con `--inicio`/`--fin` en la unidad de la capa (fracción del alto,
por ejemplo) sale todo en esa unidad. Un movimiento que se pasa y vuelve (rebote) admite y1/y2 fuera de 0..1.

Si el error máximo pasa de un par de píxeles, el gesto no es un solo tramo: pártelo en dos (mira dónde está el peor
cuadro) y ajusta cada mitad con `--desde`/`--hasta` donde se cruzan. Necesita numpy y scipy.
"""
import argparse
import json
import sys

import numpy as np
from scipy.optimize import least_squares

ap = argparse.ArgumentParser(description='Ajusta una clave con curva «bezier» a muestras «cuadro:valor».')
ap.add_argument('muestras', help='«cuadro:valor» separados por espacios o comas, o la ruta de un JSON {cuadro: valor}')
ap.add_argument('--fps', type=float, default=60)
ap.add_argument('--desde', type=float, help='cuadro (con decimales) de la clave de salida, si se sabe')
ap.add_argument('--hasta', type=float, help='cuadro de la clave de llegada, si se sabe')
ap.add_argument('--inicio', type=float, help='valor en la clave de salida, si se sabe')
ap.add_argument('--fin', type=float, help='valor en la clave de llegada, si se sabe')
a = ap.parse_args()

if a.muestras.endswith('.json'):
    datos = sorted((float(k), float(v)) for k, v in json.load(open(a.muestras, encoding='utf-8')).items())
else:
    datos = sorted(tuple(float(x) for x in par.split(':')) for par in a.muestras.replace(',', ' ').split())
if len(datos) < 3:
    sys.exit('Hacen falta al menos tres muestras «cuadro:valor».')
n = np.array([d[0] for d in datos])
v = np.array([d[1] for d in datos])


def curva(x1, y1, x2, y2, p):
    """La curva de dos tiradores (como en CSS y en las claves de la aplicación): avance en el tiempo → avance del valor."""
    p = np.clip(p, 0, 1)
    lo, hi = np.zeros_like(p), np.ones_like(p)
    at = lambda q, r, t: 3 * q * t * (1 - t) ** 2 + 3 * r * t * t * (1 - t) + t ** 3
    for _ in range(48):
        mid = (lo + hi) / 2
        menor = at(x1, x2, mid) < p
        lo, hi = np.where(menor, mid, lo), np.where(menor, hi, mid)
    return at(y1, y2, (lo + hi) / 2)


fijos = {'desde': a.desde, 'hasta': a.hasta, 'inicio': a.inicio, 'fin': a.fin}
libres = [k for k in ('desde', 'hasta', 'inicio', 'fin') if fijos[k] is None]


def partes(x):
    q = dict(fijos)
    for k, val in zip(libres, x[:len(libres)]):
        q[k] = val
    return q, x[len(libres):]


def modelo(x, cuadros):
    q, (x1, y1, x2, y2) = partes(x)
    p = (cuadros - q['desde']) / max(q['hasta'] - q['desde'], 1e-6)
    return q['inicio'] + (q['fin'] - q['inicio']) * curva(x1, y1, x2, y2, p)


def resto(x):
    return modelo(x, n) - v


# Arranques: el tramo cubre las muestras que cambian; el valor, las de los extremos.
cambia = np.nonzero(np.abs(np.diff(v)) > 1e-9)[0]
d0 = n[cambia[0]] - 0.5 if len(cambia) else n[0]
h0 = n[cambia[-1] + 1] if len(cambia) else n[-1]
semilla = {'desde': d0, 'hasta': h0, 'inicio': v[0], 'fin': v[-1]}
lo = {'desde': n[0] - 30, 'hasta': n[0], 'inicio': -np.inf, 'fin': -np.inf}
hi = {'desde': n[-1], 'hasta': n[-1] + 60, 'inicio': np.inf, 'fin': np.inf}
mejor = None
for x1 in (0.05, 0.2, 0.4, 0.6):
    for y1 in (0.3, 0.8, 1.2):
        for x2 in (0.2, 0.5, 0.85):
            x0 = [semilla[k] for k in libres] + [x1, y1, x2, 1.0]
            lim_lo = [lo[k] for k in libres] + [0, -1, 0, -1]
            lim_hi = [hi[k] for k in libres] + [1, 3, 1, 3]
            x0 = np.clip(x0, np.array(lim_lo) + 1e-6, np.array(lim_hi) - 1e-6)
            try:
                r = least_squares(resto, x0, bounds=(lim_lo, lim_hi))
            except ValueError:
                continue  # arranque fuera de los límites que ponen los fijos: se prueba el siguiente
            if mejor is None or r.cost < mejor.cost:
                mejor = r
q, tiradores = partes(mejor.x)
error = resto(mejor.x)
peores = np.argsort(-np.abs(error))[:5]
r4 = lambda x: round(float(x), 4)
salida = {
    'desde': r4(q['desde'] / a.fps), 'hasta': r4(q['hasta'] / a.fps),
    'cuadroDesde': round(float(q['desde']), 2), 'cuadroHasta': round(float(q['hasta']), 2),
    'inicio': r4(q['inicio']), 'fin': r4(q['fin']),
    'bezier': [r4(t) for t in tiradores],
    'error': {'medio': r4(np.abs(error).mean()), 'maximo': r4(np.abs(error).max()),
              'peores': [[round(float(n[i]), 2), r4(error[i])] for i in peores]},
}
# Una línea por dato: se lee de un vistazo y sigue siendo JSON.
print('{\n' + ',\n'.join(f' {json.dumps(k)}: {json.dumps(val, ensure_ascii=False)}' for k, val in salida.items()) + '\n}')
