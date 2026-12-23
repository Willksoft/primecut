/**
 * El lado de la aplicación de las capas HTML con guion (ver model/htmlguion.ts): prepara el documento (bibliotecas,
 * imágenes y letras dentro), abre un marco aislado por cada HTML y le pide cuadros. Un cuadro a la vez por marco;
 * hacia atrás, el marco se vuelve a abrir. Si el guion no contesta a tiempo, la capa enseña el aviso.
 */
import { documentoConGuion, esMensajeGuion } from '../model/htmlguion'
import { limpiarHtml } from '../model/htmllayer'
import { alVolverGrafica, hayWebgl, pudoSerLaGrafica } from './grafica.ts'
import { stored } from './stored'

/** Lo que espera un marco a arrancar o a dar un cuadro antes de darlo por roto. */
const ESPERA = 20_000
/** Cuántas veces se vuelve a abrir un marco cuyo guion falló mientras la gráfica se reiniciaba. */
const REINTENTOS = 5
/** Cuántos marcos quedan abiertos a la vez (los menos usados se cierran y se reabren si hacen falta). */
const ABIERTOS = 6

const bibliotecas = new Map<string, Promise<string>>()

/** El texto de una biblioteca, bajado una vez y guardado en el equipo. */
function biblioteca(url: string): Promise<string> {
  let hecha = bibliotecas.get(url)
  if (!hecha) {
    hecha = stored(url, `la biblioteca ${url}`).then((r) => r.text())
    // Si falló, se puede volver a intentar más tarde.
    hecha.catch(() => bibliotecas.delete(url))
    bibliotecas.set(url, hecha)
  }
  return hecha
}

/** El documento del marco, con todo dentro (las letras las pone quien llama): no podrá pedir nada a internet. */
export async function documentoGuion(codigo: string, ancho: number, alto: number, letras: string, incrustar: (url: string) => Promise<string>): Promise<string> {
  const { html } = limpiarHtml(codigo)
  // DOMParser no ejecuta los guiones: solo deja el árbol para cambiar direcciones por su contenido.
  const doc = new DOMParser().parseFromString(`<!doctype html><html><head></head><body>${html}</body></html>`, 'text/html')
  await Promise.all(
    [...doc.querySelectorAll('img[src]')].map(async (img) => {
      const src = img.getAttribute('src') ?? ''
      if (!src || src.startsWith('data:')) return
      try {
        img.setAttribute('src', await incrustar(new URL(src, location.href).href))
      } catch {
        // Sin acceso a esa imagen: se quita para que no deje un icono roto.
        img.removeAttribute('src')
      }
    }),
  )
  for (const guion of doc.querySelectorAll('script[src]')) {
    const texto = await biblioteca(guion.getAttribute('src') ?? '')
    guion.removeAttribute('src')
    // Un «</script» dentro de la biblioteca cerraría la etiqueta antes de tiempo.
    guion.textContent = texto.replace(/<\/script/gi, '<\\/script')
  }
  return documentoConGuion({ ancho, alto, letras, cabeza: doc.head.innerHTML, cuerpo: doc.body.innerHTML })
}

let contador = 0

class Marco {
  private marco?: HTMLIFrameElement
  /** El instante en que está el reloj del marco, en milisegundos. */
  private en = 0
  private cola: Promise<unknown> = Promise.resolve()
  private alListo?: () => void
  /** La gráfica se apagó: los lienzos de dentro volvieron vacíos y hay que empezar de nuevo. */
  private caducado = false
  /** El fallo del guion en el marco abierto ahora. */
  private fallo = ''
  private reintentos = 0
  /** Cuántos cuadros tiene encargados: mientras haya alguno no se puede cerrar. */
  encargos = 0
  private readonly pendientes = new Map<number, (xhtml: string) => void>()

  constructor(
    private readonly documento: string,
    private readonly ancho: number,
    private readonly alto: number,
    private readonly alError: (texto: string) => void,
  ) {}

  ventana(): Window | null | undefined {
    return this.marco?.contentWindow
  }

  recibir(tipo: string, id: number | undefined, xhtml: string | undefined, texto: string | undefined): void {
    if (tipo === 'listo') this.alListo?.()
    else if (tipo === 'error') this.fallo ||= texto || 'Falló el guion.'
    else if (tipo === 'cuadro' && id !== undefined) this.pendientes.get(id)?.(xhtml ?? '')
  }

  cerrar(): void {
    this.marco?.remove()
    this.marco = undefined
  }

