#!/usr/bin/env bash
# Dentro de la aplicación: color, HDR, exportar un tramo y cola; después compara lo exportado.
# Uso: tests/finish.sh <carpeta de trabajo, con a.mp4 de tests/frame.sh>
media="$1"
root="$(dirname "$0")/.."
report="$media/finish.json"
if [[ -n "${APP:-}" ]]; then launch=("$APP"); else launch=(dotnet "$root/src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll"); fi
rm -f "$report" "$report".{mp4,mov,mkv,webm,avi}
make() { ffmpeg -v error -nostdin -y "$@"; }
[[ -f "$media/solido.mp4" ]] || make -f lavfi -i "color=0x6080A0:s=640x360:r=30:d=4,format=yuv420p" -c:v libx264 -preset veryfast -g 30 \
  -colorspace smpte170m -color_range tv "$media/solido.mp4"
[[ -f "$media/hdr.mp4" ]] || make -f lavfi -i "color=0xD07030:s=640x360:r=30:d=4,format=gbrp" \
  -vf "zscale=tin=iec61966-2-1:min=gbr:pin=bt709:rin=full:t=smpte2084:p=bt2020:m=bt2020nc:r=tv:npl=100,format=yuv420p10le" \
  -c:v libx265 -preset veryfast -color_primaries bt2020 -color_trc smpte2084 -colorspace bt2020nc -tag:v hvc1 "$media/hdr.mp4"
DOTNET_NOLOGO=1 timeout 500 "${launch[@]}" --selftest finish "$report" "$media/solido.mp4" "$media/a.mp4" "$media/hdr.mp4" || echo "salida $?"
cat "$report"
echo
color() { ffmpeg -v error -nostdin -ss "$1" -i "$2" -frames:v 1 -vf "crop=4:4,scale=1:1,format=rgb24" -f rawvideo - | od -An -tu1 | tr -s ' ' ','; }
length() { ffprobe -v error -show_entries format=duration -of csv=p=0 "$1" | tr -d '\r'; }
echo "color exportado: $(color 1 "$report.mp4") (debe parecerse a la vista previa)"
echo "tramo 4-7 s: dura $(length "$report.mov") s · al empezar $(color 0.2 "$report.mov") (rojo) · a los 2 s $(color 2 "$report.mov") (verde)"
echo "cola: $(length "$report.mkv") s y $(length "$report.webm") s (esperado 2 y 3)"
echo "HDR exportado: $(color 1 "$report.avi") · transferencia: $(ffprobe -v error -select_streams v -show_entries stream=color_transfer -of csv=p=0 "$report.avi" | tr -d '\r')"
