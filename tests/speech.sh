#!/usr/bin/env bash
# Dentro de la aplicación: escribe solos los subtítulos de una charla en español de unos 45 s.
# Necesita el modelo de voz descargado y la voz "Helena" de Windows para crear la charla.
# Uso: tests/speech.sh <carpeta de trabajo>   (APP="app/Prime Cut Pro.exe" para el publicado)
media="$1"
root="$(dirname "$0")/.."
report="$media/speech.json"
if [[ -n "${APP:-}" ]]; then launch=("$APP"); else launch=(dotnet "$root/src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll"); fi
rm -f "$report"
if [[ ! -f "$media/charla.mp4" ]]; then
  MEDIA="$(cygpath -w "$media")" powershell -NoProfile -Command '
    Add-Type -AssemblyName System.Speech
    $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
    $s.SelectVoice("Microsoft Helena Desktop")
    $p = New-Object System.Speech.Synthesis.PromptBuilder([Globalization.CultureInfo]"es-ES")
    $p.AppendText("Hola, bienvenidos a mi canal.")
    $p.AppendBreak([TimeSpan]::FromSeconds(1.2))
    $p.AppendText("Hoy vamos a aprender a editar videos desde el principio.")
    $p.AppendBreak([TimeSpan]::FromSeconds(1.2))
    $p.AppendText("Primero importamos el archivo y después cortamos las partes que sobran.")
    $p.AppendBreak([TimeSpan]::FromSeconds(1.2))
    $p.AppendText("Luego añadimos música de fondo y bajamos el volumen cuando alguien habla.")
    $p.AppendBreak([TimeSpan]::FromSeconds(1.2))
    $p.AppendText("También podemos poner un título al comienzo y subtítulos en la parte de abajo.")
    $p.AppendBreak([TimeSpan]::FromSeconds(1.2))
    $p.AppendText("Si grabaste con dos cámaras, el programa las sincroniza usando el sonido.")
    $p.AppendBreak([TimeSpan]::FromSeconds(1.2))
    $p.AppendText("Al final exportamos el resultado en el formato que más nos convenga.")
    $p.AppendBreak([TimeSpan]::FromSeconds(1.2))
    $p.AppendText("Gracias por ver este video y nos vemos la próxima semana.")
    $s.SetOutputToWaveFile("$env:MEDIA\charla.wav")
    $s.Speak($p)
    $s.Dispose()'
  ffmpeg -v error -nostdin -y -f lavfi -i "color=0x6080A0:s=640x360:r=30" -i "$media/charla.wav" \
    -c:v libx264 -preset veryfast -pix_fmt yuv420p -g 30 -c:a aac -ar 48000 -shortest "$media/charla.mp4"
fi
DOTNET_NOLOGO=1 timeout 700 "${launch[@]}" --selftest speech "$report" "$media/charla.mp4" || echo "salida $?"
cat "$report"
echo
echo "dicho: Hola, bienvenidos a mi canal. / Hoy vamos a aprender a editar videos desde el principio. / Primero importamos el archivo y después cortamos las partes que sobran. / Luego añadimos música de fondo y bajamos el volumen cuando alguien habla. / También podemos poner un título al comienzo y subtítulos en la parte de abajo. / Si grabaste con dos cámaras, el programa las sincroniza usando el sonido. / Al final exportamos el resultado en el formato que más nos convenga. / Gracias por ver este video y nos vemos la próxima semana."
