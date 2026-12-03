#!/usr/bin/env bash
# Dentro de la aplicación: paneles, zoom y que cada transición, efecto y filtro se
# exporte igual que se ve. Uso: tests/fx.sh <carpeta de trabajo>
media="$1"
root="$(dirname "$0")/.."
report="$media/fx.json"
if [[ -n "${APP:-}" ]]; then launch=("$APP"); else launch=(dotnet "$root/src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll"); fi
rm -f "$report" "$report".{mkv,mp4} "$report".*.png
# Dos imágenes con detalle y colores distintos.
[[ -f "$media/fotoA.png" ]] || ffmpeg -v error -nostdin -y -f lavfi -i "testsrc2=s=640x360:d=1" -frames:v 1 "$media/fotoA.png"
[[ -f "$media/fotoB.png" ]] || ffmpeg -v error -nostdin -y -f lavfi -i "gradients=s=640x360:c0=0x3010A0:c1=0xF0A020:x0=0:y0=0:x1=640:y1=360:d=1:speed=0.00001" -frames:v 1 "$media/fotoB.png"
[[ -f "$media/movil.mp4" ]] || ffmpeg -v error -nostdin -y -f lavfi -i "testsrc2=s=640x360:r=30:d=6" -c:v libx264 -preset veryfast -crf 12 -g 15 -pix_fmt yuv420p "$media/movil.mp4"
DOTNET_NOLOGO=1 timeout 1900 "${launch[@]}" --selftest fx "$report" "$media/fotoA.png" "$media/fotoB.png" "$media/movil.mp4" || echo "salida $?"
python -c "import json,sys; r=json.load(open(sys.argv[1],encoding='utf-8')); print(json.dumps({k:v for k,v in r.items() if k!='cases'}, ensure_ascii=False, indent=1))" "$report"
python "$root/tests/fx_compare.py" "$report" "$report.mkv"
