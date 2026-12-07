#!/usr/bin/env python3
"""
Hace una letra fija a partir de otra: elige el punto de sus ejes (peso, tamaño óptico, ancho…) y deja puestos los
rasgos OpenType que la aplicación no puede activar al dibujar (la «l» con cola de Inter es `cv05`, las alternativas
de un juego estilístico son `ss01`…). Sirve cuando el video usa una variante que el catálogo no trae: Inter Display
(tamaño óptico 32) en vez de Inter, una cifra o una letra alternativa.

    python agent/utilidades/congelar-fuente.py inter --ejes opsz=32,wght=300 --rasgos cv05 \
        --nombre "Inter Display Light Cola" --salida "Inter Display Light Cola.woff2"

`fuente`: un archivo .ttf/.otf o el nombre de una familia de Google Fonts (se baja como en comparar-fuentes.py y
queda en la misma caché). `--ejes`: los ejes que se fijan; los que no se digan quedan en su valor por defecto (sale una
letra fija, de un solo peso). `--rasgos`: los rasgos que se dejan puestos (sus sustituciones pasan a ser las letras de
siempre). Se queda solo con las letras latinas y la puntuación (`--texto` para elegir otras) para que pese poco.

Después se importa a la biblioteca de la persona y se usa como cualquier letra propia:
`node agent/cli.ts biblioteca importarLetra --archivo "Inter Display Light Cola.woff2"` devuelve el «fuente»
(`own:…`) que va en la capa, con su «peso» (el del nombre: Light = 300). El proyecto la lleva dentro.
"""
import argparse
import importlib.util
import os
import sys
import tempfile

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

AQUI = os.path.dirname(os.path.abspath(__file__))
# Latín básico y de Europa occidental, rayas, comillas, puntos suspensivos, viñeta y euro.
LATIN = [*range(0x20, 0x7F), *range(0xA0, 0x100), *range(0x2010, 0x2028), 0x2030, 0x2039, 0x203A, 0x20AC, 0x2122]


def archivo_de(fuente, cache, ejes):
    """El archivo de la letra: el que se pasa o el de Google Fonts (el variable si se fijan ejes)."""
    if os.path.isfile(fuente):
        return fuente
    spec = importlib.util.spec_from_file_location('comparar_fuentes', os.path.join(AQUI, 'comparar-fuentes.py'))
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    archivos = [ruta for nombre, ruta in modulo.files_of(fuente, cache) if 'italic' not in nombre.lower()]
    if not archivos:
        sys.exit(f'No encuentro la familia «{fuente}» en Google Fonts.')
    variables = [r for r in archivos if '[' in os.path.basename(r)]
    if ejes and variables:
        return variables[0]
    # Sin ejes: la normal (Regular) o la primera.
    return next((r for r in archivos if 'regular' in os.path.basename(r).lower()), (variables or archivos)[0])


def leer_ejes(texto):
    ejes = {}
    for parte in filter(None, (texto or '').split(',')):
        nombre, _, valor = parte.partition('=')
        try:
            ejes[nombre.strip()] = float(valor)
        except ValueError:
            sys.exit(f'«--ejes» es «eje=valor,eje=valor» (por ejemplo opsz=32,wght=300); no entiendo «{parte}».')
    return ejes


def fijar_ejes(letra, ejes):
    """Fija todos los ejes: los dichos donde se dice y el resto en su valor por defecto."""
    if 'fvar' not in letra:
        if ejes:
            print('Aviso: la letra no es variable; los ejes no cambian nada.', file=sys.stderr)
        return letra
    hay = {eje.axisTag: eje for eje in letra['fvar'].axes}
    for nombre in ejes:
        if nombre not in hay:
            sys.exit(f'La letra no tiene el eje «{nombre}». Tiene: {", ".join(hay)}.')
    fijos = {tag: ejes.get(tag, eje.defaultValue) for tag, eje in hay.items()}
    for tag, valor in fijos.items():
        eje = hay[tag]
        if not eje.minValue <= valor <= eje.maxValue:
            sys.exit(f'«{tag}» va de {eje.minValue:g} a {eje.maxValue:g}; {valor:g} se sale.')
    return instancer.instantiateVariableFont(letra, fijos)


