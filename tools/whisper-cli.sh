#!/usr/bin/env bash
# Compila whisper-cli (whisper.cpp, MIT) para los subtítulos automáticos de las versiones de Linux y de Mac: ni el FFmpeg
# de casi todas las distribuciones ni el que va en la de Mac traen el filtro whisper. Sale un solo ejecutable sin
# dependencias, para la arquitectura del equipo que compila; el programa lo usa si está a su lado (ver FFmpeg.WhisperCli).
#
#   tools/whisper-linux.sh carpeta/donde/dejarlo
set -euo pipefail

VERSION=v1.9.6
HUELLA=96ec4d9823e9d0211944172da35f9f29134af990
destino=$(mkdir -p "${1:?Di en qué carpeta dejarlo}" && cd "$1" && pwd)

trabajo=$(mktemp -d)
trap 'rm -rf "$trabajo"' EXIT
git clone --quiet --depth 1 --branch "$VERSION" https://github.com/ggml-org/whisper.cpp "$trabajo/fuente"
# La etiqueta podría moverse: se compila exactamente lo revisado o nada.
[ "$(git -C "$trabajo/fuente" rev-parse HEAD)" = "$HUELLA" ] || { echo "whisper.cpp $VERSION no es el esperado" >&2; exit 1; }

if [ "$(uname)" = Darwin ]; then
  # En Mac no se enlaza todo en estático (Apple no lo permite); sin Metal ni BLAS solo pide lo que trae macOS.
  propio=(-DCMAKE_OSX_DEPLOYMENT_TARGET=13.0 -DGGML_METAL=OFF -DGGML_BLAS=OFF -DGGML_ACCELERATE=OFF)
  nucleos=$(sysctl -n hw.ncpu)
else
  propio=(-DCMAKE_EXE_LINKER_FLAGS="-static")
  nucleos=$(nproc)
fi

cmake -S "$trabajo/fuente" -B "$trabajo/obra" -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF \
  -DGGML_NATIVE=OFF -DGGML_OPENMP=OFF -DWHISPER_BUILD_TESTS=OFF -DWHISPER_BUILD_SERVER=OFF \
  "${propio[@]}" > /dev/null
cmake --build "$trabajo/obra" --target whisper-cli -j "$nucleos" > /dev/null

install -m 755 "$trabajo/obra/bin/whisper-cli" "$destino/whisper-cli"
strip "$destino/whisper-cli"
ls -l "$destino/whisper-cli"
