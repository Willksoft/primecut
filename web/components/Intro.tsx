'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { TRAZO_LOGO } from '@/lib/logo'
import './intro.css'

/* Composición del logo en unidades del SVG (letra de 100 de alto, mayúsculas de 70). */
const ANCHO = 800
const ALTO = 120
const CELDA = 8
const TEXTO = { x: 125, base: 95, ancho: 490 }
const ETIQUETA = { x: 640, y: 25, ancho: 154, alto: 70, radio: 14 }
const ICONO = { y: 8, alto: 104 }

/** Segundo en que empiezan a formarse las letras y cuánto tarda en completarse (cámara lenta). */
const INICIO_LETRAS = 1.0
const TRAMO_LETRAS = 2.2

const LADO = 16

/** Rejilla de pantalla: cada cuadrito se enciende cuando le llega la onda (retraso según la distancia al centro). */
const rejilla = Array.from({ length: LADO * LADO }, (_, i) => {
  const x = (i % LADO) - (LADO - 1) / 2
  const y = Math.floor(i / LADO) - (LADO - 1) / 2
  const distancia = Math.hypot(x, y) / Math.hypot(LADO / 2, LADO / 2)
  const angulo = (Math.atan2(y, x) * 180) / Math.PI
  return { retraso: 0.22 + distancia * 0.75, tono: Math.round(angulo + 360) % 360 }
})

type Pixel = { x: number; y: number; retraso: number; tono: number }

const variables = (retraso: number, tono: number) => ({ '--retraso': `${retraso.toFixed(3)}s`, '--tono': tono }) as CSSProperties

/** Pseudoaleatorio estable a partir de la posición del píxel. */
function azar(a: number, b: number) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return s - Math.floor(s)
}

/** Dibuja el logo en un lienzo con la letra real de la web y devuelve las celdas de la rejilla que caen dentro. */
async function pixelesDelLogo(): Promise<Pixel[]> {
  await document.fonts.ready
  const escala = 4
  const lienzo = document.createElement('canvas')
  lienzo.width = ANCHO * escala
  lienzo.height = ALTO * escala
  const ctx = lienzo.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []
  ctx.scale(escala, escala)
  ctx.fillStyle = '#fff'

  ctx.save()
  ctx.translate(0, ICONO.y)
  ctx.scale(ICONO.alto / 260, ICONO.alto / 260)
  ctx.fill(new Path2D(TRAZO_LOGO))
  ctx.restore()

  ctx.font = `700 100px ${getComputedStyle(document.body).fontFamily}`
  const natural = ctx.measureText('Prime Cut').width
  ctx.save()
  ctx.translate(TEXTO.x, TEXTO.base)
  ctx.scale(TEXTO.ancho / natural, 1)
  ctx.fillText('Prime Cut', 0, 0)
  ctx.restore()

  ctx.beginPath()
  ctx.roundRect(ETIQUETA.x, ETIQUETA.y, ETIQUETA.ancho, ETIQUETA.alto, ETIQUETA.radio)
  ctx.fill()

  const datos = ctx.getImageData(0, 0, lienzo.width, lienzo.height).data
  const lado = CELDA * escala
  const muestras = (lado / 4) * (lado / 4)
  const pixeles: Pixel[] = []
  for (let y = 0; y < ALTO; y += CELDA) {
    for (let x = 0; x < ANCHO; x += CELDA) {
      let llenos = 0
      for (let dy = 2; dy < lado; dy += 4) {
        for (let dx = 2; dx < lado; dx += 4) {
          if (datos[((y * escala + dy) * lienzo.width + x * escala + dx) * 4 + 3] > 128) llenos++
        }
      }
      if (llenos / muestras < 0.4) continue
      pixeles.push({
        x,
        y,
        retraso: azar(x, y) * TRAMO_LETRAS * 0.75 + (x / ANCHO) * TRAMO_LETRAS * 0.25,
        tono: Math.round(200 + x * 0.55 + y * 1.2 + azar(y, x) * 30) % 360,
      })
    }
  }
  return pixeles
}

