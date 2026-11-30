/**
 * La salida de un diálogo. React lo quita de golpe, así que al irse queda una copia que se
 * desvanece: se ve suave sin retrasar nada de lo que hace al cerrarse.
 */
import { useLayoutEffect, type RefObject } from 'react'

const TIME = 190

export function useFarewell(ref: RefObject<HTMLDialogElement | null>): void {
  useLayoutEffect(() => {
    const dialog = ref.current
    return () => {
      if (!dialog?.isConnected || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const box = dialog.getBoundingClientRect()
      if (!box.width) return
      const veil = document.createElement('div')
      veil.className = 'farewell-veil'
      // No es un <dialog>: nadie la confunde con una ventana abierta.
      const ghost = document.createElement('div')
      ghost.className = `${dialog.className} farewell`
      ghost.append(...[...dialog.children].map((child) => child.cloneNode(true)))
      ghost.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'))
      Object.assign(ghost.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` })
      for (const el of [veil, ghost]) {
        el.inert = true
        el.setAttribute('aria-hidden', 'true')
      }
      document.body.append(veil, ghost)
      window.setTimeout(() => {
        veil.remove()
        ghost.remove()
      }, TIME)
    }
  }, [ref])
}
