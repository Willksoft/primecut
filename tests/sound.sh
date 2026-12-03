#!/usr/bin/env bash
# Dentro de la aplicación: igualar volumen, puntos, medidor, voz en off y reducir ruido; después mide.
# Uso: tests/sound.sh <carpeta de trabajo>
media="$1"
root="$(dirname "$0")/.."
report="$media/sound.json"
if [[ -n "${APP:-}" ]]; then launch=("$APP"); else launch=(dotnet "$root/src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll"); fi
rm -rf "$report" "$report.mp4" "$media/generados"
make() { ffmpeg -v error -nostdin -y "$@"; }
tone() { make -f lavfi -i "color=gray:s=640x360:r=30:d=8" -f lavfi -i "sine=frequency=$2:sample_rate=48000:duration=8" -af "volume=$3" -c:v libx264 -preset veryfast -pix_fmt yuv420p -g 30 -c:a aac "$1"; }
[[ -f "$media/quiet.mp4" ]] || tone "$media/quiet.mp4" 300 0.4
[[ -f "$media/loud.mp4" ]] || tone "$media/loud.mp4" 300 6
[[ -f "$media/ruido.wav" ]] || make -f lavfi -i "sine=frequency=300:sample_rate=48000:duration=8" -f lavfi -i "anoisesrc=color=white:amplitude=0.05:sample_rate=48000:duration=8" -filter_complex "amix=inputs=2:normalize=0" "$media/ruido.wav"
DOTNET_NOLOGO=1 timeout 400 "${launch[@]}" --selftest sound "$report" "$media/quiet.mp4" "$media/loud.mp4" "$media/ruido.wav" || echo "salida $?"
cat "$report"
echo
level() { ffmpeg -nostdin -hide_banner -ss "$2" -t "$3" -i "$1" -vn -af "${4:-anull},volumedetect" -f null - 2>&1 | grep mean_volume | sed 's/.*mean_volume: //'; }
out="$report.mp4"
echo "igualados: flojo (0,5-1,5 s) $(level "$out" 0.5 1) · fuerte (12,5-14 s) $(level "$out" 12.5 1.5 "bandpass=f=300:width_type=q:w=8")"
echo "punto de volumen a cero (5 s): $(level "$out" 4.5 1)"
echo "voz en off a 1000 Hz (10,5 s): $(level "$out" 10.5 1 "bandpass=f=1000:width_type=q:w=10,bandpass=f=1000:width_type=q:w=10") · sin voz (1 s): $(level "$out" 0.5 1 "bandpass=f=1000:width_type=q:w=10,bandpass=f=1000:width_type=q:w=10")"
clean="$(ls "$media"/generados/*"sin ruido"* | head -1)"
echo "ruido por encima de 3 kHz: antes $(level "$media/ruido.wav" 2 4 highpass=f=3000) · después $(level "$clean" 2 4 highpass=f=3000)"
