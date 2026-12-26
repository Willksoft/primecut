// Espera a que la ventana de Prime Cut Pro enseñe la interfaz (la usan mac/comprobar.sh y compañía) o a que se cumpla
// una condición dentro de ella.
//   node mac/comprobar-ventana.mjs 9333 120                          puerto de depuración de Chromium y segundos de espera
//   node mac/comprobar-ventana.mjs 9333 30 "document.title !== ''"   espera a que esa expresión dé verdadero
const [puerto = '9333', segundos = '120', condicion] = process.argv.slice(2)
const fin = Date.now() + Number(segundos) * 1000
const espera = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const interfaz =
  '({ visible: document.visibilityState, botones: document.querySelectorAll("button").length, texto: document.body.innerText.replace(/\\s+/g, " ").slice(0, 200) })'

/** Lo que devuelve una expresión en la página, por el protocolo de depuración de Chromium. */
function evaluar(direccion, expresion) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(direccion)
    const tope = setTimeout(() => {
      ws.close()
      reject(new Error('la página no contesta'))
    }, 8000)
    ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expresion, returnByValue: true, userGesture: true } }))
    ws.onerror = () => reject(new Error('no se pudo hablar con la página'))
    ws.onmessage = (mensaje) => {
      const respuesta = JSON.parse(mensaje.data)
      if (respuesta.id !== 1) return
      clearTimeout(tope)
      ws.close()
      resolve(respuesta.result?.result?.value)
    }
  })
}

let ultimo = 'no hay ninguna página'
while (Date.now() < fin) {
  try {
    const paginas = await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json()
    const pagina = paginas.find((p) => p.type === 'page' && /^(http:\/\/127\.0\.0\.1|https:\/\/primecut\.app\/)/.test(p.url))
    if (pagina) {
      const estado = await evaluar(pagina.webSocketDebuggerUrl, condicion ?? interfaz)
      ultimo = JSON.stringify(estado)
      if (condicion ? estado : estado?.visible === 'visible' && estado.botones > 5) {
        console.log(ultimo)
        process.exit(0)
      }
    }
  } catch (e) {
    // Aún no ha abierto el puerto o la página está cargando: se vuelve a mirar.
    ultimo = e instanceof Error ? e.message : String(e)
  }
  await espera(1000)
}
console.error(`${condicion ? 'No se cumplió' : 'La interfaz no salió'} en ${segundos} s: ${ultimo}`)
process.exit(1)
