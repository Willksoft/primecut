#!/usr/bin/env bash
# Las vistas previas se guardan: la segunda vez que se abre un video no se regeneran.
# Uso: tests/cache.sh <carpeta con los videos de make-media.sh>   (APP="app/Prime Cut Pro.exe" para el publicado)
media="$1"
root="$(dirname "$0")/.."
report="$media/cache.json"
if [[ -n "${APP:-}" ]]; then launch=("$APP"); else launch=(dotnet "$root/src/PrimeCut.App/bin/Release/net10.0-windows/Prime Cut Pro.dll"); fi
cache="$(cygpath -u "$TEMP")/PrimeCutPro-selftest-cache"
run() { rm -f "$report"; DOTNET_NOLOGO=1 timeout 400 "${launch[@]}" --selftest preview:0:2-4 "$report" "$media/proxy.mkv" "$media/proxy.mov" || echo "salida $?"; grep -o '"readyMs": *[0-9]*\|"wrongFrames": *[0-9]*\|"error".*' "$report" | tr '\n' ' '; echo; }
files() { find "$cache" -type f -printf '%P %s %T@\n' | sort; }
echo "primera vez:  $(run)"
first="$(files)"
echo "$first" | awk '{print "  " $1, $2}'
export PRIMECUT_KEEP_CACHE=1
echo "segunda vez:  $(run)"
[[ "$(files)" == "$first" ]] && echo "RESULTADO: no se regeneró nada" || { echo "RESULTADO: la caché cambió"; files; }
