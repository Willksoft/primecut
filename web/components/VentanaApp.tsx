'use client'

import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'

/** La ventana de la aplicación llega inclinada y se endereza a medida que se baja. */
export function VentanaApp({ children }: { children: React.ReactNode }) {
  const caja = useRef<HTMLDivElement>(null)
  const quieto = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: caja, offset: ['start end', 'start 0.25'] })
  const suave = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 })
  const giro = useTransform(suave, [0, 1], [24, 0])
  const escala = useTransform(suave, [0, 1], [0.9, 1])

  return (
    <div className="escenario" ref={caja}>
      <motion.figure className="ventana" style={quieto ? undefined : { rotateX: giro, scale: escala }}>
        <div className="ventana__barra" aria-hidden="true">
          <i />
          <i />
          <i />
          <span>Prime Cut Pro</span>
        </div>
        {children}
      </motion.figure>
    </div>
  )
}
