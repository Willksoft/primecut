"""Compara lo que la vista previa pintó en cada caso con el mismo instante del video exportado.

Uso: python tests/fx_compare.py informe.json exportado.mkv
"""
import json
import subprocess
import sys

report = json.load(open(sys.argv[1], encoding='utf-8'))
video = sys.argv[2]
width, height = report['size']
COLUMNS, ROWS = 16, 9

# Se decodifica todo una vez: buscar cada instante por separado tarda mucho más.
raw = subprocess.run(
    # A la medida de la vista previa, si lo exportado es más grande.
    ['ffmpeg', '-v', 'error', '-nostdin', '-i', video, '-vf', f'scale={width}:{height}:flags=accurate_rnd+full_chroma_int',
     '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-sws_flags', 'accurate_rnd+full_chroma_int', '-'],
    capture_output=True, check=True).stdout
frame = width * height * 3
frames = len(raw) // frame


def sample(index):
    offset = min(index, frames - 1) * frame
    values = []
    for row in range(ROWS):
        for column in range(COLUMNS):
            x = int((column + 0.5) * width / COLUMNS)
            y = int((row + 0.5) * height / ROWS)
            at = offset + (y * width + x) * 3
            values.extend(raw[at:at + 3])
    return values


worst = []
videos = []
for case in report['cases']:
    seen = case['pixels']
    written = sample(round(case['time'] * 30))
    if case['name'] == 'transición dissolve':
        # Es ruido: cada punto cae distinto, pero la proporción de cada imagen debe ser la misma.
        average = lambda values: [sum(values[c::3]) / (len(values) / 3) for c in range(3)]
        seen, written = average(seen), average(written)
        mean = max(abs(a - b) for a, b in zip(seen, written))
        worst.append((mean / 3, mean, case['name']))
        continue
    if case['name'].startswith(('curva', 'video')):
        # El video original lo convierte a RGB el navegador y el exportado, FFmpeg: el color
        # puede diferir algo. Lo que se comprueba es que sea el mismo cuadro que los vecinos no.
        index = round(case['time'] * 30)
        error = {k: sum(abs(a - b) for a, b in zip(seen, sample(index + k))) / len(seen) for k in range(-3, 4)}
        # Con una imagen quieta todos los cuadros valen igual: cuenta el que toca.
        best = min(error, key=lambda k: (round(error[k], 1), abs(k)))
        videos.append((case['name'], best, error[0], error[best]))
        continue
    differences = sorted(abs(a - b) for a, b in zip(seen, written))
    mean = sum(differences) / len(differences)
    # Se ignora el 5 % peor: los bordes duros caen a un píxel de distancia por el submuestreo del color.
    trimmed = differences[:int(len(differences) * 0.95)]
    worst.append((sum(trimmed) / len(trimmed), mean, case['name']))

worst.sort(reverse=True)
bad = [w for w in worst if w[0] > 6]
# Para un video: el cuadro correcto es el que más se parece (±1), y la diferencia no pasa de la del control.
control = next((e for name, _, e, _ in videos if name == 'video sin nada'), 0)
for name, offset, error, closest in videos:
    ok = abs(offset) <= 1 and error <= control + 5
    print(f'  video · {name:28s} diferencia {error:6.2f} · cuadro que más se parece {offset:+d}' + ('' if ok else '  <-- revisar'))
    if not ok:
        bad.append((error, error, name))
print(f'{len(worst)} casos, {frames} cuadros; diferencia media (0-255) por caso:')
for trimmed, mean, name in worst[:8]:
    print(f'  {name:32s} {trimmed:6.2f}  (con bordes {mean:6.2f})')
print(f'fuera de tolerancia: {len(bad)}', ', '.join(w[2] for w in bad))
sys.exit(1 if bad else 0)
