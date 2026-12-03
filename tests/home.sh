#!/usr/bin/env bash
# Pantalla de inicio dentro de la aplicación: crear, guardar, renombrar, duplicar, abrir y borrar.
# Los proyectos de la prueba van junto al informe y los borrados, a la papelera.
# Uso: tests/home.sh <carpeta con los videos de make-media.sh>   (APP="app/Prime Cut Pro.exe" para el publicado)
media="$1"
root="$(dirname "$0")/.."
report="$media/home.json"
if [[ -n "${APP:-}" ]]; then launch=("$APP"); else launch=(dotnet "$root/src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll"); fi
rm -f "$report"
DOTNET_NOLOGO=1 timeout 300 "${launch[@]}" --selftest home "$report" "$media/cfr.mp4" || echo "salida $?"
cat "$report"
echo
