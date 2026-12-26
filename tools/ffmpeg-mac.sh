#!/usr/bin/env bash
# El FFmpeg que va dentro de la versión de Mac (ffmpeg y ffprobe, un ejecutable cada uno, sin dependencias): así no hace
# falta Homebrew. Sale de https://ffmpeg.martin-riedl.de y se comprueba su huella, como el de Windows (tools/ffmpeg.ps1).
#
#   tools/ffmpeg-mac.sh arm64|x64 carpeta/donde/dejarlo
set -euo pipefail

VERSION=9.1
arch=${1:?Di la arquitectura: arm64 o x64}
destino=$(mkdir -p "${2:?Di en qué carpeta dejarlo}" && cd "$2" && pwd)

case "$arch" in
  arm64)
    base=https://ffmpeg.martin-riedl.de/download/macos/arm64/1795207104_$VERSION
    huella_ffmpeg=1f66e9a690a7f1c9e60b012379f8869c11818d1797f45b21dbb2f2564ba61ae1
    huella_ffprobe=6ef2df5f575042923a28537ab37adf936f28bf3e7b85de23a1447ed447ec1dbd
    ;;
  x64)
    base=https://ffmpeg.martin-riedl.de/download/macos/amd64/1795212433_$VERSION
    huella_ffmpeg=35b3d82cccc2c1d644d49d15f5e57eb913a08ef68f798042c90eecec62c51f1e
    huella_ffprobe=41ca7b7cba7992e33f1da3f1bf54db8ec103a4d387b1bfac3162062e8b1074ad
    ;;
  *) echo "Arquitectura desconocida: $arch" >&2; exit 1 ;;
esac

trabajo=$(mktemp -d)
trap 'rm -rf "$trabajo"' EXIT
traer() {
  curl --fail --location --silent --show-error --retry 3 -o "$trabajo/$1.zip" "$base/$1.zip"
  echo "$2  $trabajo/$1.zip" | shasum -a 256 -c - > /dev/null || { echo "El $1 descargado no es el esperado" >&2; exit 1; }
  unzip -q -o "$trabajo/$1.zip" "$1" -d "$trabajo"
  install -m 755 "$trabajo/$1" "$destino/$1"
}
traer ffmpeg "$huella_ffmpeg"
traer ffprobe "$huella_ffprobe"

# Es GPL: la licencia y de dónde sale el código viajan con él.
curl --fail --location --silent --show-error --retry 3 -o "$destino/FFmpeg-LICENSE.txt" "https://raw.githubusercontent.com/FFmpeg/FFmpeg/n$VERSION/COPYING.GPLv3"
cat > "$destino/FFmpeg-LEEME.txt" <<FIN
FFmpeg $VERSION (GPL v3), compilado por Martin Riedl: https://ffmpeg.martin-riedl.de
Código fuente: https://ffmpeg.org/releases/ffmpeg-$VERSION.tar.xz
Con qué se compiló: $base/versions.txt
FIN
ls -l "$destino/ffmpeg" "$destino/ffprobe"
