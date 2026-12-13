/**
 * Capas HTML con guion (JavaScript): GSAP, anime.js, Web Animations, transiciones CSS, lienzos… con el tiempo del video.
 *
 * El HTML se abre en un marco aislado (sandbox sin «allow-same-origin»: no ve la aplicación ni internet) y, antes que
 * ningún guion suyo, se le pone un reloj propio: `performance.now`, `Date`, `setTimeout`, `setInterval`,
 * `requestAnimationFrame` y `Math.random` (con semilla) van con el segundo del video y no con el del equipo. Para pintar
 * el segundo t, el reloj avanza a t a pasos de 1/60 s (cada paso corre sus temporizadores y sus cuadros); hacia atrás se
 * vuelve a abrir y a avanzar desde 0. Así el mismo t sale siempre igual: en el visor, al exportar y en cualquier equipo.
 *
 * Luego el marco «hornea» el cuadro: deja cada animación CSS o Web Animation en su instante, copia el documento con los
 * valores animados escritos en cada elemento, cambia los lienzos por su imagen y quita los guiones. Esa copia vuelve como
 * XHTML y se pinta igual que una capa HTML sin guion (media/htmllayer.ts).
 *
 * `instalarReloj` y `motorHtml` se meten en el marco como texto (`Function.prototype.toString`): no pueden usar nada de
 * fuera de su propio cuerpo.
 */

/** Cada cuánto corren los `requestAnimationFrame`, en milisegundos del video (60 por segundo). */
export const PASO_GUION = 1000 / 60

/** La fecha de `new Date()` en el segundo 0 de la capa: 1 de enero de 2026, a medianoche UTC. */
export const FECHA_GUION = 1767225600000

/** De dónde se pueden cargar bibliotecas con `<script src>`: se bajan una vez, quedan guardadas y van dentro. */
export const ORIGENES_GUION = ['cdn.jsdelivr.net', 'unpkg.com', 'cdnjs.cloudflare.com']

/** ¿Trae guion? Entonces se pinta por el marco con reloj. */
export const tieneGuion = (codigo: string): boolean => /<script\b/i.test(codigo)

/** ¿Se puede cargar esa biblioteca? Solo por https y de los sitios de `ORIGENES_GUION`. */
export function guionPermitido(src: string): boolean {
  try {
    const url = new URL(src)
    return url.protocol === 'https:' && ORIGENES_GUION.includes(url.hostname)
  } catch {
    // Una dirección relativa o rota no se puede bajar.
    return false
  }
}

/** Lo que puede hacer el documento del marco: nada de red; guiones, estilos, letras e imágenes solo los que van dentro. */
export const CSP_GUION = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:"

/** El reloj del marco por dentro. */
export interface Reloj {
  /** El instante del reloj, en milisegundos desde el principio de la capa. */
  ahora(): number
  /** El primer cuadro (en 0), cuando el documento ya cargó. */
  empezar(): void
  /** Avanza hasta `hasta` milisegundos: temporizadores a su hora y cuadros de 1/60 s. Nunca va hacia atrás. */
  avanzar(hasta: number): void
}

/** Lo que el reloj necesita de la ventana (una ventana de verdad o una falsa en las pruebas). */
export type VentanaReloj = Pick<Window, 'performance' | 'setTimeout' | 'setInterval' | 'clearTimeout' | 'clearInterval' | 'requestAnimationFrame' | 'cancelAnimationFrame'> & {
  Date: DateConstructor
  Math: Math
}

/**
 * Pone el reloj del video en la ventana. `alPaso` se llama después de cada cuadro; `alError`, con el primer fallo de un
 * temporizador o de un cuadro (el guion sigue).
 */
