#!/usr/bin/env bash
# Vuelve a tomar las fotos de la interfaz que usa la «Promo de Prime Cut Pro». Se ejecuta cuando la
# interfaz cambie, con la aplicación ya compilada (npm run build + dotnet build -c Release):
#
#   bash tools/capturas-promo.sh
#
# Monta un proyecto de ejemplo con biblioteca-mocks, abre la aplicación en modo prueba (su propio
# perfil: no toca tus proyectos) y deja las fotos en ui/public/promo/app. Después hay que compilar
# otra vez. Si la interfaz cambió de sitio, revisa las coordenadas de ui/src/media/promo.ts.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd -W 2>/dev/null || pwd)"
mocks="$root/biblioteca-mocks"
work="$(mktemp -d)"
work="$(cd "$work" && pwd -W 2>/dev/null || pwd)"
music="$HOME/Documents/Prime Cut Pro/Sonidos/Música/Presentación de producto.mp3"
app="$root/src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll"
mkdir -p "$work/mock" "$work/shots/sonidos"
cp -r "$HOME/Documents/Prime Cut Pro/Sonidos/." "$work/shots/sonidos/"

# Cinco clips cortos con movimiento, hechos con las fotos, para llenar el timeline.
clip() { # nombre, foto, segundos, desde (en la música), acercamiento
  ffmpeg -v error -y -loop 1 -i "$2" -ss "$4" -t "$3" -i "$music" \
    -vf "scale=2560:1440,zoompan=z='1+$5*on/($3*30)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1280x720:fps=30,format=yuv420p" \
    -t "$3" -r 30 -c:v libx264 -preset veryfast -crf 20 -c:a aac -b:a 128k -shortest "$work/mock/$1.mp4"
}
photo() { echo "$mocks/$1/horizontal/$(basename "$1")-1280x720.webp"; }
clip "Entrevista" "$(photo personas/mujer-telefono)" 7 0 0.14
clip "Cafetería" "$(photo personas/amigos-cafeteria)" 5 4 0.18
clip "Producto" "$(photo productos/audifonos)" 4 8 0.22
clip "Paisaje" "$(photo paisajes/lago-montana)" 5 11 0.12
clip "Cierre" "$(photo lugares/calle-cafeterias)" 5 15 0.1
cp "$music" "$work/mock/Música.mp3"

photos=()
for p in productos/audifonos productos/cuidado-piel comida/ensalada personas/mujer-parque personas/hombre-telefono paisajes/lago-montana \
  paisajes/playa-tropical naturaleza/ramo-flores usuarios/usuario-movil trabajadores/agente-atencion-mujer frutas/frutos-rojos hogar/sala-moderna; do
  photos+=("$(photo "$p")")
done

dotnet "$app" --selftest promo "$work/shots/report.json" "$work/mock/Entrevista.mp4" "$work/mock/Cafetería.mp4" "$work/mock/Producto.mp4" \
  "$work/mock/Paisaje.mp4" "$work/mock/Cierre.mp4" "$work/mock/Música.mp3" "${photos[@]}"

for name in medios antes cortado elegido quitado exportar plantilla inicio animar color audio sonido p-productos p-carruseles p-cristal p-datos p-transiciones p-efectos p-luts p-formas p-textos p-sonidos; do
  cp "$work/shots/$name.webp" "$root/ui/public/promo/app/$name.webp"
done
echo "Fotos nuevas en ui/public/promo/app. Informe de posiciones: $work/shots/report.json"
