#!/usr/bin/env bash
# Dentro de la aplicación: fundidos, música que baja con la voz, copiar/pegar y pistas; revisa el archivo.
# Uso: tests/extras.sh <carpeta de trabajo>   (APP="app/Prime Cut Pro.exe" para el publicado)
media="$1"
root="$(dirname "$0")/.."
report="$media/extras.json"
if [[ -n "${APP:-}" ]]; then launch=("$APP"); else launch=(dotnet "$root/src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll"); fi
rm -f "$report" "$report.mp4"
# Video de 12 s con "voz" (300 Hz) en 2-4, 6-8 y 10-12 s, y música de 1000 Hz.
[[ -f "$media/voz.mp4" ]] || ffmpeg -v error -nostdin -f lavfi -i "testsrc2=size=640x360:rate=30:duration=12" \
  -f lavfi -i "aevalsrc='0.3*sin(2*PI*300*t)*(between(t,2,4)+between(t,6,8)+gte(t,10))':s=48000:d=12" \
  -c:v libx264 -preset veryfast -pix_fmt yuv420p -g 30 -c:a aac -shortest "$media/voz.mp4"
[[ -f "$media/musica.wav" ]] || ffmpeg -v error -nostdin -f lavfi -i "sine=frequency=1000:sample_rate=48000:duration=30" "$media/musica.wav"
DOTNET_NOLOGO=1 timeout 400 "${launch[@]}" --selftest extras "$report" "$media/voz.mp4" "$media/musica.wav" || echo "salida $?"
cat "$report"
echo
out="$report.mp4"
level() { ffmpeg -nostdin -hide_banner -ss "$1" -t "$2" -i "$out" -af "bandpass=f=$3:width_type=q:w=10,bandpass=f=$3:width_type=q:w=10,volumedetect" -f null - 2>&1 | grep mean_volume | sed 's/.*mean_volume: //'; }
echo "música: fundido (0,05 s) $(level 0.05 0.15 1000) · plena (1,3 s) $(level 1.3 0.4 1000) · con voz (3 s) $(level 2.8 0.6 1000) · entre frases (5 s) $(level 4.8 0.4 1000)"
echo "voz: antes del fundido (10,1 s) $(level 10.1 0.2 300) · casi al final (11,75 s) $(level 11.75 0.2 300)"
