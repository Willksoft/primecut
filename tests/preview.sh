#!/usr/bin/env bash
# Reproduce cortes dentro de la aplicación y comprueba cuadros y sonido (abre una ventana por caso).
# Antes: npm run build (en ui/) y dotnet build -c Release.
# Uso: tests/preview.sh <carpeta con los videos de make-media.sh>
media="$1"
app="$(dirname "$0")/../src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll"
report="$media/preview.json"
run() { # nombre cortes videos...
  local name="$1" cuts="$2"
  shift 2
  local files=()
  for video in "$@"; do files+=("$media/$video"); done
  rm -f "$report"
  echo "=== $name: $* [$cuts]"
  DOTNET_NOLOGO=1 timeout 300 dotnet "$app" --selftest "preview:$cuts" "$report" "${files[@]}" || echo "salida $?"
  python -c "import json,sys; print(json.dumps(json.load(open(sys.argv[1]))))" "$report"
}
# Los cortes caen en cuadros que existen, como hace la interfaz.
run cfr "0:1.5-4.2,0:12.3-15.5,0:25.1-26.4,0:6.1-6.6,0:30-34" cfr.mp4
run mezcla "0:1.5-4.2,1:3-5.5,0:25.1-25.6,1:10-10.5,0:6.1-8@0,1:20-23@0.5" cfr.mp4 other.mp4
run vfr "0:2-4,0:12.1-15,0:26.1-27,0:6.1-6.5,0:30-34" vfr.mp4
n() { awk -v n="$1" 'BEGIN{printf "%.6f", n*1001/30000}'; }
run ntsc "0:$(n 210)-$(n 300),0:$(n 700)-$(n 715),0:$(n 450)-$(n 465),0:$(n 960)-$(n 1050)" ntsc.mp4
# Estos pasan por un proxy: contenedor MKV, HEVC con PCM y GOP abierto.
run mkv "0:2-4,0:12-14" proxy.mkv
run hevc "0:2-4,0:12-14" proxy.mov
run camara "0:2-4,0:12-14" camara.mov
run opengop "0:1.5-4.2,0:12.3-15.5,0:30-34" opengop.mp4
