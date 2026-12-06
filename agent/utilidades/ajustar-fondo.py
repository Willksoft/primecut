"""
Ajusta el fondo de un tramo de un video de referencia con capas editables de Prime Cut Pro: un color de base y una
rejilla de luces redondas quietas (degradado radial de su color a transparente), cada una con su color en cada cuadro
medido (claves de color). Sirve para degradados, nubes y manchas de color que cambian despacio. Lo que no es fondo
(tarjetas, textos, fotos, el cursor, velos) no cuenta: se descuenta con los cuadros del proyecto o se quita con
rectángulos, y lo que aun así no encaja con un fondo suave se descarta solo.

Uso:
  python agent/utilidades/ajustar-fondo.py VIDEO --desde 2.233 --hasta 5.5 --salida fondo.capas.json
      [--paso 2] [--rejilla 6x6] [--radio 240] [--nombre "Fondo"]
      [--negro CARPETA --blanco CARPETA | --mascara CARPETA] [--excluir x0,y0,x1,y1 ...]

  --desde / --hasta: segundos del video (el tramo del fondo). --paso: cada cuántos cuadros del video va una clave.
  --rejilla: columnas x filas de luces. --radio: radio de cada luz en píxeles de 1280×720 (o de 720×1280 si el video
    es vertical). Más luces y más pequeñas siguen manchas más finas.
  --negro / --blanco (lo más exacto): carpetas con cuadros del proyecto renderizados con el fondo cambiado por negro
    puro y por blanco puro, con el número de cuadro del video en el nombre (n0134.png o n134.png). De los dos sale, en
    cada píxel, cuánto fondo se ve y qué lo tapa: descuenta tarjetas, velos oscuros, cristales y sombras del proyecto.
  --mascara: lo mismo con un solo render, con el fondo en verde puro (#00ff00): lo que no es verde no cuenta.
  --excluir: rectángulos en píxeles de 1280×720 que no cuentan nunca.

Escribe una lista de capas para `primecut_capas` (o `node agent/cli.ts capas proyecto archivo`): la base y una luz por
sitio, con `colorClaves` en cada cuadro medido; ponlas debajo de todo lo demás de la escena (si no caben en las pistas,
dentro de un clip compuesto). Imprime el error medio (0 a 255) de cada cuadro sobre los píxeles de fondo.
"""
import argparse
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image
from scipy.optimize import lsq_linear

# Píxeles de 1280×720 que resume cada muestra del ajuste.
BLOQUE = 8
# Una muestra cuenta si deja ver al menos esta parte del fondo.
VISIBLE = 0.25


def argumentos():
    p = argparse.ArgumentParser(description='Ajusta un fondo de luces con claves de color a un tramo de un video.')
    p.add_argument('video')
    p.add_argument('--desde', type=float, required=True)
    p.add_argument('--hasta', type=float, required=True)
    p.add_argument('--salida', required=True)
    p.add_argument('--paso', type=int, default=2)
    p.add_argument('--rejilla', default='6x6')
    p.add_argument('--radio', type=float, default=240)
    p.add_argument('--nombre', default='Fondo')
    p.add_argument('--negro')
    p.add_argument('--blanco')
    p.add_argument('--mascara')
    p.add_argument('--excluir', nargs='*', default=[])
    a = p.parse_args()
    if bool(a.negro) != bool(a.blanco):
        p.error('--negro y --blanco van juntos.')
    return a


def datos_video(video):
    """Ancho, alto y cuadros por segundo del video."""
    salida = subprocess.run(
        ['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate', '-of', 'json', video],
        capture_output=True, text=True, check=True,
    ).stdout
    s = json.loads(salida)['streams'][0]
    num, den = (int(v) for v in s['r_frame_rate'].split('/'))
    return s['width'], s['height'], num / den


def cuadros(video, primero, ultimo, paso, w, h):
    """Los cuadros [primero, ultimo] cada `paso`, reducidos a w×h promediando (lo que mide el ajuste)."""
    filtro = f"trim=start_frame={primero}:end_frame={ultimo + 1},setpts=PTS-STARTPTS,select='not(mod(n\\,{paso}))',scale={w}:{h}:flags=area"
    crudo = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', video, '-vf', filtro, '-fps_mode', 'passthrough', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
        capture_output=True, check=True,
    ).stdout
    imgs = np.frombuffer(crudo, np.uint8).reshape(-1, h, w, 3).astype(float)
    numeros = list(range(primero, ultimo + 1, paso))[: len(imgs)]
    return numeros, imgs


