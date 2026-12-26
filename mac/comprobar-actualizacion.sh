#!/usr/bin/env bash
# La actualización de verdad, con la aplicación abierta: una web de prueba en este Mac anuncia la 99.0.0 (la misma
# aplicación con otro número). Tiene que bajarla sola, no tocar nada con la ventana abierta, cambiarla al cerrar y
# conservar los ajustes; y con «Reiniciar», volver a abrirse. La llama mac/comprobar.sh con la aplicación ya abierta.
#
#   mac/comprobar-actualizacion.sh "/Applications/Prime Cut Pro.app" capturas
set -euo pipefail

app=${1:?Di dónde está la aplicación}
capturas=${2:?Di dónde dejar las capturas}
aqui=$(cd "$(dirname "$0")" && pwd)
trabajo=$(mktemp -d)
nueva="$trabajo/Prime Cut Pro.app"
temporal="$(getconf DARWIN_USER_TEMP_DIR)PrimeCutPro-actualizacion"
arquitectura=$([ "$(uname -m)" = arm64 ] && echo arm64 || echo x64)
fallo() {
  echo "FALLA: $*" >&2
  # Hasta dónde llegó: si la web de prueba recibió la pregunta, qué dice la ventana y qué anotó el programa.
  sed 's/^/  web: /' "$trabajo/web.log" >&2 || true
  node "$aqui/comprobar-ventana.mjs" 9333 10 "JSON.stringify({ aviso: document.querySelector('[aria-live=\"polite\"].visually-hidden')?.textContent, mirado: localStorage.getItem('primecut.updates.lastCheck'), pendiente: localStorage.getItem('primecut.updates.pending'), dice: document.body.innerText.match(/[^\\n]*(99\\.0\\.0|versi[oó]n nueva|permiso)[^\\n]*/g) })" >&2 || true
  tail -15 "$HOME/Library/Application Support/Prime Cut Pro/Registro/registro.log" 2> /dev/null | sed -E 's/clave=[^& ]+/clave=…/g' >&2 || true
  screencapture -x "$capturas/FALLA-actualizacion.png" || true
  ls -la "$temporal" >&2 || true
  kill %1 2> /dev/null || true
  exit 1
}
version() { plutil -extract CFBundleShortVersionString raw -o - "$app/Contents/Info.plist"; }
abierta() { pgrep -f "$app/Contents/MacOS/" > /dev/null; }
cerrar() {
  osascript -e 'quit app "Prime Cut Pro"' > /dev/null 2>&1 || true
  for _ in $(seq 1 30); do abierta || return 0; sleep 1; done
  fallo 'la aplicación no se cierra'
}
abrir() {
  open --env PRIMECUT_UPDATES_URL=http://127.0.0.1:8787/version.json "$app" --args --remote-debugging-port=9333
  node "$aqui/comprobar-ventana.mjs" 9333 90 > /dev/null || fallo 'la ventana no abre'
}
en_pagina() { node "$aqui/comprobar-ventana.mjs" 9333 "$1" "$2"; }

antes=$(version)
ditto "$app" "$nueva"
plutil -replace CFBundleShortVersionString -string 99.0.0 "$nueva/Contents/Info.plist"
codesign --force --deep --sign - "$nueva"
mkdir "$trabajo/web"
ditto -c -k --keepParent "$nueva" "$trabajo/web/PrimeCutPro-99.0.0-mac-$arquitectura.zip"
echo '{"version":"99.0.0","descarga":"https://primecutpro.app/descargar","instalador":"http://127.0.0.1:8787/PrimeCutPro-Setup.exe","cambios":[]}' > "$trabajo/web/version.json"
python3 -m http.server 8787 --bind 127.0.0.1 --directory "$trabajo/web" > "$trabajo/web.log" 2>&1 &
# En un Mac de GitHub, Python tarda en empezar a contestar (busca el nombre del equipo).
for _ in $(seq 1 60); do curl -fs -o /dev/null http://127.0.0.1:8787/version.json && break; sleep 1; done
curl -fsS -o /dev/null http://127.0.0.1:8787/version.json || fallo 'la web de prueba no contesta'

cerrar
abrir
# Ajustes que tienen que seguir después, y mirar ya (una vez al día, y la prueba anterior pudo mirar).
en_pagina 30 "(localStorage.setItem('idioma', 'es'), localStorage.setItem('prueba-ajustes', 'siguen'), localStorage.removeItem('primecut.updates.lastCheck'), setTimeout(() => location.reload(), 200), true)" > /dev/null
en_pagina 180 "document.body.innerText.includes('99.0.0 está lista')" > /dev/null || fallo 'no la bajó sola'
echo 'bien   La baja y la comprueba sola'
screencapture -x "$capturas/9-actualizacion.png"
[ "$(version)" = "$antes" ] || fallo 'la cambió con la ventana abierta'

cerrar
for _ in $(seq 1 60); do [ "$(version 2> /dev/null)" = 99.0.0 ] && [ ! -e "$temporal/instalando" ] && break; sleep 1; done
[ "$(version)" = 99.0.0 ] || fallo 'al cerrar no se instaló'
codesign --verify --deep --strict "$app" || fallo 'la nueva tiene la firma rota'
! xattr -p com.apple.quarantine "$app" > /dev/null 2>&1 || fallo 'la nueva está en cuarentena: macOS volvería a preguntar'
echo 'bien   Al cerrar pone la nueva, sin avisos de macOS'

abrir
en_pagina 30 "localStorage.getItem('prueba-ajustes') === 'siguen'" > /dev/null || fallo 'se perdieron los ajustes'
echo 'bien   Se abre con sus ajustes'

# Por dentro sigue diciendo el número de antes: la vuelve a ofrecer. Ahora, con el botón «Reiniciar».
en_pagina 30 "(localStorage.removeItem('primecut.updates.lastCheck'), setTimeout(() => location.reload(), 200), true)" > /dev/null
en_pagina 180 "document.body.innerText.includes('99.0.0 está lista')" > /dev/null || fallo 'no la bajó por segunda vez'
proceso=$(pgrep -f "$app/Contents/MacOS/" | head -1)
en_pagina 20 "(() => { const b = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Reiniciar'); b?.click(); return Boolean(b) })()" > /dev/null || fallo 'no está el botón «Reiniciar»'
for _ in $(seq 1 90); do
  ahora=$(pgrep -f "$app/Contents/MacOS/" | head -1 || true)
  [ -n "$ahora" ] && [ "$ahora" != "$proceso" ] && break
  sleep 1
done
[ -n "$ahora" ] && [ "$ahora" != "$proceso" ] || fallo 'con «Reiniciar» no volvió a abrirse'
echo 'bien   «Reiniciar» la cierra, la cambia y la abre'
kill %1
sleep 6
cerrar
rm -rf "$trabajo"
