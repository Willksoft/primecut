#!/usr/bin/env bash
# Dentro de la aplicación: marcas de biblioteca, reemplazar, rodar y deslizar, marcadores, grupos y
# multicámara sincronizada por sonido; después mira los colores de lo exportado.
# Uso: tests/montage.sh <carpeta de trabajo, con a.mp4 y b.mp4 de tests/frame.sh>
media="$1"
root="$(dirname "$0")/.."
report="$media/montage.json"
if [[ -n "${APP:-}" ]]; then launch=("$APP"); else launch=(dotnet "$root/src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll"); fi
rm -f "$report" "$report.mp4" "$report.primecut"
make() { ffmpeg -v error -nostdin -y "$@"; }
# Golpes a intervalos irregulares, como una claqueta y frases.
sound="aevalsrc='0.5*sin(2*PI*(300+150*floor(t))*t)*lt(mod(t*t*0.37+t*1.3,1),0.18)':s=48000:d=20"
[[ -f "$media/camA.mp4" ]] || make -f lavfi -i "color=yellow:s=640x360:r=30:d=20" -f lavfi -i "$sound" -c:v libx264 -preset veryfast -pix_fmt yuv420p -g 30 -c:a aac -shortest "$media/camA.mp4"
[[ -f "$media/camB.mp4" ]] || make -f lavfi -i "color=magenta:s=640x360:r=30:d=14" -ss 2.5 -t 14 -i "$media/camA.mp4" -map 0:v -map 1:a -c:v libx264 -preset veryfast -pix_fmt yuv420p -g 30 -c:a aac "$media/camB.mp4"
DOTNET_NOLOGO=1 timeout 400 "${launch[@]}" --selftest montage "$report" "$media/a.mp4" "$media/b.mp4" "$media/camA.mp4" "$media/camB.mp4" || echo "salida $?"
cat "$report"
echo
color() { ffmpeg -v error -nostdin -ss "$1" -i "$report.mp4" -frames:v 1 -vf "crop=2:2,scale=1:1,format=rgb24" -f rawvideo - | od -An -tu1 | tr -s ' ' ','; }
echo "cámaras exportadas: 4 s $(color 4) (amarillo) · 6 s $(color 6) (magenta) · 9 s $(color 9) (amarillo)"
