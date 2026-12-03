#!/usr/bin/env bash
# Exporta en todos los formatos mezclando fuentes distintas y comprueba cada archivo.
# Antes: dotnet build -c Release. Uso: tests/formats.sh <carpeta con los videos de make-media.sh>
set -uo pipefail
media="$1"
cli="$(dirname "$0")/../src/PrimeCut.Cli/bin/Release/net10.0/PrimeCut.Cli.dll"
failed=0
# Tres clips de 2 s: MP4 1080p, HEVC en MOV con audio PCM y un vertical girado. Total 6 s.
inputs=(--in "$media/cfr.mp4" --in "$media/proxy.mov" --in "$media/rotated.mp4")
cuts="0:2-4,1:5-7,2:8-10@0.5"

check() { # archivo codec_video tamaño codec_audio [opciones de render...]
  local out="$media/fmt_$1" codec="$2" size="$3" audio="$4"
  shift 4
  rm -f "$out"
  local log
  if ! log=$(dotnet "$cli" render "$out" "${inputs[@]}" --cuts "$cuts" "$@" 2>&1); then
    echo "FALLA $(basename "$out"): ${log:0:300}"
    failed=$((failed + 1))
    return
  fi
  local video sound duration errors
  video=$(ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height -of csv=p=0 "$out" | head -1 | tr -d '\r')
  sound=$(ffprobe -v error -select_streams a:0 -show_entries stream=codec_name -of csv=p=0 "$out" | head -1 | tr -d '\r,')
  duration=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out" | tr -d '\r')
  errors=$(ffmpeg -v error -nostdin -i "$out" -f null - 2>&1 | head -2)
  local expected=""
  [[ -n "$codec" ]] && expected="$codec,${size/x/,}"
  local ok=1
  [[ "${video%,}" == "$expected" ]] || ok=0
  [[ "$sound" == "$audio" ]] || ok=0
  awk -v d="$duration" 'BEGIN { exit !(d > 5.85 && d < 6.15) }' || ok=0
  [[ -z "$errors" ]] || ok=0
  if [[ $ok == 1 ]]; then
    echo "ok    $(basename "$out"): ${video:-sin video} ${sound:-sin audio} ${duration}s · $log"
  else
    echo "FALLA $(basename "$out"): video='$video' (esperado '$expected') audio='$sound' (esperado '$audio') dur=$duration $errors"
    failed=$((failed + 1))
  fi
}

check h264.mp4    h264     1920x1080 aac
check hevc.mp4    hevc     1920x1080 aac        --codec hevc
check av1.mp4     av1      1280x720  aac        --codec av1 --size 1280x720
check h264.mov    h264     1920x1080 aac        --codec h264
check prores.mov  prores   1280x720  pcm_s16le  --codec prores --size 1280x720
check dnxhr.mov   dnxhd    1280x720  pcm_s16le  --codec dnxhr --size 1280x720
check dnxhr.mxf   dnxhd    1920x1080 pcm_s16le  --codec dnxhr
check h264.mkv    h264     1280x720  aac        --size 1280x720 --quality light
check vp9.mkv     vp9      1280x720  aac        --codec vp9 --size 1280x720
check vp9.webm    vp9      1280x720  opus       --codec vp9 --size 1280x720
check mpeg4.avi   mpeg4    1280x720  mp3        --codec mpeg4 --size 1280x720
check anim.gif    gif      640x360   ""
check vertical.mp4 h264    1080x1920 aac        --size 1080x1920 --fill
check square.mp4  h264     1080x1080 aac        --size 1080x1080 --fps 25
check mbps.mp4    h264     1280x720  aac        --size 1280x720 --mbps 2 --akbps 128
check x264.mp4    hevc     1280x720  aac        --codec hevc --size 1280x720 --mbps 3
check audio.mp3   ""       ""        mp3
check audio.m4a   ""       ""        aac
check audio.wav   ""       ""        pcm_s16le
check audio.flac  ""       ""        flac
check audio.opus  ""       ""        opus

echo
echo "formatos con fallo: $failed"
exit "$failed"