def renders(carpeta, W, H):
    """{cuadro: ruta} de los PNG de una carpeta de cuadros del proyecto."""
    out = {}
    for f in os.listdir(carpeta or '.') if carpeta else []:
        if f.startswith('n') and f.endswith('.png') and f[1:-4].isdigit():
            out[int(f[1:-4])] = os.path.join(carpeta, f)
    return out


def lee(ruta, W, H):
    return np.asarray(Image.open(ruta).convert('RGB').resize((W, H), Image.BILINEAR)).astype(float)


def reduce(img, w, h):
    """Media de cada bloque (como el escalado del video)."""
    return img.reshape(h, BLOQUE, w, BLOQUE, -1).mean(axis=(1, 3))


def tapado(arg, n, negros, blancos, verdes, W, H, w, h):
    """(cuánto fondo se ve, lo que se suma por delante) en cada muestra del cuadro `n`, según los renders del proyecto."""
    if negros:
        k = min(negros, key=lambda m: abs(m - n))
        if k not in blancos:
            sys.exit(f'Falta el cuadro {k} en la carpeta de --blanco.')
        negro, blanco = lee(negros[k], W, H), lee(blancos[k], W, H)
        ve = np.clip((blanco - negro).mean(2) / 255, 0, 1)
        # Lo que se ve del fondo cambia de golpe en los bordes: esas muestras no sirven (bloque entero tapado o libre).
        v = reduce(ve[..., None], w, h)[..., 0]
        mezcla = reduce((ve[..., None] - v.repeat(BLOQUE, 0).repeat(BLOQUE, 1)[..., None]) ** 2, w, h)[..., 0]
        v[mezcla > 0.01] = 0
        return v.ravel(), reduce(negro, w, h).reshape(-1, 3)
    if verdes:
        k = min(verdes, key=lambda m: abs(m - n))
        img = lee(verdes[k], W, H)
        verde = (img[..., 0] < 40) & (img[..., 1] > 215) & (img[..., 2] < 40)
        # Una muestra vale si todo su bloque es verde, y se deja un bloque de margen (sombras y desenfoques del borde).
        bloques = verde.reshape(h, BLOQUE, w, BLOQUE).all(axis=(1, 3))
        vale = bloques.copy()
        vale[1:] &= bloques[:-1]
        vale[:-1] &= bloques[1:]
        vale[:, 1:] &= bloques[:, :-1]
        vale[:, :-1] &= bloques[:, 1:]
        return vale.ravel().astype(float), np.zeros((h * w, 3))
    return np.ones(h * w), np.zeros((h * w, 3))


def pesos(sitios, radio, px, py):
    """Columnas del modelo: base·∏(1−a) y luz k·a_k·∏_{j>k}(1−a_j) (las luces se pintan en orden, cada una encima)."""
    K = len(sitios)
    a = np.stack([np.clip(1 - np.hypot(px - sx, py - sy) / radio, 0, 1) for sx, sy in sitios], axis=1)
    cols = np.zeros((len(px), K + 1))
    resto = np.ones(len(px))
    for k in range(K - 1, -1, -1):
        cols[:, k + 1] = a[:, k] * resto
        resto = resto * (1 - a[:, k])
    cols[:, 0] = resto
    return cols


def ajusta(M, T, previo, suave):
    """Colores (base y luces) que mejor explican T con el modelo M; `previo` frena las luces que casi no se ven."""
    K1 = M.shape[1]
    A = np.vstack([M, suave * np.eye(K1)])
    out = np.zeros((K1, 3))
    for c in range(3):
        b = np.concatenate([T[:, c], suave * previo[:, c]])
        out[:, c] = lsq_linear(A, b, bounds=(0, 255), method='bvls').x
    return out


def hexa(c, alfa):
    return '#%02x%02x%02x%s' % (*(int(round(v)) for v in np.clip(c, 0, 255)), alfa)