export function instalarReloj(w: VentanaReloj, alPaso: () => void, alError: (texto: string) => void): Reloj {
  const PASO = 1000 / 60
  const BASE = 1767225600000
  let ahora = 0
  /** El número del siguiente cuadro de la rejilla de 1/60 s. */
  let tics = 0
  let numero = 1
  let orden = 0
  interface Pendiente {
    cuando: number
    orden: number
    fn: (...args: unknown[]) => unknown
    args: unknown[]
    cada?: number
  }
  const relojes = new Map<number, Pendiente>()
  let cuadros = new Map<number, (instante: number) => unknown>()

  const correr = (fn: () => unknown) => {
    try {
      fn()
    } catch (e) {
      alError(e instanceof Error ? e.message : String(e))
    }
  }

  Object.defineProperty(w.performance, 'now', { value: () => ahora, configurable: true, writable: true })
  const Real = w.Date
  class Fecha extends Real {
    constructor(...args: unknown[]) {
      if (args.length) super(...(args as [string]))
      else super(BASE + ahora)
    }
    static now(): number {
      return BASE + ahora
    }
  }
  w.Date = Fecha as DateConstructor

  // Lo «al azar» sale igual cada vez (mulberry32 con semilla fija).
  let semilla = 0x2f6b3c1d
  w.Math.random = () => {
    semilla = (semilla + 0x6d2b79f5) | 0
    let x = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla)
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }

  const poner = (fn: unknown, ms: unknown, args: unknown[], repite: boolean): number => {
    // Un texto en vez de una función (setTimeout("…")) no se evalúa.
    if (typeof fn !== 'function') return 0
    const espera = Math.max(0, Number(ms) || 0)
    const n = numero++
    relojes.set(n, { cuando: ahora + espera, orden: orden++, fn: fn as (...a: unknown[]) => unknown, args, cada: repite ? Math.max(1, espera) : undefined })
    return n
  }
  const quitar = (n: unknown) => {
    relojes.delete(Number(n))
  }
  w.setTimeout = ((fn: unknown, ms?: unknown, ...args: unknown[]) => poner(fn, ms, args, false)) as typeof w.setTimeout
  w.setInterval = ((fn: unknown, ms?: unknown, ...args: unknown[]) => poner(fn, ms, args, true)) as typeof w.setInterval
  w.clearTimeout = quitar
  w.clearInterval = quitar
  w.requestAnimationFrame = (fn: FrameRequestCallback) => {
    const n = numero++
    cuadros.set(n, fn)
    return n
  }
  w.cancelAnimationFrame = (n: number) => {
    cuadros.delete(n)
  }

  /** Los temporizadores que tocan hasta `limite`, en orden; como mucho 1000 (un setTimeout(…, 0) que se repite sin fin). */
  const disparar = (limite: number) => {
    for (let vuelta = 0; vuelta < 1000; vuelta++) {
      let proximo: [number, Pendiente] | undefined
      for (const par of relojes) {
        const p = par[1]
        if (p.cuando > limite) continue
        if (!proximo || p.cuando < proximo[1].cuando || (p.cuando === proximo[1].cuando && p.orden < proximo[1].orden)) proximo = par
      }
      if (!proximo) return
      const [n, p] = proximo
      ahora = Math.max(ahora, p.cuando)
      if (p.cada) {
        p.cuando += p.cada
        p.orden = orden++
      } else relojes.delete(n)
      correr(() => p.fn(...p.args))
    }
  }

  const tic = () => {
    const lista = cuadros
    cuadros = new Map()
    for (const fn of lista.values()) correr(() => fn(ahora))
    alPaso()
  }

  return {
    ahora: () => ahora,
    empezar() {
      if (tics) return
      disparar(0)
      tic()
      tics = 1
    },
    avanzar(hasta: number) {
      // Los cuadros caen siempre en la misma rejilla: da igual a saltos de qué tamaño se llegue a un instante.
      while (tics * PASO <= hasta + 1e-6) {
        const cuando = tics * PASO
        disparar(cuando)
        ahora = Math.max(ahora, cuando)
        tic()
        tics++
      }
      disparar(hasta)
      ahora = Math.max(ahora, hasta)
    },
  }
}

/** Un mensaje entre el marco y la aplicación. */
export interface MensajeGuion {
  primecut: 'html'
  tipo: 'listo' | 'cuadro' | 'error' | 'ir'
  id?: number
  t?: number
  xhtml?: string
  texto?: string
}

/** ¿Es un mensaje de una capa HTML con guion? */
export function esMensajeGuion(datos: unknown): datos is MensajeGuion {
  return typeof datos === 'object' && datos !== null && (datos as { primecut?: unknown }).primecut === 'html' && typeof (datos as { tipo?: unknown }).tipo === 'string'
}

/**
 * Lo que corre dentro del marco: pone el reloj, avisa cuando el documento está listo y, a cada «ir», avanza y devuelve
 * el cuadro horneado.
 */
