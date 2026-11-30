#!/usr/bin/env bash
# Genera videos de prueba. Cada cuadro lleva su número en binario (12 cajas arriba)
# y el audio un pitido en cada segundo exacto.
# Uso: tests/make-media.sh <carpeta> [segundos]
set -euo pipefail
out="$1"
seconds="${2:-40}"
mkdir -p "$out"

barcode="drawbox=x=30:y=30:w=1220:h=100:color=black:t=fill"
for bit in $(seq 0 11); do
  barcode="$barcode,drawbox=x=$((40 + bit * 100)):y=40:w=80:h=80:color=white:t=fill:enable='mod(floor(n/$((1 << bit))),2)'"
done
video="testsrc2=size=1920x1080:rate=30,$barcode,format=yuv420p"
audio="aevalsrc='if(lt(mod(t,1),0.02),0.8*sin(2*PI*1000*t),0)':s=48000"
ff() { ffmpeg -hide_banner -loglevel error -nostdin -y "$@"; }
inputs=(-f lavfi -i "$video" -f lavfi -i "$audio" -t "$seconds")

# 1. H.264 típico: B-frames, keyframe cada 2 s.
ff "${inputs[@]}" -c:v libx264 -preset veryfast -b:v 8M -g 60 -c:a aac "$out/cfr.mp4"
# 2. Codificado por hardware (Quick Sync): parámetros H.264 distintos a los de x264.
ff "${inputs[@]}" -c:v h264_qsv -b:v 8M -g 60 -c:a aac "$out/qsv.mp4"
# 3. Como un móvil: fps variable, sin B-frames.
ff "${inputs[@]}" -vf "select='not(eq(mod(n,7),3)+eq(mod(n,31),11))'" -fps_mode vfr \
  -c:v libx264 -preset veryfast -b:v 8M -g 60 -bf 0 -c:a aac "$out/vfr.mp4"
# 4. 29,97 fps con GOP largo.
ff -f lavfi -i "testsrc2=size=1920x1080:rate=30000/1001,$barcode,format=yuv420p" -f lavfi -i "$audio" -t "$seconds" \
  -c:v libx264 -preset veryfast -b:v 8M -g 240 -c:a aac "$out/ntsc.mp4"
# 5. GOP abierto: no se puede copiar desde cualquier keyframe.
ff "${inputs[@]}" -c:v libx264 -preset veryfast -b:v 8M -x264-params "open-gop=1:keyint=60:bframes=3" -c:a aac "$out/opengop.mp4"
# 6. Vertical por metadatos de rotación.
ff -display_rotation 90 -i "$out/cfr.mp4" -c copy "$out/rotated.mp4"
# 7. Segunda fuente compatible: sus cuadros se numeran desde 2048; otro perfil, GOP y audio estéreo 44,1 kHz.
barcode_b="drawbox=x=30:y=30:w=1220:h=100:color=black:t=fill"
for bit in $(seq 0 11); do
  barcode_b="$barcode_b,drawbox=x=$((40 + bit * 100)):y=40:w=80:h=80:color=white:t=fill:enable='mod(floor((n+2048)/$((1 << bit))),2)'"
done
ff -f lavfi -i "testsrc2=size=1920x1080:rate=30,$barcode_b,format=yuv420p" -f lavfi -i "$audio" -t "$seconds" -af "pan=stereo|c0=c0|c1=c0" \
  -c:v libx264 -preset veryfast -profile:v main -b:v 6M -g 45 -c:a aac -ar 44100 "$out/other.mp4"
# 8. Sin pista de audio.
ff -i "$out/other.mp4" -map 0:v:0 -c copy "$out/silent.mp4"
ff -f lavfi -i "$audio" -t 20 -c:a libmp3lame -q:a 4 "$out/music.mp3"
# 9. Formatos que la vista previa no lee tal cual (se prueba el proxy).
ff -t 20 -i "$out/cfr.mp4" -c copy "$out/proxy.mkv"
ff -t 20 -i "$out/cfr.mp4" -c:v libx265 -preset ultrafast -x265-params log-level=error -tag:v hvc1 -c:a pcm_s16le "$out/proxy.mov"
# Como una cámara: la imagen sirve, el sonido (PCM) no. Se copia la imagen y solo se convierte el audio.
ff -t 20 -i "$out/cfr.mp4" -c:v copy -c:a pcm_s16le "$out/camara.mov"
# 10. Como un móvil real: instantes irregulares (hasta 16 ms de desfase sobre 30 fps).
ff -i "$out/cfr.mp4" -t 20 -vf "settb=1/90000,setpts=PTS+random(0)*1440" -fps_mode passthrough -enc_time_base 1/90000   -c:v libx264 -preset veryfast -b:v 8M -g 60 -bf 0 -c:a copy "$out/jitter.mp4"