  caducar(): void {
    this.caducado = true
    this.reintentos = 0
  }

  private abrir(): Promise<void> {
    this.cerrar()
    this.caducado = false
    this.fallo = ''
    const marco = document.createElement('iframe')
    // Sin «allow-same-origin»: el guion no ve la aplicación, ni sus datos, ni puede abrir ventanas.
    marco.setAttribute('sandbox', 'allow-scripts')
    marco.setAttribute('aria-hidden', 'true')
    marco.tabIndex = -1
    marco.style.cssText = `position:fixed;left:-${this.ancho + 200}px;top:0;width:${this.ancho}px;height:${this.alto}px;border:0;opacity:0;pointer-events:none`
    const listo = new Promise<void>((resolve, reject) => {
      const reloj = setTimeout(() => reject(new Error('el guion tarda demasiado en arrancar.')), ESPERA)
      this.alListo = () => {
        clearTimeout(reloj)
        resolve()
      }
    })
    marco.srcdoc = this.documento
    document.body.append(marco)
    this.marco = marco
    this.en = 0
    return listo
  }

  /** El cuadro, y si el guion falló, por qué: porque la gráfica no estaba (se abre de nuevo) o de verdad (se avisa). */
  private async irBien(t: number): Promise<string> {
    for (;;) {
      const xhtml = await this.irYa(t)
      if (!this.fallo) return xhtml
      if (this.reintentos >= REINTENTOS || !pudoSerLaGrafica()) {
        this.alError(this.fallo)
        return xhtml
      }
      this.reintentos++
      console.warn(`Capa HTML: «${this.fallo}» con la gráfica reiniciándose; se abre otra vez (${this.reintentos}).`)
      for (let espera = 0; espera < 15 && (espera === 0 || !hayWebgl()); espera++) await new Promise((r) => setTimeout(r, 1000))
      this.caducado = true
    }
  }

  /** El XHTML del cuadro en el segundo `t` de la capa. */
  ir(t: number): Promise<string> {
    const hecho = this.cola.then(() => this.irBien(t))
    this.encargos++
    this.cola = hecho.catch(() => undefined).finally(() => this.encargos--)
    return hecho
  }

  private async irYa(t: number): Promise<string> {
    const ms = Math.max(0, t * 1000)
    // El reloj del marco no va hacia atrás: se vuelve a empezar.
    if (!this.marco || this.caducado || ms < this.en - 0.001) await this.abrir()
    const id = ++contador
    const respuesta = new Promise<string>((resolve, reject) => {
      const reloj = setTimeout(() => {
        this.pendientes.delete(id)
        // Lo que esté haciendo ya no sirve: la próxima vez empieza de nuevo.
        this.cerrar()
        reject(new Error('el guion tarda demasiado en pintar un cuadro.'))
      }, ESPERA)
      this.pendientes.set(id, (xhtml) => {
        clearTimeout(reloj)
        this.pendientes.delete(id)
        resolve(xhtml)
      })
    })
    this.ventana()?.postMessage({ primecut: 'html', tipo: 'ir', id, t: ms }, '*')
    this.en = ms
    return respuesta
  }
}

const marcos = new Map<string, Marco>()
alVolverGrafica(() => {
  for (const marco of marcos.values()) marco.caducar()
})

addEventListener('message', (e) => {
  const datos: unknown = e.data
  if (!esMensajeGuion(datos)) return
  for (const marco of marcos.values()) {
    if (marco.ventana() !== e.source) continue
    marco.recibir(datos.tipo, datos.id, datos.xhtml, datos.texto)
    return
  }
})

/** El cuadro de ese HTML con guion en el segundo `t`, como XHTML. `alError` recibe el primer fallo del guion. */
export function cuadroConGuion(clave: string, documento: string, ancho: number, alto: number, t: number, alError: (texto: string) => void): Promise<string> {
  let marco = marcos.get(clave)
  if (marco) marcos.delete(clave)
  else marco = new Marco(documento, ancho, alto, alError)
  // El último usado, al final: se cierran primero los que llevan más tiempo sin usarse.
  marcos.set(clave, marco)
  const cuadro = marco.ir(t)
  // Uno que está pintando no se cierra: su cuadro no llegaría nunca y la capa se quedaría esperando.
  for (const [vieja, sobra] of marcos) {
    if (marcos.size <= ABIERTOS) break
    if (sobra.encargos) continue
    marcos.delete(vieja)
    sobra.cerrar()
  }
  return cuadro
}
