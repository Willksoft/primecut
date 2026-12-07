#!/usr/bin/env python3
"""
Calca por tonos lo que se ve en una zona de un cuadro del video (un coche iluminado, un objeto en 3D, una mancha de luz)
como varias capas «free» editables, una por tono, apiladas de la más tenue a la más marcada.

    python agent/utilidades/calcar-tonos.py CUADRO.png [--caja x0,y0,x1,y1] [--niveles 6] [--clara | --oscura | --ambas] \
        [--quitar x0,y0,x1,y1 ...] [--fondo "#1e1e1e"] [--umbral 10] [--reparto cuantiles|igual] \
        [--suave 1] [--detalle 1.2] [--minimo 30] [--nombre "Coche"] [--prueba prueba.png] > tonos.json

Para qué: lo que no se puede reproducir con piezas (un render 3D, una foto de producto con luces) se dibuja con formas:
cada tono es una figura con huecos y su color medio, y juntas lo reconstruyen como un póster de pocas tintas. No es un
recorte del video: son dibujos vectoriales que se mueven, se escalan, se recolorean y se desenfocan como cualquier
forma. Para que cambie de un cuadro a otro (una luz que lo recorre, un fondo que se aclara) se calca en unos pocos
cuadros clave y se funde de uno a otro, con dos claves por imagen si el video va a menos cuadros que el proyecto.

Cómo: se borran las cajas de `--quitar` (textos encima, rótulos), se suaviza un poco y cada píxel se compara con el
fondo (lo que da `--fondo`, o la mediana del borde de la caja): `--clara` para lo que es más claro que el fondo (por
defecto), `--oscura` para lo más oscuro y `--ambas` para las dos cosas (un fondo a medio aclarar, con brillos y
sombras; cada lado lleva sus `--niveles`). Lo que se aparta más de `--umbral` se reparte en `--niveles` tonos
acumulados (el nivel 2 está dentro del 1, el 3 dentro del 2…), con el mismo número de píxeles cada uno (`cuantiles`) o
a saltos iguales (`igual`). Cada nivel es una capa «free» con todos sus trozos y huecos (contornos simplificados a
±`--detalle` píxeles, sin los de menos de `--minimo` píxeles) y el color medio de su franja.

Cada tono lleva el desenfoque que iguala lo suave de su borde en el cuadro (`propiedades.desenfoque`, en altos del
cuadro): un resplandor sale difuminado y un canto, nítido. Escribe una lista de capas en JSON (caja de cada una = el
cuadro entero: ancho W/H, alto 1, centro 0,5 0,5); en la salida de errores dice el fondo, los umbrales, los puntos y el
error medio. Con `--prueba` guarda cómo queda pintado, para mirarlo antes de llevarlo al proyecto. Hace falta Python con
OpenCV (cv2), numpy y Pillow.
"""
import argparse
import json
import sys

import cv2
import numpy as np
from PIL import Image


def caja_de(texto, W, H):
    x0, y0, x1, y1 = (int(round(float(v))) for v in texto.split(','))
    return max(0, x0), max(0, y0), min(W, x1), min(H, y1)


def hexa(rgb):
    r, g, b = (int(round(min(255, max(0, float(v))))) for v in rgb)
    return f'#{r:02x}{g:02x}{b:02x}'


def de_hexa(texto):
    t = texto.lstrip('#')
    return np.array([int(t[i:i + 2], 16) for i in (0, 2, 4)], np.float32)


def luz(rgb):
    return rgb[..., 0] * 0.299 + rgb[..., 1] * 0.587 + rgb[..., 2] * 0.114


