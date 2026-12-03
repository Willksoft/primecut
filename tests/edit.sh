#!/usr/bin/env bash
# Edita dos videos solo con el teclado dentro de la aplicación, exporta y verifica el archivo.
# Antes: npm run build (en ui/) y dotnet build -c Release.
# Uso: tests/edit.sh <carpeta con los videos de make-media.sh>
media="$1"
root="$(dirname "$0")/.."
report="$media/edit.json"
rm -f "$report" "$report.mp4"
DOTNET_NOLOGO=1 timeout 300 dotnet "$root/src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll" \
  --selftest edit "$report" "$media/cfr.mp4" "$media/other.mp4" || echo "salida $?"
cat "$report"
echo
echo "--- archivo exportado"
dotnet "$root/src/PrimeCut.Cli/bin/Release/net10.0/PrimeCut.Cli.dll" verify "$report.mp4" \
  --in "$media/cfr.mp4" --in "$media/other.mp4" --cuts "0:0-2,0:5-8,1:0-5,0:0-2@0" --beeps
