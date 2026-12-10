#!/usr/bin/env bash
# Compila whisper-cli (whisper.cpp, MIT) para los subtítulos automáticos de la versión de Linux: el FFmpeg de Ubuntu,
# Debian y casi todas las distribuciones no trae el filtro whisper. Sale un solo ejecutable sin dependencias, que vale
# en cualquier distribución; el programa lo usa si está a su lado (ver FFmpeg.WhisperCli).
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

cmake -S "$trabajo/fuente" -B "$trabajo/obra" -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF \
  -DGGML_NATIVE=OFF -DGGML_OPENMP=OFF -DWHISPER_BUILD_TESTS=OFF -DWHISPER_BUILD_SERVER=OFF \
  -DCMAKE_EXE_LINKER_FLAGS="-static" > /dev/null
cmake --build "$trabajo/obra" --target whisper-cli -j "$(nproc)" > /dev/null

install -m 755 "$trabajo/obra/bin/whisper-cli" "$destino/whisper-cli"
strip "$destino/whisper-cli"
ls -l "$destino/whisper-cli"
