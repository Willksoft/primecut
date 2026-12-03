#!/usr/bin/env bash
# Dentro de la aplicación: tema, atajos, letras, capítulos y la cola que sobrevive al cierre.
# Uso: tests/more.sh <carpeta de trabajo, con a.mp4 y b.mp4 de tests/frame.sh>
media="$1"
root="$(dirname "$0")/.."
if [[ -n "${APP:-}" ]]; then launch=("$APP"); else launch=(dotnet "$root/src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll"); fi
run() {
  local report="$media/$1.json"
  rm -f "$report" "$report".{mp4,mov,mkv,webm}
  DOTNET_NOLOGO=1 timeout 400 "${launch[@]}" --selftest "$1" "$report" "$media/$2" || echo "salida $?"
  cat "$report"
  echo
}
chapters() { ffprobe -v error -show_chapters -of default=noprint_wrappers=1 "$1" | tr -d '\r' | grep -E "^(start_time|TAG:title)" | paste -sd' ' -; }
run more a.mp4
echo "capítulos sin recodificar: $(chapters "$media/more.json.mp4")"
echo "capítulos HEVC: $(chapters "$media/more.json.mov") · etiqueta $(ffprobe -v error -select_streams v -show_entries stream=codec_tag_string -of csv=p=0 "$media/more.json.mov" | tr -d '\r') (esperado hvc1)"
run queue-save a.mp4
run queue-run b.mp4
for f in mkv webm; do echo "cola $f: $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$media/queue-run.json.$f" | tr -d '\r') s · $(chapters "$media/queue-run.json.$f")"; done
