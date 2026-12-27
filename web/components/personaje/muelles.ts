// Copia de ui/src hecha por web/scripts/personaje.mjs: se cambia allí, no aquí.
/**
 * Pone en la pantalla los muelles de la mascota (model/muelles.ts). Usa `translate` y `rotate`, que se suman a la animación
 * que cada pieza ya tiene en `transform`: siguen aleteando o flameando mientras se balancean.
 */
import { arrastrar, avanzar, brincar, pieza, rozar, type Pieza, type Punto } from './muelles-cuentas'

/** Dónde queda cada una, contado desde el centro del cuerpo, va en `data-sitio-x` y `data-sitio-y`. */
const PIEZAS = '.personaje-parte, .personaje-cabeza, .personaje-alas'
/** Las que tocan o rodean el cuerpo (llamas, melenas, pétalos) se balancean menos: no pueden echársele encima. */
const APENAS = '[data-mueve="llama"], [data-mueve="gira"]'

/** Deja sueltas las piezas de `el`. Con `toca`, además notan el ratón y los clics. Devuelve cómo pararlo. */
export function soltarPiezas(el: HTMLElement, toca: boolean): VoidFunction {
  const cuerpo = el.querySelector<HTMLElement>('.personaje-cuerpo')
  const nodos = [...el.querySelectorAll<HTMLElement | SVGElement>(PIEZAS)]
  if (!cuerpo || !nodos.length) return () => undefined
  const piezas = nodos.map((nodo, i): { nodo: HTMLElement | SVGElement; p: Pieza; cuanto: number; dentro: boolean; quieta: boolean } => ({
    nodo,
    p: pieza({ x: Number(nodo.dataset.sitioX ?? 0), y: Number(nodo.dataset.sitioY ?? (nodo.matches('.personaje-cabeza') ? -0.75 : 0)) }, i),
    cuanto: nodo.matches(APENAS) ? 0.4 : 1,
    // Dentro de un dibujo las distancias van en sus unidades: 100 son un lado.
    dentro: nodo.matches('.personaje-alas'),
    quieta: true,
  }))
  // Al ponérselas, llegan de fuera y encajan en su sitio.
  for (const { p } of piezas) {
    p.x = p.sale.x * 0.2
    p.y = p.sale.y * 0.26
  }

  let antes: Punto | null = null
  let hora = performance.now()
  let cuadro = 0
  let lado = 1
  const centro = () => {
    const r = cuerpo.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }
  const paso = () => {
    cuadro = requestAnimationFrame(paso)
    const ya = performance.now()
    const dt = (ya - hora) / 1000
    if (dt <= 0) return
    hora = ya
    const aqui = centro()
    lado = el.offsetWidth || 1
    const dx = antes ? (aqui.x - antes.x) / lado : 0
    const dy = antes ? (aqui.y - antes.y) / lado : 0
    antes = aqui
    for (const uno of piezas) {
      if (dx || dy) arrastrar(uno.p, dx, dy)
      const sigue = avanzar(uno.p, dt)
      if (!sigue && uno.quieta) continue
      uno.quieta = !sigue
      const k = (uno.dentro ? 100 : lado) * uno.cuanto
      uno.nodo.style.translate = `${(uno.p.x * k).toFixed(2)}px ${(uno.p.y * k).toFixed(2)}px`
      uno.nodo.style.rotate = `${(uno.p.giro * uno.cuanto).toFixed(2)}deg`
    }
  }
  // Solo se calculan mientras se ven: fuera de la pantalla gastarían procesador para nada.
  const ojo = new IntersectionObserver((vistas) => {
    cancelAnimationFrame(cuadro)
    if (!vistas[vistas.length - 1].isIntersecting) return
    antes = null
    hora = performance.now()
    cuadro = requestAnimationFrame(paso)
  })
  ojo.observe(el)

  let ultimo: (Punto & { hora: number }) | null = null
  const desdeElCentro = (e: PointerEvent) => {
    const c = antes ?? centro()
    return { x: (e.clientX - c.x) / lado, y: (e.clientY - c.y) / lado }
  }
  const mover = (e: PointerEvent) => {
    const ahora = { ...desdeElCentro(e), hora: performance.now() }
    const dt = ultimo ? (ahora.hora - ultimo.hora) / 1000 : 0
    if (ultimo && dt > 0 && dt < 0.2) {
      const v = { x: (ahora.x - ultimo.x) / dt, y: (ahora.y - ultimo.y) / dt }
      for (const { p } of piezas) rozar(p, ahora, v)
    }
    ultimo = ahora
  }
  const tocar = (e: PointerEvent) => {
    const punto = desdeElCentro(e)
    for (const { p } of piezas) brincar(p, punto)
  }
  if (toca) {
    window.addEventListener('pointermove', mover, { passive: true })
    el.addEventListener('pointerdown', tocar)
  }
  return () => {
    ojo.disconnect()
    cancelAnimationFrame(cuadro)
    window.removeEventListener('pointermove', mover)
    el.removeEventListener('pointerdown', tocar)
    for (const { nodo } of piezas) {
      nodo.style.translate = ''
      nodo.style.rotate = ''
    }
  }
}
