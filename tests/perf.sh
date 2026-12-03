#!/usr/bin/env bash
# Rendimiento con un video de 10 minutos a 1080p30. Uso: tests/perf.sh <carpeta de trabajo>
media="$1"
root="$(dirname "$0")/.."
report="$media/perf.json"
if [[ -n "${APP:-}" ]]; then launch=("$APP"); else launch=(dotnet "$root/src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll"); fi
rm -f "$report" "$report".mp4
[[ -f "$media/largo.mp4" ]] || ffmpeg -v error -nostdin -y -f lavfi -i "testsrc2=s=1920x1080:r=30:d=600" \
  -f lavfi -i "sine=frequency=300:sample_rate=48000:d=600" -c:v h264_qsv -b:v 8M -g 60 -pix_fmt nv12 -c:a aac -b:a 128k -shortest "$media/largo.mp4"
DOTNET_NOLOGO=1 timeout 1800 "${launch[@]}" --selftest perf "$report" "$media/largo.mp4" || echo "salida $?"
cat "$report"
echo
ls -l "$media/largo.mp4" | awk '{printf "original: %.0f MB\n", $5/1048576}'
