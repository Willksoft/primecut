#!/usr/bin/env bash
# Instala el .dmg en este Mac y la abre, para no publicar una que no arranca (así salió la 1.10.0: con la firma rota,
# macOS la daba por dañada). Comprueba la firma, FFmpeg, whisper-cli y que la ventana enseña la interfaz. Deja capturas.
# Pensado para el Mac de GitHub: reemplaza la aplicación instalada.
#
#   mac/comprobar.sh PrimeCutPro-x.y.z-mac-arm64.dmg capturas
set -euo pipefail

dmg=${1:?Di qué .dmg}
mkdir -p "${2:?Di dónde dejar las capturas}"
capturas=$(cd "$2" && pwd)
app="/Applications/Prime Cut Pro.app"
host="$app/Contents/Resources/host"
montada=$(mktemp -d)
fallo() { echo "FALLA: $*" >&2; exit 1; }

hdiutil attach -quiet -nobrowse -mountpoint "$montada" "$dmg"
rm -rf "$app"
ditto "$montada/Prime Cut Pro.app" "$app"
hdiutil detach -quiet "$montada"

echo '== Firma'
codesign --verify --deep --strict --verbose=1 "$app" || fallo 'la firma está rota: macOS diría que está dañada'
# El .zip es el que baja la aplicación al actualizarse.
suelta=$(mktemp -d)
ditto -x -k "${dmg%.dmg}.zip" "$suelta"
codesign --verify --deep --strict "$suelta/Prime Cut Pro.app" || fallo 'la firma del .zip está rota'
rm -rf "$suelta"

echo '== FFmpeg y voz a texto'
"$host/ffmpeg" -hide_banner -filters > "$capturas/filtros.txt" 2>&1
grep -qw zscale "$capturas/filtros.txt" || fallo 'este FFmpeg no trae zscale'
"$host/ffmpeg" -v error -y -f lavfi -i testsrc2=s=640x360:d=1 -f lavfi -i sine=d=1 -c:v libx264 -c:a aac "$capturas/prueba.mp4"
"$host/ffprobe" -v error -show_entries stream=codec_name -of csv=p=0 "$capturas/prueba.mp4"
"$host/whisper-cli" --help > /dev/null 2>&1 || fallo 'whisper-cli no arranca'
rm -f "$capturas/filtros.txt" "$capturas/prueba.mp4"

echo '== Ventana'
inicio=$(date +%s)
open "$app" --args --remote-debugging-port=9333
node "$(dirname "$0")/comprobar-ventana.mjs" 9333 120 || { screencapture -x "$capturas/ventana.png"; pgrep -fl PrimeCutPro || true; fallo 'la ventana no enseña la interfaz'; }
echo "Abierta en $(( $(date +%s) - inicio )) s"
sleep 5
screencapture -x "$capturas/ventana.png"

echo '== Funciones'
medios=$(mktemp -d)
voz=$(say -v '?' | awk '/es_(ES|MX)/ { sub(/ +es_.*/, ""); print; exit }')
say ${voz:+-v "$voz"} -o "$medios/voz.aiff" 'Hola, bienvenidos a la prueba. Hoy vamos a crear un video con textos, música y mucho movimiento.'
"$host/ffmpeg" -v error -y -f lavfi -i testsrc2=s=1280x720:r=30:d=8 -i "$medios/voz.aiff" -filter_complex '[1:a]apad[a]' -map 0:v -map '[a]' -t 8 -c:v libx264 -pix_fmt yuv420p -c:a aac "$medios/toma.mp4"
"$host/ffmpeg" -v error -y -f lavfi -i mandelbrot=s=1200x800 -frames:v 1 "$medios/Foto Ñandú.png"
"$host/ffmpeg" -v error -y -f lavfi -i sine=440:d=10 -c:a aac "$medios/Canción.m4a"
funciones=0
node "$(dirname "$0")/comprobar-funciones.mjs" 9333 "$medios" "$capturas" "$host" || funciones=1
# macOS no tiene que haber pedido ningún permiso: nadie ha grabado nada.
screencapture -x "$capturas/tras-funciones.png"
echo '== Permisos que pidió macOS'
log show --last 25m --style compact --predicate 'subsystem == "com.apple.TCC" AND eventMessage CONTAINS "AUTHREQ_PROMPTING"' 2> /dev/null | grep -i -E 'primecut|prime cut' | cut -c 1-260 | head -12 || true

echo '== Actualizarse sola'
actualizar=0
bash "$(dirname "$0")/comprobar-actualizacion.sh" "$app" "$capturas" || actualizar=1

echo '== Como la verá quien la baje con Safari'
xattr -w com.apple.quarantine "0083;$(printf '%x' "$(date +%s)");Safari;$(uuidgen)" "$app"
open "$app" & sleep 12
screencapture -x "$capturas/primera-vez.png"
kill %1 2> /dev/null || true
xattr -d com.apple.quarantine "$app" || true
[ $funciones = 0 ] || fallo 'alguna función no va: mira resultados.txt'
[ $actualizar = 0 ] || fallo 'no se actualiza sola'
echo 'Todo bien'
