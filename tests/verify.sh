#!/usr/bin/env bash
# Exporta y comprueba cada caso cuadro a cuadro.
# Uso: tests/verify.sh <carpeta con los videos de make-media.sh>
set -uo pipefail
media="$1"
cli="$(dirname "$0")/../src/PrimeCut.Cli/bin/Release/net10.0/PrimeCut.Cli.dll"
failed=0

check() { # nombre modo cortes videos...
  local name="$1" mode="$2" cuts="$3"
  shift 3
  local out="$media/out_$name.mp4" inputs=()
  for video in "$@"; do
    [[ "$video" == *.* ]] || video="$video.mp4"
    inputs+=(--in "$media/$video")
  done
  echo "=== $name: $* [$mode] $cuts"
  rm -f "$out"
  dotnet "$cli" export "$out" "${inputs[@]}" --cuts "$cuts" --mode "$mode" || { failed=$((failed + 1)); return; }
  dotnet "$cli" verify "$out" "${inputs[@]}" --cuts "$cuts" --mode "$mode" --beeps || failed=$((failed + 1))
}

cuts="1.5-7.2,12.3-20.5,25.1-26.4,30.0-39.9"
check cfr      smart   "$cuts" cfr
check qsv      smart   "$cuts" qsv
check vfr      smart   "$cuts" vfr
check ntsc     smart   "3.2-11.7,15.0-31.4,33.3-38" ntsc
check opengop  smart   "$cuts" opengop
check rotated  smart   "$cuts" rotated
check reorder  smart   "20.5-26.1,3.3-9.9,0-2.7" cfr
check splits   smart   "2-5,5-9.5,9.5-14" cfr
check instant  instant "$cuts" cfr
# Varias fuentes: otro codificador, otro GOP, sin B-frames, audio estéreo a 44,1 kHz y sin audio.
check mezcla   smart   "0:2.5-9.4,1:3.2-12.7,2:5-11,0:20.5-24" cfr other vfr
check volumen  smart   "2-8.5@0.5,8.5-14@0,14-19@1.5,19-25" cfr
check mudo     smart   "0:2.5-8.4,1:3.2-9.7,0:15-19" cfr silent
check mkv      smart   "2.5-8.4,11.3-17.9" proxy.mkv
check irregular smart  "2.5-8.4,11.3-17.9" jitter
check muchos   smart   "$(for i in $(seq 0 59); do awk -v i="$i" 'BEGIN{printf "%.2f-%.2f,", i*0.6+0.1, i*0.6+0.5}'; done | sed 's/,$//')" cfr

echo
echo "casos con fallo: $failed"
exit "$failed"