def main():
    arg = argumentos()
    ancho, alto, fps = datos_video(arg.video)
    W, H = (1280, 720) if ancho >= alto else (720, 1280)
    w, h = W // BLOQUE, H // BLOQUE
    cols, filas = (int(v) for v in arg.rejilla.lower().split('x'))
    sitios = [((i + 0.5) * W / cols, (j + 0.5) * H / filas) for j in range(filas) for i in range(cols)]
    ys, xs = np.mgrid[0:h, 0:w]
    px, py = ((xs + 0.5) * BLOQUE).ravel(), ((ys + 0.5) * BLOQUE).ravel()
    M_todo = pesos(sitios, arg.radio, px, py)
    fuera = np.zeros(h * w, bool)
    for r in arg.excluir:
        x0, y0, x1, y1 = (float(v) for v in r.split(','))
        fuera |= (px >= x0) & (px <= x1) & (py >= y0) & (py <= y1)

    negros, blancos, verdes = renders(arg.negro, W, H), renders(arg.blanco, W, H), renders(arg.mascara, W, H)
    for nombre, carpeta, lista in (('--negro', arg.negro, negros), ('--blanco', arg.blanco, blancos), ('--mascara', arg.mascara, verdes)):
        if carpeta and not lista:
            sys.exit(f'No hay cuadros nXXXX.png en la carpeta de {nombre}: {carpeta}')
    primero, ultimo = int(round(arg.desde * fps)), int(round(arg.hasta * fps))
    numeros, imgs = cuadros(arg.video, primero, ultimo, arg.paso, w, h)
    previo = None
    claves = []
    errores = []
    for n, img in zip(numeros, imgs):
        # El cuadro es lo de delante más el fondo por lo que se ve de él: O = F + v·B.
        v, F = tapado(arg, n, negros, blancos, verdes, W, H, w, h)
        O = img.reshape(-1, 3)
        vale = (v >= VISIBLE) & ~fuera
        if vale.sum() < 50:
            print(f'cuadro {n}: casi no se ve el fondo ({int(vale.sum())} muestras); se repite el anterior', file=sys.stderr)
            if previo is not None:
                claves.append((n, previo.copy()))
            continue
        Mv, T = M_todo * v[:, None], O - F
        inicio = previo if previo is not None else np.tile((T[vale] / v[vale, None]).mean(0), (len(sitios) + 1, 1))
        usa = vale.copy()
        for _ in range(3):
            colores = ajusta(Mv[usa], T[usa], inicio, 0.5)
            resto = np.abs(Mv @ colores - T).mean(1) / np.maximum(v, VISIBLE)
            corte = max(10.0, 3 * np.median(resto[vale]))
            nuevo = vale & (resto < corte)
            if nuevo.sum() < 50 or (nuevo == usa).all():
                break
            usa = nuevo
        previo = colores
        claves.append((n, colores))
        errores.append(resto[usa].mean())
        print(f'cuadro {n}: error {resto[usa].mean():.2f} con {int(usa.sum())} muestras de {int(vale.sum())}')

    if not claves:
        sys.exit('No hubo ningún cuadro con fondo a la vista.')
    en, hasta = round(arg.desde, 4), round(arg.hasta, 4)
    t = lambda n: round(n / fps, 4)
    # «constante» es velocidad constante: el color pasa en línea recta de una clave a la siguiente.
    capas = [{
        'tipo': 'forma', 'nombre': f'{arg.nombre}: base', 'forma': 'rect', 'x': 0.5, 'y': 0.5, 'ancho': round(2.2 * W / H, 3), 'alto': 1.2,
        'color': hexa(claves[0][1][0], ''), 'en': en, 'hasta': hasta, 'curva': 'constante',
        'colorClaves': {'color': [[t(n), hexa(c[0], '')] for n, c in claves]},
    }]
    lado = round(2 * arg.radio / H, 4)
    for k, (sx, sy) in enumerate(sitios):
        capas.append({
            'tipo': 'forma', 'nombre': f'{arg.nombre}: luz {k + 1}', 'forma': 'rect', 'relleno': 'radial',
            'x': round(sx / W, 4), 'y': round(sy / H, 4), 'ancho': lado, 'alto': lado,
            'color': hexa(claves[0][1][k + 1], 'ff'), 'color2': hexa(claves[0][1][k + 1], '00'), 'en': en, 'hasta': hasta, 'curva': 'constante',
            'colorClaves': {
                'color': [[t(n), hexa(c[k + 1], 'ff')] for n, c in claves],
                'color2': [[t(n), hexa(c[k + 1], '00')] for n, c in claves],
            },
        })
    with open(arg.salida, 'w', encoding='utf8') as f:
        json.dump(capas, f, ensure_ascii=False, indent=1)
    print(f'{len(capas)} capas y {len(claves)} claves en {arg.salida}; error medio {np.mean(errores):.2f}')


if __name__ == '__main__':
    main()
