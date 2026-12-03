#!/usr/bin/env bash
# Dentro de la aplicación: B-roll y música puestos con el teclado, vista previa y dos exportaciones.
# Uso: tests/tracks-app.sh <carpeta con los videos de make-media.sh>   (APP="app/Prime Cut Pro.exe" para el publicado)
media="$1"
root="$(dirname "$0")/.."
report="$media/tracks.json"
if [[ -n "${APP:-}" ]]; then launch=("$APP"); else launch=(dotnet "$root/src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll"); fi
rm -f "$report" "$report.mp4" "$report.mkv"
DOTNET_NOLOGO=1 timeout 400 "${launch[@]}" --selftest tracks "$report" \
  "$media/cfr.mp4" "$media/other.mp4" "$media/music.mp3" || echo "salida $?"
cat "$report"
echo
# ntsc.mp4 lleva el mismo pitido por segundo que music.mp3: sirve de referencia para el verificador.
for out in "$report.mp4" "$report.mkv"; do
  echo "--- ${out##*/}"
  dotnet "$root/src/PrimeCut.Cli/bin/Release/net10.0/PrimeCut.Cli.dll" verify "$out" \
    --in "$media/cfr.mp4" --in "$media/other.mp4" --in "$media/ntsc.mp4" \
    --cuts "0:2-4.5,1:0-2.5,0:7-12" --audio "0:2-12" --extra "1:0-2.5@2.5,2:0-4.5@5.5" --beeps
done
