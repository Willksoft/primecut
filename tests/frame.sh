#!/usr/bin/env bash
# Dentro de la aplicación: formato, velocidad, imagen sobre imagen, fotos, congelar, invertir y
# archivos movidos; después revisa los colores de lo exportado.
# Uso: tests/frame.sh <carpeta de trabajo>   (APP="app/Prime Cut Pro.exe" para el publicado)
media="$1"
root="$(dirname "$0")/.."
report="$media/frame.json"
if [[ -n "${APP:-}" ]]; then launch=("$APP"); else launch=(dotnet "$root/src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll"); fi
rm -rf "$report" "$report.mp4" "$report.mkv" "$report.mov" "$report.primecut" "$media/generados"
make() { ffmpeg -v error -nostdin -y "$@"; }
[[ -f "$media/a.mp4" ]] || make -f lavfi -i "color=red:s=640x360:r=30:d=5" -f lavfi -i "color=lime:s=640x360:r=30:d=5" \
  -f lavfi -i "sine=frequency=300:sample_rate=48000:duration=10" -filter_complex "[0][1]concat=n=2:v=1:a=0[v]" \
  -map "[v]" -map 2:a -c:v libx264 -preset veryfast -pix_fmt yuv420p -g 30 -c:a aac "$media/a.mp4"
[[ -f "$media/b.mp4" ]] || make -f lavfi -i "color=blue:s=640x360:r=30:d=6" -c:v libx264 -preset veryfast -pix_fmt yuv420p -g 30 "$media/b.mp4"
[[ -f "$media/logo.png" ]] || make -f lavfi -i "color=yellow:s=200x200,format=rgba,pad=300:300:50:50:color=black@0" -frames:v 1 "$media/logo.png"
# Video grabado girado: se ve azul arriba y rojo abajo.
[[ -f "$media/girado.mp4" ]] || { make -f lavfi -i "color=red:s=320x360:r=30:d=5" -f lavfi -i "color=blue:s=320x360:r=30:d=5"   -filter_complex "[0][1]hstack[v]" -map "[v]" -c:v libx264 -preset veryfast -pix_fmt yuv420p -g 30 "$media/sin-girar.mp4"
  make -display_rotation 90 -i "$media/sin-girar.mp4" -c copy "$media/girado.mp4"; }
# Foto tumbada con la orientación anotada, como las de un móvil.
[[ -f "$media/foto.jpg" ]] || python -c "
from PIL import Image
image = Image.new('RGB', (400, 200), (200, 40, 40))
exif = Image.Exif(); exif[274] = 6
image.save(r'$(cygpath -w "$media/foto.jpg")', exif=exif)
"
# Un proyecto que apunta a un video que ya no existe.
cat > "$report.primecut" <<'EOF'
{"version":1,"media":["C:\\no-existe\\perdido.mp4"],"clips":[{"media":0,"from":0,"to":3,"volume":1,"muted":false},{"media":0,"from":5,"to":7,"volume":1,"muted":false}]}
EOF
cp "$report.primecut" "$media/perdido.primecut"
DOTNET_NOLOGO=1 timeout 400 "${launch[@]}" --selftest frame "$report" "$media/a.mp4" "$media/b.mp4" "$media/logo.png" "$media/foto.jpg" "$media/girado.mp4" || echo "salida $?"
cat "$report"
echo
# Color en un punto (fracciones del cuadro) de un instante.
color() { ffmpeg -v error -nostdin -ss "$2" -i "$1" -frames:v 1 -vf "crop=2:2:iw*$3:ih*$4,scale=1:1,format=rgb24" -f rawvideo - | od -An -tu1 | tr -s ' ' ','; }
out="$report.mp4"
echo "capas: $(ffprobe -v error -show_entries stream=width,height -select_streams v -of csv=p=0 "$out" | tr -d '\r'), $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out" | tr -d '\r') s (esperado 640,360 y 5)"
echo "  1 s centro $(color "$out" 1 0.5 0.5) (rojo) · video pequeño $(color "$out" 1 0.8 0.8) (azul) · logo $(color "$out" 1 0.2 0.25) (amarillo) · borde del logo $(color "$out" 1 0.085 0.25) (rojo)"
echo "  3 s centro $(color "$out" 3 0.5 0.5) (verde: va a 2x)"
vertical="$report.mkv"
echo "vertical: $(ffprobe -v error -show_entries stream=width,height -select_streams v -of csv=p=0 "$vertical" | tr -d '\r') (esperado 1080,1920) · centro $(color "$vertical" 1 0.5 0.5) · arriba $(color "$vertical" 1 0.5 0.05) (negro)"
echo "girado recortado: $(ffprobe -v error -show_entries stream=width,height -select_streams v -of csv=p=0 "$report.mov" | tr -d '') (esperado 360,640) · centro $(color "$report.mov" 1 0.5 0.5) (rojo) · arriba $(color "$report.mov" 1 0.5 0.05) (negro)"
echo "sonido a 2x: $(ffmpeg -nostdin -hide_banner -ss 4.5 -t 0.4 -i "$out" -af volumedetect -f null - 2>&1 | grep mean_volume | sed 's/.*mean_volume: //') al final"
grep -q '"items"' "$report.primecut" && grep -q 'perdido.mp4' "$report.primecut" && echo "proyecto guardado: conserva el archivo que faltaba" || echo "FALLA: se perdió la ruta"