/** Intro de la página principal: onda de choque, rejilla holográfica y el logo que se forma píxel a píxel. */
export function Intro() {
  const [visible, setVisible] = useState(true)
  const [saliendo, setSaliendo] = useState(false)
  const [pixeles, setPixeles] = useState<Pixel[]>([])
  const [desfase, setDesfase] = useState(0)

  useEffect(() => {
    // Llegando desde otra página de la web (o con menos animaciones) el CSS la oculta y no hace falta prepararla.
    if (!visible || document.documentElement.dataset.navegado || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let vigente = true
    pixelesDelLogo()
      .then((lista) => {
        if (!vigente) return
        // Las animaciones de CSS arrancaron con la página: se descuenta lo que ya pasó para no ir con retraso.
        const inicio = document.querySelector('.intro')?.getAnimations()[0]?.currentTime
        setDesfase(typeof inicio === 'number' ? inicio / 1000 : 0)
        setPixeles(lista)
      })
      .catch((error: unknown) => console.warn('No se pudo preparar la intro', error))
    const saltar = () => setSaliendo(true)
    window.addEventListener('keydown', saltar, { once: true })
    window.addEventListener('wheel', saltar, { once: true, passive: true })
    window.addEventListener('touchmove', saltar, { once: true, passive: true })
    return () => {
      vigente = false
      window.removeEventListener('keydown', saltar)
      window.removeEventListener('wheel', saltar)
      window.removeEventListener('touchmove', saltar)
    }
  }, [visible])

  if (!visible) return null

  return (
    <div
      className={saliendo ? 'intro intro--fuera' : 'intro'}
      aria-hidden="true"
      onClick={() => setSaliendo(true)}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setVisible(false)
      }}
    >
      <div className="intro__rejilla">
        {rejilla.map((c, i) => (
          <i key={i} style={variables(c.retraso, c.tono)} />
        ))}
      </div>
      <span className="intro__destello" />
      <span className="intro__onda" />
      <span className="intro__onda intro__onda--eco" />

      <svg className="intro__logo" viewBox={`-10 -10 ${ANCHO + 20} ${ALTO + 20}`}>
        <defs>
          <filter id="intro-brillo" x="-10%" y="-40%" width="120%" height="180%">
            <feGaussianBlur stdDeviation="3.5" result="halo" />
            <feMerge>
              <feMergeNode in="halo" />
              <feMergeNode in="halo" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="intro-holo" x1="0" y1="0" x2="1" y2="0.6">
            <stop offset="0" stopColor="#c9b8ff" />
            <stop offset="0.22" stopColor="#9fd8ff" />
            <stop offset="0.4" stopColor="#b8ffe4" />
            <stop offset="0.55" stopColor="#ffe9b0" />
            <stop offset="0.72" stopColor="#ffc2ea" />
            <stop offset="0.88" stopColor="#b9a6ff" />
          </linearGradient>
        </defs>

        <g className="intro__pixeles" filter="url(#intro-brillo)">
          {pixeles.map((p) => (
            <rect
              key={`${p.x}-${p.y}`}
              x={p.x + 0.6}
              y={p.y + 0.6}
              width={CELDA - 1.2}
              height={CELDA - 1.2}
              rx="1.2"
              style={variables(INICIO_LETRAS + p.retraso - desfase, p.tono)}
            />
          ))}
        </g>

        <g className="intro__nitido">
          <path d={TRAZO_LOGO} fill="#fff" transform={`translate(0 ${ICONO.y}) scale(${ICONO.alto / 260})`} />
          <text x={TEXTO.x} y={TEXTO.base} fontSize="100" fontWeight="700" textLength={TEXTO.ancho} lengthAdjust="spacingAndGlyphs" fill="#fff">
            Prime Cut
          </text>
          <rect x={ETIQUETA.x} y={ETIQUETA.y} width={ETIQUETA.ancho} height={ETIQUETA.alto} rx={ETIQUETA.radio} fill="url(#intro-holo)" />
          <text x={ETIQUETA.x + ETIQUETA.ancho / 2} y={ETIQUETA.y + 52} fontSize="50" fontWeight="800" letterSpacing="4" textAnchor="middle" fill="#1a1236">
            PRO
          </text>
        </g>
      </svg>
    </div>
  )
}
