#!/usr/bin/env bash
# Instala el .deb en este Linux, abre la ventana en una pantalla virtual y usa la aplicación (comprobar-funciones.mjs).
# Pensado para el Linux de GitHub.
#
#   mac/comprobar-linux.sh PrimeCutPro-x.y.z-linux-amd64.deb capturas
set -euo pipefail

deb=$(realpath "${1:?Di qué .deb}")
mkdir -p "${2:?Di dónde dejar las capturas}"
capturas=$(cd "$2" && pwd)
aqui=$(cd "$(dirname "$0")" && pwd)

sudo apt-get update -qq
sudo apt-get install -y -qq "$deb" xvfb espeak-ng > /dev/null

medios=$(mktemp -d)
espeak-ng -v es -s 140 -w "$medios/voz.wav" 'Hola, bienvenidos a la prueba. Hoy vamos a crear un video con textos, música y mucho movimiento.'
ffmpeg -v error -y -f lavfi -i testsrc2=s=1280x720:r=30:d=8 -i "$medios/voz.wav" -filter_complex '[1:a]apad[a]' -map 0:v -map '[a]' -t 8 -c:v libx264 -pix_fmt yuv420p -c:a aac "$medios/toma.mp4"
ffmpeg -v error -y -f lavfi -i mandelbrot=s=1200x800 -frames:v 1 "$medios/Foto Ñandú.png"
ffmpeg -v error -y -f lavfi -i sine=440:d=10 -c:a aac "$medios/Canción.m4a"

xvfb-run -a -s '-screen 0 1600x1000x24' prime-cut-pro --no-sandbox --remote-debugging-port=9333 > "$capturas/ventana.txt" 2>&1 &
node "$aqui/comprobar-ventana.mjs" 9333 120
node "$aqui/comprobar-funciones.mjs" 9333 "$medios" "$capturas"
