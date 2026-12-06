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

/** Tiempos de la intro (s): el barrido forma las letras, luego el pulso y al final queda el logo. */
const INICIO_BARRIDO = 0.35
const TRAMO_BARRIDO = 1.9
const PULSO = 3.1

/** Degradado de la etiqueta PRO: los píxeles toman su color según dónde caen. */
const DEGRADADO: [number, string][] = [
  [0, '#c9b8ff'],
  [0.22, '#9fd8ff'],
  [0.4, '#b8ffe4'],
  [0.55, '#ffe9b0'],
  [0.72, '#ffc2ea'],
  [0.88, '#b9a6ff'],
  [1, '#c9b8ff'],
]

function colorEn(t: number) {
  const i = Math.max(1, DEGRADADO.findIndex(([parada]) => parada >= t))
  const [p0, c0] = DEGRADADO[i - 1]
  const [p1, c1] = DEGRADADO[i]
  const f = (t - p0) / (p1 - p0 || 1)
  const canal = (c: string, k: number) => parseInt(c.slice(1 + k * 2, 3 + k * 2), 16)
  const mezcla = [0, 1, 2].map((k) => Math.round(canal(c0, k) + (canal(c1, k) - canal(c0, k)) * f))
  return `rgb(${mezcla.join(' ')})`
}

type Pixel = { x: number; y: number; retraso: number; color: string }

const variables = (retraso: number, color: string) => ({ '--retraso': `${retraso.toFixed(3)}s`, '--color': color }) as CSSProperties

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
      // Barrido en diagonal de izquierda a derecha, con un poco de desorden para que se note cada cuadrito.
      pixeles.push({
        x,
        y,
        retraso: ((x + (ALTO - y) * 0.6) / (ANCHO + ALTO * 0.6)) * TRAMO_BARRIDO + azar(x, y) * 0.28,
        color: colorEn(Math.min(1, (x + y * 0.5) / (ANCHO + ALTO * 0.5))),
      })
    }
  }
  return pixeles
}

/** Intro de la página principal: un barrido de píxeles holográficos forma el logo, un pulso lo deforma y queda el nombre. */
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
      <span className="intro__pulso" />

      <svg className="intro__logo" viewBox={`-10 -10 ${ANCHO + 20} ${ALTO + 20}`}>
        <defs>
          {/* Pulso: el ruido desplaza el logo y vuelve a su sitio, como una onda que deforma la imagen. */}
          <filter id="intro-onda" x="-15%" y="-60%" width="130%" height="220%">
            <feTurbulence type="fractalNoise" baseFrequency="0.006 0.05" numOctaves="2" seed="7" result="ruido" />
            <feDisplacementMap in="SourceGraphic" in2="ruido" scale="0" xChannelSelector="R" yChannelSelector="G">
              <animate attributeName="scale" values="0;38;-14;0" keyTimes="0;0.3;0.65;1" dur="1.1s" begin={`${PULSO}s`} fill="freeze" />
            </feDisplacementMap>
          </filter>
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

        <g filter="url(#intro-onda)">
          <g className="intro__pixeles" filter="url(#intro-brillo)">
            {pixeles.map((p) => (
              <rect
                key={`${p.x}-${p.y}`}
                x={p.x + 0.6}
                y={p.y + 0.6}
                width={CELDA - 1.2}
                height={CELDA - 1.2}
                rx="1.2"
                style={variables(INICIO_BARRIDO + p.retraso - desfase, p.color)}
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
        </g>
      </svg>
    </div>
  )
}
