#!/usr/bin/env bash
# Pistas conectadas: B-roll encima de la principal y música mezclada debajo.
# Comprueba cada cuadro y cada pitido. Uso: tests/tracks.sh <carpeta con los videos de make-media.sh>
set -uo pipefail
media="$1"
cli="$(dirname "$0")/../src/PrimeCut.Cli/bin/Release/net10.0/PrimeCut.Cli.dll"
failed=0

# Principal: cfr 2-12 s. B-roll: other 3-5,5 s en el instante 2,5. Música (audio de ntsc) al 50 % desde 5,5 s.
in=(--in "$media/cfr.mp4" --in "$media/other.mp4" --in "$media/ntsc.mp4")
picture="0:2-4.5,1:3-5.5,0:7-12"
sound=(--audio "0:2-12" --extra "1:3-5.5@2.5,2:0-4@5.5@0.5")

out="$media/tracks.mp4"
rm -f "$out"
dotnet "$cli" export "$out" "${in[@]}" --cuts "$picture" "${sound[@]}" || failed=1
dotnet "$cli" verify "$out" "${in[@]}" --cuts "$picture" "${sound[@]}" --beeps || failed=1

echo "casos con fallo: $failed"
exit "$failed"
