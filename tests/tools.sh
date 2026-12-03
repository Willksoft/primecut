#!/usr/bin/env bash
# Dentro de la aplicación: imán apagado, huecos, separar audio y capturar fotograma; revisa el archivo.
# Uso: tests/tools.sh <carpeta con los videos de make-media.sh>   (APP="app/Prime Cut Pro.exe" para el publicado)
media="$1"
root="$(dirname "$0")/.."
report="$media/tools.json"
if [[ -n "${APP:-}" ]]; then launch=("$APP"); else launch=(dotnet "$root/src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll"); fi
rm -f "$report" "$report.mp4" "$report.png"
DOTNET_NOLOGO=1 timeout 400 "${launch[@]}" --selftest tools "$report" "$media/cfr.mp4" || echo "salida $?"
cat "$report"
echo
out="$report.mp4"
brightness() { ffmpeg -v error -nostdin -ss "$1" -i "$2" -frames:v 1 -vf scale=1:1,format=gray -f rawvideo - | od -An -tu1 | tr -d ' \n'; }
echo "duración: $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out" | tr -d '\r') (esperada 40)"
echo "brillo dentro del hueco (3 s): $(brightness 3 "$out") · fuera (1 s): $(brightness 1 "$out")"
echo "fotograma guardado: $(ffprobe -v error -show_entries stream=width,height -of csv=p=0 "$report.png" | tr -d '\r')"
# El hueco (2-4 s) debe quedar en silencio, y el audio separado (0-2 s) debe seguir sonando.
level() { ffmpeg -nostdin -hide_banner -ss "$1" -t "$2" -i "$out" -af volumedetect -f null - 2>&1 | grep max_volume | sed 's/.*max_volume: //'; }
echo "volumen máximo 0,9-1,2 s: $(level 0.9 0.3) · 2,1-3,9 s: $(level 2.1 1.8)"
