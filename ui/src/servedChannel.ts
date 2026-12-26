/**
 * La aplicación servida al navegador (`Prime Cut Pro.exe --servidor`, ver BrowserServer.cs): la misma interfaz, con
 * la aplicación detrás por un WebSocket en /canal en vez de por WebView2. Imita lo que platform.ts usa de
 * `chrome.webview`, así que el resto de la interfaz no sabe la diferencia.
 */

/** Lo que el servidor escribe en la página al entregarla. */
export const served = Boolean((window as unknown as { primecutServidor?: unknown }).primecutServidor)

/** La ventana de Mac y Linux (mac/preload.js): el tamaño de la interfaz y la ruta de lo que se suelta en ella. */
interface OwnWindow {
  zoom(factor: number): void
  path(file: File): string
}

export const ownWindow = (window as unknown as { primecutVentana?: OwnWindow }).primecutVentana

/** Servida a una pestaña del navegador, no a la ventana de la aplicación: ahí no van Espacios ni «Código». */
export const inTab = served && !ownWindow

type Listener = (event: { data: never }) => void

/** Lo que platform.ts necesita de una WebView2. */
export interface ServedView {
  postMessage(message: unknown): void
  postMessageWithAdditionalObjects(message: unknown, objects: ArrayLike<File>): void
  addEventListener(type: 'message', listener: Listener): void
}

/** Un mensaje de la aplicación que contesta la propia pestaña sin pasar por la interfaz. */
interface SvgAsk {
  type: 'svg'
  request: number
  svg: string
}

function isSvgAsk(data: unknown): data is SvgAsk {
  return typeof data === 'object' && data !== null && (data as { type?: unknown }).type === 'svg'
}

/** Sube los archivos soltados o elegidos: la aplicación los guarda en el equipo y devuelve sus rutas. */
async function upload(files: ArrayLike<File>): Promise<string[]> {
  const paths: string[] = []
  for (const file of Array.from(files)) {
    // En su ventana se usa el archivo de donde está, sin copiarlo.
    const own = ownWindow?.path(file)
    if (own) {
      paths.push(own)
      continue
    }
    const answer = await fetch(`/subir?nombre=${encodeURIComponent(file.name)}`, { method: 'POST', body: file })
    if (!answer.ok) throw new Error(`No se pudo subir ${file.name}.`)
    const body: unknown = await answer.json()
    const path = (body as { ruta?: unknown } | null)?.ruta
    if (typeof path === 'string') paths.push(path)
  }
  return paths
}

export function servedView(): ServedView {
  const listeners: Listener[] = []
  const waiting: string[] = []
  const deliver = (data: unknown) => {
    for (const listener of listeners) listener({ data: data as never })
  }
  const say = (text: string) => deliver({ type: 'notice', text })
  const socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/canal`)
  socket.addEventListener('open', () => {
    for (const text of waiting.splice(0)) socket.send(text)
  })
  socket.addEventListener('message', (event: MessageEvent<string>) => {
    let data: unknown
    try {
      data = JSON.parse(event.data)
    } catch {
      return // La aplicación solo manda JSON: lo demás no es para la interfaz.
    }
    if (isSvgAsk(data)) {
      void drawSvg(data)
      return
    }
    deliver(data)
  })
  socket.addEventListener('close', (event) => {
    say(event.reason || 'Se perdió la conexión con Prime Cut Pro: ¿se cerró su ventana? Ábrela y recarga la página.')
  })
  const send = (message: unknown) => {
    const text = JSON.stringify(message)
    if (socket.readyState === WebSocket.OPEN) socket.send(text)
    else if (socket.readyState === WebSocket.CONNECTING) waiting.push(text)
  }
  /** Sin WebView2, la aplicación pide aquí los SVG convertidos en PNG (ver media/svg.ts). */
  async function drawSvg(ask: SvgAsk): Promise<void> {
    const draw = (window as unknown as { __svgToPng?: (base64: string) => Promise<string> }).__svgToPng
    try {
      if (!draw) throw new Error('Esta pestaña no sabe dibujar SVG.')
      send({ id: 0, type: 'svgReply', request: ask.request, png: await draw(ask.svg) })
    } catch (e) {
      send({ id: 0, type: 'svgReply', request: ask.request, error: e instanceof Error ? e.message : 'No se pudo dibujar el SVG.' })
    }
  }
  return {
    postMessage: send,
    postMessageWithAdditionalObjects(message, objects) {
      void upload(objects).then(
        (archivos) => send({ ...(message as object), archivos }),
        (e: unknown) => {
          say(e instanceof Error ? e.message : 'No se pudieron subir los archivos.')
          // Igualmente se manda: quien espera la respuesta no se queda colgado.
          send({ ...(message as object), archivos: [] })
        },
      )
    },
    addEventListener(_type, listener) {
      listeners.push(listener)
    },
  }
}
