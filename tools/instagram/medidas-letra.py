#!/usr/bin/env python3
"""
Mide lo que avanza cada letra de una tipografía (en «em», fracciones del tamaño de la letra) y lo guarda en
tools/instagram/letras.json, para que ui.mjs calcule el ancho de un texto sin dibujarlo (pastillas y burbujas a la
medida de su texto).

    python tools/instagram/medidas-letra.py poppins-500 C:/ruta/Poppins-Medium.ttf [otra-id ruta.ttf ...]

Necesita fontTools. El id es el que se pasa a `anchoTexto(texto, letra, id)`.
"""
import json, os, sys
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'letras.json')
CHARS = ''.join(chr(c) for c in range(32, 127)) + 'áéíóúüñÁÉÍÓÚÜÑ¿¡€·…—–’“”•'


def measure(path):
    font = TTFont(path)
    em = font['head'].unitsPerEm
    cmap = font.getBestCmap()
    hmtx = font['hmtx']
    out = {}
    for ch in CHARS:
        glyph = cmap.get(ord(ch))
        if glyph is None:
            continue
        out[ch] = round(hmtx[glyph][0] / em, 4)
    return out


def main(args):
    if len(args) < 2 or len(args) % 2:
        print(__doc__)
        sys.exit(1)
    table = json.load(open(OUT, encoding='utf-8')) if os.path.exists(OUT) else {}
    for i in range(0, len(args), 2):
        table[args[i]] = measure(args[i + 1])
        print(args[i], len(table[args[i]]), 'letras')
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(table, f, ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__':
    main(sys.argv[1:])