def congelar(letra, rasgos):
    """Las sustituciones simples (y la primera alternativa) de esos rasgos pasan al mapa de caracteres."""
    if not rasgos:
        return {}
    if 'GSUB' not in letra:
        sys.exit('La letra no tiene rasgos OpenType (tabla GSUB).')
    gsub = letra['GSUB'].table
    hay = sorted({fr.FeatureTag for fr in gsub.FeatureList.FeatureRecord})
    cambios = {}
    for rasgo in rasgos:
        registros = [fr for fr in gsub.FeatureList.FeatureRecord if fr.FeatureTag == rasgo]
        if not registros:
            sys.exit(f'La letra no tiene el rasgo «{rasgo}». Tiene: {", ".join(hay)}.')
        for registro in registros:
            for indice in registro.Feature.LookupListIndex:
                busqueda = gsub.LookupList.Lookup[indice]
                for tabla in busqueda.SubTable:
                    tipo = busqueda.LookupType
                    if tipo == 7:
                        tipo, tabla = tabla.ExtensionLookupType, tabla.ExtSubTable
                    if tipo == 1:
                        cambios.update(tabla.mapping)
                    elif tipo == 3:
                        cambios.update({glifo: alternativas[0] for glifo, alternativas in tabla.alternates.items() if alternativas})
    for tabla in letra['cmap'].tables:
        for codigo, glifo in list(tabla.cmap.items()):
            if glifo in cambios:
                tabla.cmap[codigo] = cambios[glifo]
    return cambios


def renombrar(letra, nombre):
    """Familia nueva (así no se confunde con la original si alguien la instala)."""
    postscript = ''.join(c for c in nombre if c.isalnum() or c == '-')[:63] or 'Letra'
    tabla = letra['name']
    for registro in list(tabla.names):
        if registro.nameID in (16, 17, 21, 22, 25):
            tabla.removeNames(nameID=registro.nameID)
    for id_, valor in ((1, nombre), (2, 'Regular'), (3, postscript), (4, nombre), (6, postscript)):
        tabla.setName(valor, id_, 3, 1, 0x409)
        tabla.setName(valor, id_, 1, 0, 0)


def main():
    p = argparse.ArgumentParser(description='Letra fija con ejes y rasgos puestos.')
    p.add_argument('fuente', help='archivo .ttf/.otf o familia de Google Fonts')
    p.add_argument('--ejes', default='', help='eje=valor,… (opsz=32,wght=300)')
    p.add_argument('--rasgos', default='', help='rasgos a dejar puestos, separados por comas (cv05,ss01)')
    p.add_argument('--nombre', required=True, help='nombre de la letra nueva (con Light, Bold… dice su peso)')
    p.add_argument('--salida', required=True, help='archivo .woff2 (pesa menos) o .ttf')
    p.add_argument('--texto', default='', help='solo estas letras (además de las latinas si se pone --latin)')
    p.add_argument('--latin', action='store_true', help='con --texto, añadir también las latinas')
    p.add_argument('--cache', default=os.path.join(tempfile.gettempdir(), 'primecut-fuentes'))
    a = p.parse_args()

    ejes = leer_ejes(a.ejes)
    rasgos = [r.strip() for r in a.rasgos.split(',') if r.strip()]
    origen = archivo_de(a.fuente, a.cache, ejes)
    letra = fijar_ejes(TTFont(origen), ejes)
    cambios = congelar(letra, rasgos)

    codigos = sorted({ord(c) for c in a.texto} | (set(LATIN) if a.latin or not a.texto else set()))
    opciones = subset.Options()
    opciones.layout_features = ['*']
    opciones.name_IDs = ['*']
    opciones.name_languages = ['*']
    opciones.notdef_outline = True
    opciones.hinting = False
    recorte = subset.Subsetter(opciones)
    recorte.populate(unicodes=codigos)
    recorte.subset(letra)
    renombrar(letra, a.nombre)
    if a.salida.lower().endswith('.woff2'):
        letra.flavor = 'woff2'
    letra.save(a.salida)

    mapa = letra.getBestCmap()
    cambiadas = sorted(chr(c) for c, g in mapa.items() if g in set(cambios.values()))
    print(f'{a.salida}: {os.path.getsize(a.salida) // 1024} KB, {len(mapa)} caracteres, desde {os.path.basename(origen)}')
    if ejes:
        print('ejes fijados: ' + ', '.join(f'{k}={v:g}' for k, v in ejes.items()))
    if rasgos:
        print(f'rasgos puestos: {", ".join(rasgos)} (cambian: {"".join(cambiadas) or "nada de lo latino"})')
    print(f'Importa: node agent/cli.ts biblioteca importarLetra --archivo "{os.path.abspath(a.salida)}"')


if __name__ == '__main__':
    main()
