/** Lo que jsdom no trae y la interfaz da por hecho: lienzo 2D, observadores, diálogos y medios de comunicación. */

// Las pruebas leen la interfaz en español, sea cual sea el idioma del equipo.
localStorage.setItem('idioma', 'es')

/** Un contexto 2D que acepta cualquier orden y no pinta: basta para que los componentes se monten. */
function quietContext(): CanvasRenderingContext2D {
  const calls = new Map<string | symbol, unknown>()
  const handler: ProxyHandler<object> = {
    get(_, name) {
      if (name === 'canvas') return document.createElement('canvas')
      if (name === 'measureText') return () => ({ width: 10 })
      if (name === 'createLinearGradient' || name === 'createRadialGradient' || name === 'createConicGradient') return () => ({ addColorStop: () => undefined })
      if (name === 'getImageData') return () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 })
      if (!calls.has(name)) calls.set(name, () => undefined)
      return calls.get(name)
    },
    set: () => true,
  }
  return new Proxy({}, handler) as CanvasRenderingContext2D
}

HTMLCanvasElement.prototype.getContext = function getContext() {
  return quietContext()
} as unknown as HTMLCanvasElement['getContext']

class Quiet {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
globalThis.ResizeObserver ??= Quiet as unknown as typeof ResizeObserver
globalThis.IntersectionObserver ??= Quiet as unknown as typeof IntersectionObserver
window.matchMedia ??= (query: string) => ({ matches: false, media: query, onchange: null, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined, dispatchEvent: () => false })

// jsdom no trae <dialog>.showModal/close.
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
  this.setAttribute('open', '')
}
HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
  this.removeAttribute('open')
}

// React pide saber que esto es un entorno de pruebas para no avisar de cada actualización fuera de act().
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

// Las letras: sin FontFace en jsdom, todo se da por cargado.
Object.defineProperty(document, 'fonts', {
  value: { load: async () => [], ready: Promise.resolve(), check: () => true, add: () => undefined, addEventListener: () => undefined, removeEventListener: () => undefined, forEach: () => undefined },
  configurable: true,
})

// OffscreenCanvas: el mismo lienzo de mentira.
class FakeOffscreenCanvas {
  constructor(
    public width: number,
    public height: number,
  ) {}
  getContext(): CanvasRenderingContext2D {
    return quietContext()
  }
  convertToBlob(): Promise<Blob> {
    return Promise.resolve(new Blob([]))
  }
  transferToImageBitmap(): ImageBitmap {
    return {} as ImageBitmap
  }
}
;(globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas ??= FakeOffscreenCanvas


// Path2D: un trazo que no guarda nada.
class FakePath2D {
  constructor(public readonly source?: string | FakePath2D) {}
  addPath(): void {}
  closePath(): void {}
  moveTo(): void {}
  lineTo(): void {}
  bezierCurveTo(): void {}
  quadraticCurveTo(): void {}
  arc(): void {}
  arcTo(): void {}
  ellipse(): void {}
  rect(): void {}
  roundRect(): void {}
}
;(globalThis as { Path2D?: unknown }).Path2D ??= FakePath2D