export function motorHtml(w: Window & typeof globalThis, instalar: typeof instalarReloj): void {
  const d = w.document
  const decir = (m: Record<string, unknown>) => w.parent.postMessage({ primecut: 'html', ...m }, '*')
  let fallado = false
  const fallo = (texto: string) => {
    if (fallado) return
    fallado = true
    decir({ tipo: 'error', texto })
  }
  w.addEventListener('error', (e) => fallo(e.message || 'Falló el guion.'))
  w.addEventListener('unhandledrejection', (e) => fallo(e.reason instanceof Error ? e.reason.message : String(e.reason)))

  /**
   * Las animaciones @keyframes no se leen de getAnimations (en un marco aislado y escondido el navegador no siempre las
   * crea): se apunta en qué instante empezó a tener cada elemento su animation-name, y en el cuadro se congelan con un
   * retraso negativo, como en las capas sin guion. Solo se vuelve a mirar cuando cambia el árbol o una clase.
   */
  const desde = new WeakMap<Element, Map<string, { nombre: string; ms: number }>>()
  const PSEUDOS = ['', '::before', '::after']
  let cambiado = true
  // Un style que cambia en cada cuadro (GSAP) solo cuenta si toca la animación.
  const importa = (registros: MutationRecord[]) =>
    registros.some((r) => r.type !== 'attributes' || r.attributeName !== 'style' || /animation/i.test(`${(r.target as Element).getAttribute('style') ?? ''} ${r.oldValue ?? ''}`))
  const observador = new w.MutationObserver((registros) => {
    if (importa(registros)) cambiado = true
  })
  const escanear = () => {
    if (importa(observador.takeRecords())) cambiado = true
    if (!cambiado) return
    cambiado = false
    for (const el of [d.documentElement, ...d.documentElement.querySelectorAll('*')]) {
      for (const pseudo of PSEUDOS) {
        const nombre = w.getComputedStyle(el, pseudo || null).animationName
        let suyas = desde.get(el)
        if (!nombre || nombre === 'none') {
          suyas?.delete(pseudo)
          continue
        }
        if (!suyas) desde.set(el, (suyas = new Map()))
        if (suyas.get(pseudo)?.nombre !== nombre) suyas.set(pseudo, { nombre, ms: reloj.ahora() })
      }
    }
  }
  const esKeyframes = (a: Animation) => typeof w.CSSAnimation === 'function' && a instanceof w.CSSAnimation

  /** Cuándo apareció cada Web Animation o transición CSS, en milisegundos del reloj: su segundo 0. */
  const nacidas = new WeakMap<Animation, number>()
  const vigilar = () => {
    escanear()
    for (const a of d.getAnimations()) {
      if (nacidas.has(a) || esKeyframes(a)) continue
      nacidas.set(a, reloj.ahora())
      a.pause()
    }
  }
  const reloj = instalar(w, vigilar, fallo)
  const segundos = (texto: string, menos: number) =>
    texto
      .split(',')
      .map((parte) => {
        const n = Number.parseFloat(parte) || 0
        return `${Number(((/ms\s*$/i.test(parte) ? n / 1000 : n) - menos).toFixed(4))}s`
      })
      .join(',')

  const kebab = (p: string) => (p.startsWith('--') ? p : p === 'cssFloat' ? 'float' : p === 'cssOffset' ? 'offset' : p.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`))

  const hornear = (): string => {
    vigilar()
    const t = reloj.ahora()
    // GSAP pinta en su reloj de 60 por segundo: se le pide el instante exacto.
    const gsap = (w as unknown as { gsap?: { updateRoot?: (s: number) => void } }).gsap
    if (typeof gsap?.updateRoot === 'function') {
      try {
        gsap.updateRoot(t / 1000)
      } catch (e) {
        fallo(e instanceof Error ? e.message : String(e))
      }
    }
    // Cada animación en su instante y, de cada elemento, qué propiedades mueve (y si es su ::before o ::after).
    const mueven = new Map<Element, Map<string, Set<string>>>()
    for (const a of d.getAnimations()) {
      if (esKeyframes(a)) continue
      a.pause()
      a.currentTime = t - (nacidas.get(a) ?? t)
      const efecto = a.effect as KeyframeEffect | null
      const objetivo = efecto?.target
      if (!efecto || !objetivo) continue
      const pseudo = efecto.pseudoElement ?? ''
      let porPseudo = mueven.get(objetivo)
      if (!porPseudo) mueven.set(objetivo, (porPseudo = new Map()))
      let props = porPseudo.get(pseudo)
      if (!props) porPseudo.set(pseudo, (props = new Set()))
      for (const cuadro of efecto.getKeyframes()) {
        for (const clave of Object.keys(cuadro)) if (!['offset', 'computedOffset', 'easing', 'composite'].includes(clave)) props.add(kebab(clave))
      }
      const transicion = (a as Animation & { transitionProperty?: string }).transitionProperty
      if (transicion) props.add(transicion)
    }
    const vivos = [d.documentElement, ...d.documentElement.querySelectorAll('*')]
    const copia = d.documentElement.cloneNode(true) as HTMLElement
    const copias = [copia, ...copia.querySelectorAll('*')]
    const reglas: string[] = []
    const cambios: [Element, Element][] = []
    vivos.forEach((vivo, i) => {
      const suya = copias[i]
      if (!suya) return
      // Las @keyframes, congeladas en su instante: el cuadro las pinta solas.
      for (const [pseudo, { ms }] of desde.get(vivo) ?? []) {
        const retraso = segundos(w.getComputedStyle(vivo, pseudo || null).animationDelay, (t - ms) / 1000)
        if (!pseudo) {
          ;(suya as HTMLElement).style?.setProperty('animation-delay', retraso, 'important')
          continue
        }
        suya.setAttribute('data-pcj', String(i))
        reglas.push(`[data-pcj="${i}"]${pseudo}{animation-delay:${retraso}!important}`)
      }
      for (const [pseudo, props] of mueven.get(vivo) ?? []) {
        const calculado = w.getComputedStyle(vivo, pseudo || null)
        if (!pseudo) {
          const estilo = (suya as HTMLElement).style
          if (estilo) for (const p of props) estilo.setProperty(p, calculado.getPropertyValue(p), 'important')
          continue
        }
        suya.setAttribute('data-pcj', String(i))
        reglas.push(`[data-pcj="${i}"]${pseudo}{${[...props].map((p) => `${p}:${calculado.getPropertyValue(p)}!important`).join(';')}}`)
      }
      if (vivo instanceof w.HTMLCanvasElement) {
        const imagen = d.createElement('img')
        for (const atributo of vivo.attributes) imagen.setAttribute(atributo.name, atributo.value)
        try {
          imagen.src = vivo.toDataURL()
          cambios.push([suya, imagen])
        } catch (e) {
          fallo(e instanceof Error ? e.message : String(e))
        }
      }
    })
    for (const [vieja, nueva] of cambios) vieja.replaceWith(nueva)
    for (const sobra of copia.querySelectorAll('script, meta[http-equiv]')) sobra.remove()
    const quieto = d.createElement('style')
    quieto.textContent = `*,*::before,*::after{animation-play-state:paused!important;transition:none!important}${reglas.join('')}`
    copia.querySelector('head')?.append(quieto)
    return new w.XMLSerializer().serializeToString(copia)
  }

  w.addEventListener('message', (e) => {
    if (e.source !== w.parent) return
    const datos: unknown = e.data
    if (typeof datos !== 'object' || datos === null) return
    const { primecut, tipo, id, t } = datos as { primecut?: unknown; tipo?: unknown; id?: unknown; t?: unknown }
    if (primecut !== 'html' || tipo !== 'ir' || typeof t !== 'number') return
    reloj.avanzar(Math.max(0, t))
    let xhtml = ''
    try {
      xhtml = hornear()
    } catch (error) {
      fallo(error instanceof Error ? error.message : String(error))
    }
    decir({ tipo: 'cuadro', id, xhtml })
  })
  w.addEventListener('load', () => {
    observador.observe(d.documentElement, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'id', 'style'] })
    const empezar = () => {
      reloj.empezar()
      decir({ tipo: 'listo' })
    }
    // Con las letras ya puestas, para que lo que mide el guion (anchos de texto) sea lo de verdad.
    d.fonts.ready.then(empezar, empezar)
  })
}

/** El documento del marco: sin red, con las letras, el reloj antes que nada y el HTML de la persona. */
export function documentoConGuion(partes: { ancho: number; alto: number; letras: string; cabeza: string; cuerpo: string }): string {
  const motor = `(${motorHtml.toString()})(window, ${instalarReloj.toString()})`
  return (
    `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP_GUION}">` +
    `<style>html,body{margin:0;padding:0;width:${partes.ancho}px;height:${partes.alto}px;overflow:hidden;background:transparent}body{position:relative}</style>` +
    `<style>${partes.letras}</style><script>${motor}</script>${partes.cabeza}</head><body>${partes.cuerpo}</body></html>`
  )
}