def trozos(mascara, minimo, detalle):
    """Los contornos de una máscara: los de fuera que llegan a `minimo` y los huecos de esos que también llegan."""
    contornos, jerarquia = cv2.findContours(mascara.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    if jerarquia is None:
        return []
    jerarquia = jerarquia[0]
    vale = [False] * len(contornos)
    for i, c in enumerate(contornos):
        if jerarquia[i][3] < 0:
            vale[i] = cv2.contourArea(c) >= minimo
    for i, c in enumerate(contornos):
        padre = jerarquia[i][3]
        if padre >= 0:
            vale[i] = vale[padre] and cv2.contourArea(c) >= minimo
    salida = []
    for i, c in enumerate(contornos):
        if not vale[i]:
            continue
        puntos = cv2.approxPolyDP(c, detalle, True)[:, 0, :]
        if len(puntos) >= 3:
            salida.append(puntos)
    return salida


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('cuadro')
    p.add_argument('--caja', help='zona a calcar x0,y0,x1,y1 en píxeles del cuadro (por defecto, el cuadro entero)')
    p.add_argument('--niveles', type=int, default=6)
    tono = p.add_mutually_exclusive_group()
    tono.add_argument('--clara', action='store_true', help='lo que es más claro que el fondo (por defecto)')
    tono.add_argument('--oscura', action='store_true', help='lo que es más oscuro que el fondo')
    tono.add_argument('--ambas', action='store_true', help='lo claro y lo oscuro, cada uno con sus niveles')
    p.add_argument('--quitar', nargs='*', default=[], help='cajas x0,y0,x1,y1 que se borran antes (textos encima)')
    p.add_argument('--fondo', help='color del fondo (por defecto, la mediana del borde de la caja)')
    p.add_argument('--umbral', type=float, default=10, help='diferencia mínima con el fondo, en niveles de 255')
    p.add_argument('--reparto', choices=['cuantiles', 'igual'], default='cuantiles')
    p.add_argument('--paso', type=float, default=3, help='lo mínimo que sube cada umbral sobre el anterior')
    p.add_argument('--suave', type=float, default=1.0, help='desenfoque previo en píxeles, para bordes limpios')
    p.add_argument('--detalle', type=float, default=1.2, help='tolerancia del contorno en píxeles')
    p.add_argument('--minimo', type=float, default=30, help='área mínima de cada trozo o hueco (píxeles)')
    p.add_argument('--nombre', default='Calco')
    p.add_argument('--prueba', help='guarda aquí cómo queda pintado (PNG)')
    a = p.parse_args()
    if a.niveles < 1:
        sys.exit('--niveles va de 1 en adelante.')

    rgb = np.asarray(Image.open(a.cuadro).convert('RGB')).copy()
    H, W = rgb.shape[:2]
    x0, y0, x1, y1 = caja_de(a.caja, W, H) if a.caja else (0, 0, W, H)
    if x1 - x0 < 4 or y1 - y0 < 4:
        sys.exit('La caja es demasiado pequeña.')
    if a.quitar:
        tapa = np.zeros((H, W), np.uint8)
        for caja in a.quitar:
            qx0, qy0, qx1, qy1 = caja_de(caja, W, H)
            tapa[qy0:qy1, qx0:qx1] = 1
        rgb = cv2.inpaint(rgb, tapa, 7, cv2.INPAINT_TELEA)
    color = rgb.astype(np.float32)
    zona = np.zeros((H, W), bool)
    zona[y0:y1, x0:x1] = True

    if a.fondo:
        fondo = de_hexa(a.fondo)
    else:
        aro = zona.copy()
        aro[y0 + 4:y1 - 4, x0 + 4:x1 - 4] = False
        fondo = np.median(color[aro], axis=0)
    suave = cv2.GaussianBlur(luz(color), (0, 0), a.suave) if a.suave > 0 else luz(color)
    # Lo empinado del borde de cada tono en el cuadro (niveles por píxel), para darle el desenfoque que lo iguala.
    gx = cv2.Sobel(suave, cv2.CV_32F, 1, 0, ksize=3) / 8
    gy = cv2.Sobel(suave, cv2.CV_32F, 0, 1, ksize=3) / 8
    pendiente = np.hypot(gx, gy)
    capas = []
    pintado = np.empty_like(color)
    pintado[:] = fondo
    dichos = []
    sentidos = [('claro', 1), ('oscuro', -1)] if a.ambas else [('oscuro', -1)] if a.oscura else [('claro', 1)]
    for sentido, signo in sentidos:
        d = (suave - float(luz(fondo))) * signo
        tinta = zona & (d > a.umbral)
        if tinta.sum() < a.minimo:
            continue
        valores = d[tinta]
        if a.reparto == 'cuantiles':
            todos = [a.umbral] + [float(np.quantile(valores, k / a.niveles)) for k in range(1, a.niveles)]
        else:
            tope = float(np.quantile(valores, 0.995))
            todos = [a.umbral + (tope - a.umbral) * k / a.niveles for k in range(a.niveles)]
        # Dos tonos casi iguales no aportan nada: cada umbral sube al menos `--paso` sobre el anterior.
        umbrales = []
        for t in todos:
            if not umbrales or t >= umbrales[-1] + a.paso:
                umbrales.append(t)
        dichos.append(f'{sentido} {", ".join(f"{t:.0f}" for t in umbrales)}')
        debajo = float(luz(fondo))
        for k, t in enumerate(umbrales):
            dentro = tinta & (d >= t)
            franja = dentro & (d < umbrales[k + 1]) if k + 1 < len(umbrales) else dentro
            if not franja.any():
                franja = dentro
            if not dentro.any():
                continue
            tono_medio = color[franja].mean(axis=0)
            mascara = cv2.morphologyEx(dentro.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
            polis = trozos(mascara, a.minimo, a.detalle)
            if not polis:
                continue
            relleno = np.zeros((H, W), np.uint8)
            cv2.fillPoly(relleno, [q.reshape(-1, 1, 2).astype(np.int32) for q in polis], 1)
            # Un escalón de altura Δ desenfocado con sigma tiene de pendiente máxima Δ / (sigma·√(2π)).
            borde = (relleno > 0) & ~cv2.erode(relleno, np.ones((3, 3), np.uint8)).astype(bool) & zona
            salto = abs(float(luz(tono_medio)) - debajo)
            g = float(np.median(pendiente[borde])) if borde.any() else 0.0
            sigma = min(30.0, salto / (g * 2.5066)) if g > 0.05 else 0.0
            sigma = float(np.sqrt(max(0.0, sigma * sigma - a.suave * a.suave)))
            alfa = cv2.GaussianBlur(relleno.astype(np.float32), (0, 0), sigma) if sigma >= 0.3 else relleno.astype(np.float32)
            pintado = pintado * (1 - alfa[..., None]) + tono_medio * alfa[..., None]
            debajo = float(luz(tono_medio))
            nombre = f'{a.nombre}: tono {sentido} {k + 1}' if a.ambas else f'{a.nombre}: tono {k + 1}'
            capa = {
                'tipo': 'forma', 'nombre': nombre, 'forma': 'free',
                'contornos': [{'puntos': [[round(float(x) / W - 0.5, 4), round(float(y) / H - 0.5, 4)] for x, y in q]} for q in polis],
                'huecos': True, 'ancho': round(W / H, 5), 'alto': 1, 'x': 0.5, 'y': 0.5, 'color': hexa(tono_medio),
            }
            if sigma >= 0.3:
                capa['propiedades'] = {'desenfoque': round(sigma / H, 5)}
            capas.append(capa)
    if not capas:
        sys.exit('No hay nada que calcar en la caja (prueba con el otro tono, otra caja o un umbral más bajo).')

    error = float(np.abs(pintado[zona] - color[zona]).mean())
    puntos = sum(len(c['puntos']) for capa in capas for c in capa['contornos'])
    print(f'Fondo {hexa(fondo)}; {len(capas)} tonos, {puntos} puntos; umbrales {"; ".join(dichos)}.', file=sys.stderr)
    for capa in capas:
        borroso = capa.get('propiedades', {}).get('desenfoque', 0)
        print(f'  {capa["nombre"]}: {capa["color"]}, {len(capa["contornos"])} trozos, desenfoque {borroso:.4f} ({borroso * H:.1f} px)', file=sys.stderr)
    print(f'Error medio en la caja: {error:.1f} niveles de 255.', file=sys.stderr)
    if a.prueba:
        Image.fromarray(np.clip(pintado, 0, 255).astype(np.uint8)).save(a.prueba)
    json.dump(capas, sys.stdout, ensure_ascii=False)


if __name__ == '__main__':
    main()
