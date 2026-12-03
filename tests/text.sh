#!/usr/bin/env bash
# Dentro de la aplicación: títulos y subtítulos; después mira el video y el .srt guardados.
# Uso: tests/text.sh <carpeta de trabajo>   (APP="app/Prime Cut Pro.exe" para el publicado)
media="$1"
root="$(dirname "$0")/.."
report="$media/text.json"
if [[ -n "${APP:-}" ]]; then launch=("$APP"); else launch=(dotnet "$root/src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll"); fi
rm -f "$report" "$report.mp4" "$report.srt" "$report.primecut"
[[ -f "$media/a.mp4" ]] || { echo "Ejecuta antes tests/frame.sh para crear a.mp4"; exit 1; }
DOTNET_NOLOGO=1 timeout 400 "${launch[@]}" --selftest text "$report" "$media/a.mp4" || echo "salida $?"
cat "$report"
echo
# Píxeles blancos en una zona (fracciones del cuadro) de un instante.
white() {
  ffmpeg -v error -nostdin -y -ss "$1" -i "$report.mp4" -frames:v 1 "$media/text-frame.png"
  python -c "
import sys
from PIL import Image
image = Image.open(r'$(cygpath -w "$media/text-frame.png")').convert('RGB')
x, y, w, h = map(float, sys.argv[1:])
zone = image.crop((int(image.width * x), int(image.height * y), int(image.width * (x + w)), int(image.height * (y + h))))
print(sum(1 for p in zone.getdata() if min(p) > 170))
" "$2" "$3" "$4" "$5" | tr -d ''
}
echo "blanco en el rótulo (1,5 s): $(white 1.5 0.05 0.72 0.45 0.16) · sin rótulo (4,5 s): $(white 4.5 0.05 0.72 0.45 0.16) · subtítulo (6 s): $(white 6 0.3 0.8 0.4 0.16) · entre frases (7,2 s): $(white 7.2 0.3 0.8 0.4 0.16)"
echo "srt:"; cat "$report.srt"
