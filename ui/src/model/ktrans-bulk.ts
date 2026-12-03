/**
 * Transiciones nuevas de la segunda vuelta. Cada una es una coreografía pensada para
 * ella: lo que hace el que sale y lo que hace el que entra van por curvas distintas
 * (anticipación, retardo, rebote, dos golpes…), no por cambios de cantidad ni de color.
 * Solo usan los números de siempre, así que la vista previa y la exportación coinciden.
 */
import type { Own } from './ktrans-more.ts'

const TURN = Math.PI * 2
const clamp01 = (p: number) => Math.max(0, Math.min(1, p))
/** Sube y baja: vale 0 al empezar y al acabar. */
const hump = (p: number) => Math.sin(Math.PI * p)
const arch = (p: number) => hump(p) ** 2
const swing = (p: number) => hump(p) * Math.cos(Math.PI * p)
const twin = (p: number) => Math.sin(2 * Math.PI * p) ** 2
const triple = (p: number) => Math.sin(3 * Math.PI * p) ** 2
const bump = (p: number, from: number, to: number) => {
  const q = (p - from) / (to - from)
  return q > 0 && q < 1 ? Math.sin(Math.PI * q) : 0
}
const ease = (p: number) => p * p * (3 - 2 * p)
const back = (p: number) => (p <= 0 ? 0 : 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2)
const cross = (p: number) => clamp01((p - 0.3) / 0.4)
const late = (p: number) => clamp01((p - 0.55) / 0.45)

const own = (group: string, id: string, name: string, at: Own['at']): Own => ({ group, id: `k-${id}`, name, at })

export const BULK_TRANSITIONS: Own[] = [
  // ── Choques: el que sale se anticipa y el que entra llega tarde ────────────
  own('Choques', 'golpeIzq', 'Golpe por la izquierda', (p) => ({
    a: { dx: -0.35 * hump(p), angle: 0.06 * arch(p), blur: 0.02 * arch(p) },
    b: { dx: -0.5 * bump(p, 0.1, 0.9), zoom: 1 - 0.12 * bump(p, 0.1, 0.9), split: 0.015 * bump(p, 0.1, 0.9), alpha: cross(p) },
  })),
  own('Choques', 'golpeDer', 'Golpe por la derecha', (p) => ({
    a: { dx: 0.32 * arch(p), sx: 1 + 0.15 * swing(p) },
    b: { dx: 0.55 * bump(p, 0.05, 0.85), angle: 0.08 * bump(p, 0.05, 0.85), mirrorx: 0.25 * bump(p, 0.05, 0.85), alpha: ease(p) },
  })),
  own('Choques', 'golpeAlto', 'Golpe por arriba', (p) => ({
    a: { zoom: 1 + 0.28 * hump(p), dy: -0.18 * swing(p) },
    b: { dy: -0.6 * bump(p, 0.15, 0.95), skew: 0.08 * bump(p, 0.15, 0.95), flash: 0.12 * bump(p, 0.15, 0.95), alpha: late(p) },
  })),
  own('Choques', 'golpeBajo', 'Golpe por abajo', (p) => ({
    a: { zoom: 1 - 0.2 * arch(p), dx: 0.22 * twin(p) },
    b: { dy: 0.5 * bump(p, 0.2, 0.8), zoom: 1 + 0.22 * bump(p, 0.2, 0.8), dither: 0.2 * bump(p, 0.2, 0.8), alpha: clamp01(p * 1.4) },
  })),
  own('Choques', 'cruzado', 'Choque cruzado', (p) => ({
    a: { dx: 0.3 * hump(p), dy: -0.3 * hump(p), angle: -0.1 * hump(p) },
    b: { dx: -0.4 * bump(p, 0.05, 0.75), dy: 0.4 * bump(p, 0.05, 0.75), zoom: 1 + 0.15 * bump(p, 0.05, 0.75), alpha: cross(p) },
  })),
  own('Choques', 'dobleOnda', 'Doble empujón', (p) => ({
    a: { dx: -0.2 * arch(p), zoom: 1 + 0.18 * twin(p) },
    b: { dx: 0.3 * bump(p, 0, 0.7), dy: -0.2 * bump(p, 0.3, 1), sx: 1 + 0.2 * twin(p), alpha: cross(p) },
  })),
  own('Choques', 'retrocesoLuz', 'Retroceso con destello', (p) => ({
    a: { zoom: 1 + 0.35 * hump(p), dy: 0.12 * swing(p) },
    b: { zoom: 1 + 0.25 * bump(p, 0.25, 0.9), dy: -0.3 * bump(p, 0.25, 0.9), dark: 0.3 * bump(p, 0.25, 0.9), alpha: late(p) },
  })),
  own('Choques', 'embestida', 'Embestida', (p) => ({
    a: { sx: 1 + 0.4 * arch(p), sy: 1 - 0.1 * arch(p) },
    b: { sx: 1 + 0.25 * bump(p, 0.1, 0.8), zoom: 1 - 0.2 * bump(p, 0.1, 0.8), angle: 0.05 * bump(p, 0.1, 0.8), alpha: cross(p) },
  })),
  own('Choques', 'derrape', 'Derrape', (p) => ({
    a: { dx: 0.4 * swing(p), skew: 0.15 * hump(p), blur: 0.025 * arch(p) },
    b: { dx: -0.5 * bump(p, 0.2, 0.95), skew: -0.1 * bump(p, 0.2, 0.95), grain: 0.2 * bump(p, 0.2, 0.95), alpha: ease(p) },
  })),
  own('Choques', 'saltoAtras', 'Salto hacia atrás', (p) => ({
    a: { dy: 0.25 * arch(p), zoom: 1 - 0.15 * hump(p) },
    b: { dy: 0.55 * bump(p, 0, 0.75), angle: -0.12 * bump(p, 0, 0.75), blur: 0.02 * bump(p, 0, 0.75), alpha: cross(p) },
  })),
  own('Choques', 'escalonado', 'Choque a escalones', (p) => ({
    a: { dx: -0.25 * Math.floor(hump(p) * 4) / 4, zoom: 1 + 0.2 * hump(p) },
    b: { dx: 0.4 * Math.floor(bump(p, 0.1, 0.9) * 5) / 5, blocks: 0.2 * bump(p, 0.1, 0.9), alpha: late(p) },
  })),
  own('Choques', 'reboteLateral', 'Rebote lateral', (p) => ({
    a: { dx: -0.4 * arch(p), sy: 1 - 0.08 * twin(p) },
    b: { dx: 0.35 * bump(p, 0, 0.6), zoom: 1 + 0.3 * bump(p, 0.4, 1), spin: 0.15 * bump(p, 0.4, 1), alpha: cross(p) },
  })),

  // ── Zoom coreografiado: cada uno mira y se mueve a su manera ───────────────
  own('Zoom', 'centroEntra', 'Entra por el centro', (p) => ({
    a: { zoom: 1 + 0.6 * hump(p), blur: 0.03 * arch(p) },
    b: { zoom: 1 - 0.35 * bump(p, 0.15, 0.9), cx: 0.5, cy: 0.5, alpha: cross(p) },
  })),
  own('Zoom', 'esquinaEntra', 'Entra desde una esquina', (p) => ({
    a: { zoom: 1 + 0.45 * arch(p), angle: 0.1 * hump(p) },
    b: { zoom: 1 - 0.6 * bump(p, 0.1, 0.85), cx: 0.15, cy: 0.15, spin: 0.2 * bump(p, 0.1, 0.85), alpha: ease(p) },
  })),
  own('Zoom', 'dobleGolpe', 'Zoom de dos golpes', (p) => ({
    a: { zoom: 1 + 0.4 * twin(p), blur: 0.02 * twin(p) },
    b: { zoom: 1 + 0.5 * twin(p), zblur: 0.04 * arch(p), alpha: cross(p) },
  })),
  own('Zoom', 'retrocede', 'Zoom que retrocede', (p) => ({
    a: { zoom: 1 - 0.3 * arch(p), dy: 0.1 * swing(p) },
    b: { zoom: 1 + 0.7 * bump(p, 0.1, 0.9), zblur: 0.03 * bump(p, 0.1, 0.9), alpha: late(p) },
  })),
  own('Zoom', 'atraviesa', 'Atraviesa girando', (p) => ({
    a: { zoom: 1 + 0.8 * hump(p), zblur: 0.05 * arch(p) },
    b: { zoom: 1 + 0.4 * swing(p), spin: 0.2 * arch(p), alpha: cross(p) },
  })),
  own('Zoom', 'elastico', 'Zoom de goma', (p) => ({
    a: { zoom: 1 + 0.3 * arch(p) },
    b: { zoom: 1 + 0.6 * triple(p), alpha: back(p) },
  })),
  own('Zoom', 'pivoteAlto', 'Zoom desde arriba', (p) => ({
    a: { zoom: 1 + 0.5 * hump(p), fish: 0.15 * hump(p) },
    b: { zoom: 1 - 0.5 * bump(p, 0.12, 0.88), cx: 0.5, cy: 0.1, fish: 0.25 * bump(p, 0.12, 0.88), alpha: cross(p) },
  })),
  own('Zoom', 'pivoteBajo', 'Zoom desde abajo', (p) => ({
    a: { zoom: 1 - 0.35 * arch(p), bulge: 0.2 * arch(p) },
    b: { zoom: 1 + 0.55 * bump(p, 0.05, 0.8), cx: 0.5, cy: 0.9, bulge: -0.3 * bump(p, 0.05, 0.8), alpha: ease(p) },
  })),
  own('Zoom', 'latido', 'Zoom que late', (p) => ({
    a: { zoom: 1 + 0.2 * triple(p), blur: 0.01 * triple(p) },
    b: { zoom: 1 + 0.3 * twin(p), halftone: 0.3 * twin(p), alpha: cross(p) },
  })),
  own('Zoom', 'giraEntra', 'Zoom girando al entrar', (p) => ({
    a: { zoom: 1 + 0.5 * hump(p), angle: 0.3 * swing(p) },
    b: { zoom: 1 + 0.35 * bump(p, 0.15, 0.95), angle: -0.4 * arch(p), alpha: cross(p) },
  })),
  own('Zoom', 'cizalla', 'Zoom con cizalla', (p) => ({
    a: { zoom: 1 + 0.4 * arch(p), skew: 0.2 * hump(p) },
    b: { zoom: 1 - 0.3 * bump(p, 0.1, 0.85), skew: -0.25 * bump(p, 0.1, 0.85), alpha: late(p) },
  })),
  own('Zoom', 'tunelEntra', 'Zoom por el túnel', (p) => ({
    a: { zoom: 1 + 0.5 * hump(p), tunnel: 0.4 * arch(p) },
    b: { zoom: 1 + 0.3 * bump(p, 0.1, 0.9), tunnel: 0.5 * bump(p, 0.1, 0.9), polar: 0.2 * bump(p, 0.1, 0.9), alpha: cross(p) },
  })),
  own('Zoom', 'espejoEntra', 'Zoom espejado', (p) => ({
    a: { zoom: 1 + 0.6 * arch(p), mirrorx: 0.3 * hump(p) },
    b: { zoom: 1 - 0.4 * bump(p, 0.2, 0.95), mirrory: 0.4 * bump(p, 0.2, 0.95), alpha: ease(p) },
  })),
  own('Zoom', 'caleidoEntra', 'Zoom caleidoscópico', (p) => ({
    a: { kaleido: 0.5 * arch(p), zoom: 1 + 0.3 * hump(p) },
    b: { kaleido: 0.6 * bump(p, 0.15, 0.9), zoom: 1 + 0.4 * bump(p, 0.15, 0.9), angle: 0.2 * bump(p, 0.15, 0.9), alpha: cross(p) },
  })),

  // ── Giros y pliegues ──────────────────────────────────────────────────────
  own('Giros', 'mediaVuelta', 'Media vuelta encontrada', (p) => ({
    a: { angle: 1.5 * hump(p) },
    b: { angle: -1.2 * bump(p, 0.1, 0.9), zoom: 1 + 0.2 * bump(p, 0.1, 0.9), alpha: cross(p) },
  })),
  own('Giros', 'vueltaDoble', 'Vuelta y contravuelta', (p) => ({
    a: { angle: TURN * arch(p), blur: 0.02 * arch(p) },
    b: { angle: -TURN * twin(p), blur: 0.03 * twin(p), alpha: ease(p) },
  })),
  own('Giros', 'moneda', 'Moneda que gira', (p) => ({
    a: { sx: 1 - 0.7 * arch(p), angle: 0.2 * hump(p) },
    b: { sx: 1 - 0.7 * bump(p, 0.1, 0.9), mirrorx: 0.3 * bump(p, 0.1, 0.9), alpha: late(p) },
  })),
  own('Giros', 'bisagra', 'Bisagra con caída', (p) => ({
    a: { angle: 0.8 * swing(p), dark: 0.25 * arch(p) },
    b: { angle: -1.5 * bump(p, 0, 0.8), skew: 0.2 * bump(p, 0, 0.8), alpha: cross(p) },
  })),
  own('Giros', 'tornado', 'Tornado', (p) => ({
    a: { swirl: 3 * arch(p), angle: 0.5 * hump(p) },
    b: { swirl: -3.5 * bump(p, 0.1, 0.95), zoom: 1 - 0.3 * bump(p, 0.1, 0.95), alpha: cross(p) },
  })),
  own('Giros', 'pliegueDoble', 'Pliegue doble', (p) => ({
    a: { mirrorx: 0.8 * arch(p), angle: 0.2 * hump(p) },
    b: { mirrory: 0.9 * bump(p, 0.15, 0.9), angle: -0.3 * bump(p, 0.15, 0.9), alpha: ease(p) },
  })),
  own('Giros', 'aspa', 'Giro en aspa', (p) => ({
    a: { mirrorx: 0.5 * hump(p), mirrory: 0.5 * hump(p), angle: 0.4 * arch(p) },
    b: { mirrorx: 0.6 * bump(p, 0.1, 0.85), mirrory: 0.2 * bump(p, 0.1, 0.85), skew: -0.15 * bump(p, 0.1, 0.85), alpha: cross(p) },
  })),
  own('Giros', 'estrella', 'Estrella que gira', (p) => ({
    a: { kaleido: 0.7 * arch(p), angle: 0.6 * hump(p) },
    b: { kaleido: 0.9 * bump(p, 0.2, 0.95), polar: 0.3 * bump(p, 0.2, 0.95), alpha: late(p) },
  })),
  own('Giros', 'espiralLenta', 'Espiral lenta', (p) => ({
    a: { spin: 0.4 * arch(p), polar: 0.3 * hump(p) },
    b: { spin: -0.5 * bump(p, 0.15, 0.9), polar: 0.4 * bump(p, 0.15, 0.9), tunnel: 0.3 * bump(p, 0.15, 0.9), alpha: cross(p) },
  })),
  own('Giros', 'cubo', 'Cubo que se abre', (p) => ({
    a: { rx: 0.4 * hump(p), ry: 0.3 * arch(p), persp: 2 },
    b: { rx: -0.5 * bump(p, 0.1, 0.9), ry: 0.4 * bump(p, 0.1, 0.9), persp: 2.5, alpha: ease(p) },
  })),
  own('Giros', 'cilindro', 'Cilindro', (p) => ({
    a: { cyl: 0.6 * arch(p), cylturn: 0.4 * hump(p) },
    b: { cyl: 0.7 * bump(p, 0.2, 0.95), cylturn: -0.5 * bump(p, 0.2, 0.95), alpha: cross(p) },
  })),
  own('Giros', 'esfera', 'Esfera', (p) => ({
    a: { sph: 0.5 * hump(p), sphturn: 0.3 * arch(p) },
    b: { sph: 0.6 * bump(p, 0.1, 0.85), sphturn: 0.5 * bump(p, 0.1, 0.85), angle: 0.2 * bump(p, 0.1, 0.85), alpha: late(p) },
  })),

  // ── Cortinas, máscaras e iris ─────────────────────────────────────────────
  own('Máscaras', 'cortinaLado', 'Cortina desde un lado', (p) => ({
    a: { mkind: 1, mangle: 0, mblur: 0.06 * hump(p), mx: 0.2, msize: 0.1 },
    b: { mkind: 1, mangle: Math.PI, mblur: 0.05 * bump(p, 0.1, 0.9), mx: 0.8, msize: 0.12, mfade: 0.4 * bump(p, 0.1, 0.9), alpha: cross(p) },
  })),
  own('Máscaras', 'cortinaCentro', 'Cortina desde el centro', (p) => ({
    a: { mkind: 2, mblur: 0.05 * arch(p), msize: 0.2, msoft: 0.5 },
    b: { mkind: 2, mblur: 0.04 * bump(p, 0.15, 0.9), msize: 0.1, msoft: 0.3, mfade: 0.5 * bump(p, 0.15, 0.9), alpha: ease(p) },
  })),
  own('Máscaras', 'cortinaFranja', 'Cortina en franja', (p) => ({
    a: { mkind: 3, mangle: 0.6, mblur: 0.05 * hump(p), msize: 0.3 },
    b: { mkind: 3, mangle: -0.7, mblur: 0.06 * bump(p, 0.1, 0.85), msize: 0.2, msoft: 0.6, mfade: 0.35 * bump(p, 0.1, 0.85), alpha: cross(p) },
  })),
  own('Máscaras', 'persiana', 'Persiana que baja', (p) => ({
    a: { mkind: 1, mangle: Math.PI / 2, mblur: 0.05 * arch(p), msize: 0.4, bars: 0.15 * arch(p) },
    b: { mkind: 1, mangle: -Math.PI / 2, mblur: 0.04 * bump(p, 0.1, 0.9), msize: 0.3, bars: 0.2 * bump(p, 0.1, 0.9), alpha: late(p) },
  })),
  own('Máscaras', 'irisAbre', 'Iris que se abre', (p) => ({
    a: { mkind: 2, mblur: 0.06 * hump(p), msize: 0.05 + 0.5 * hump(p), dark: 0.35 * arch(p) },
    b: { mkind: 2, mblur: 0.03 * bump(p, 0.2, 0.9), msize: 0.6 * bump(p, 0.2, 0.9), mfade: 0.4 * bump(p, 0.2, 0.9), alpha: cross(p) },
  })),
  own('Máscaras', 'focoCorre', 'Foco que corre', (p) => ({
    a: { mkind: 2, mblur: 0.05 * arch(p), mx: 0.2 + 0.3 * hump(p), my: 0.5, msize: 0.2 },
    b: { mkind: 2, mblur: 0.04 * bump(p, 0.1, 0.9), mx: 0.8 - 0.3 * bump(p, 0.1, 0.9), my: 0.4, msize: 0.25, alpha: ease(p) },
  })),
  own('Máscaras', 'bandaCruza', 'Banda que cruza', (p) => ({
    a: { mkind: 3, mangle: 0.2, mblur: 0.05 * hump(p), msize: 0.5 * hump(p), msoft: 0.2 },
    b: { mkind: 3, mangle: Math.PI + 0.2, mblur: 0.05 * bump(p, 0.15, 0.9), msize: 0.4 * bump(p, 0.15, 0.9), mfade: 0.4 * bump(p, 0.15, 0.9), alpha: cross(p) },
  })),
  own('Máscaras', 'esquinaFoco', 'Foco de esquina', (p) => ({
    a: { mkind: 2, mblur: 0.04 * arch(p), mx: 0.15, my: 0.15, msize: 0.1 },
    b: { mkind: 2, mblur: 0.05 * bump(p, 0.1, 0.85), mx: 0.85, my: 0.85, msize: 0.3, msoft: 0.7, alpha: late(p) },
  })),
  own('Máscaras', 'lineaSuave', 'Línea suave', (p) => ({
    a: { mkind: 1, mangle: 0.9, mblur: 0.03 * hump(p), msoft: 0.9, msize: -0.2 },
    b: { mkind: 1, mangle: -0.9, mblur: 0.03 * bump(p, 0.2, 0.95), msoft: 0.9, msize: 0.2, mfade: 0.3 * bump(p, 0.2, 0.95), alpha: cross(p) },
  })),
  own('Máscaras', 'dobleCortina', 'Doble cortina', (p) => ({
    a: { mkind: 3, mangle: Math.PI / 2, mblur: 0.04 * arch(p), msize: 0.15, minvert: 0 },
    b: { mkind: 3, mangle: Math.PI / 2, mblur: 0.04 * bump(p, 0.1, 0.9), msize: 0.25, minvert: 1, mfade: 0.45 * bump(p, 0.1, 0.9), alpha: ease(p) },
  })),
  own('Máscaras', 'focoPequeno', 'Foco que se cierra', (p) => ({
    a: { mkind: 2, mblur: 0.05 * hump(p), msize: 0.55 - 0.5 * ease(p), msoft: 0.15, zoom: 1 + 0.3 * ease(p) },
    b: { mkind: 2, mblur: 0.03 * bump(p, 0.25, 0.95), msize: 0.05 + 0.5 * late(p), msoft: 0.2, mfade: 0.6 * bump(p, 0.25, 0.95), zoom: 1 + 0.35 * bump(p, 0.5, 1), alpha: late(p) },
  })),
  own('Máscaras', 'franjaGirando', 'Franja girando', (p) => ({
    a: { mkind: 3, mangle: 0.3 + 1.2 * hump(p), mblur: 0.04 * arch(p), msize: 0.3 },
    b: { mkind: 3, mangle: -0.3 - 1.2 * bump(p, 0.1, 0.9), mblur: 0.04 * bump(p, 0.1, 0.9), msize: 0.35, mfade: 0.3 * bump(p, 0.1, 0.9), alpha: cross(p) },
  })),
  own('Máscaras', 'barridoBlando', 'Barrido que se inclina', (p) => ({
    a: { mkind: 1, mangle: -0.6 + 1.2 * ease(p), mblur: 0.02 * hump(p), msoft: 1, msize: -0.4 + 0.8 * ease(p), skew: 0.12 * swing(p) },
    b: { mkind: 1, mangle: 0.9 - 0.9 * ease(p), mblur: 0.02 * bump(p, 0.2, 0.95), msoft: 1, msize: 0.4, mfade: 0.2 * bump(p, 0.2, 0.95), dx: 0.12 * bump(p, 0.2, 0.95), alpha: ease(p) },
  })),
  own('Máscaras', 'nieblaEntra', 'Niebla que entra', (p) => ({
    a: { mkind: 2, mblur: 0.04 * hump(p), msize: 0.4, msoft: 1.2, blur: 0.01 * hump(p) },
    b: { mkind: 2, mblur: 0.05 * bump(p, 0.1, 0.9), msize: 0.2, msoft: 1.4, mfade: 0.5 * bump(p, 0.1, 0.9), alpha: cross(p) },
  })),

  // ── Luz y destellos ───────────────────────────────────────────────────────
  own('Luces', 'barreIzq', 'Dos luces que se cruzan', (p) => ({
    a: { leak: 0.8 * twin(p), leakX: ease(p), leakY: 0.35, leakR: 1, leakG: 0.9, leakB: 0.7, skew: 0.07 * swing(p), zoom: 1 + 0.12 * arch(p) },
    b: { leak: 0.7 * bump(p, 0.35, 0.95), leakX: 1 - ease(p), leakY: 0.65, leakR: 0.9, leakG: 0.95, leakB: 1, dx: -0.1 * bump(p, 0.35, 0.95), alpha: cross(p) },
  })),
  own('Luces', 'destelloEntrada', 'Destello de entrada', (p) => ({
    a: { flash: 0.5 * arch(p), zoom: 1 + 0.15 * hump(p) },
    b: { flash: 0.7 * bump(p, 0.1, 0.8), zoom: 1 + 0.2 * bump(p, 0.1, 0.8), alpha: late(p) },
  })),
  own('Luces', 'negroEntrada', 'Entrada desde negro', (p) => ({
    a: { dark: 0.6 * arch(p), zoom: 1 - 0.1 * arch(p) },
    b: { dark: 0.5 * bump(p, 0.15, 0.9), dy: -0.1 * bump(p, 0.15, 0.9), alpha: cross(p) },
  })),
  own('Luces', 'anilloLuz', 'Anillo de luz', (p) => ({
    a: { leak: 0.8 * hump(p), leakX: 0.5, leakY: 0.5, rip: 0.05 * hump(p), ripf: 18, ripph: p * 12 },
    b: { leak: 0.6 * bump(p, 0.15, 0.9), leakX: 0.5, leakY: 0.5, rip: 0.04 * bump(p, 0.15, 0.9), ripf: 22, ripph: -p * 14, alpha: cross(p) },
  })),
  own('Luces', 'luzEstrella', 'Luz en estrella', (p) => ({
    a: { leak: 0.7 * arch(p), kaleido: 0.4 * hump(p), leakX: 0.5, leakY: 0.5, leakR: 1, leakG: 0.85, leakB: 0.6 },
    b: { leak: 0.6 * bump(p, 0.1, 0.9), mirrorx: 0.5 * bump(p, 0.1, 0.9), leakX: 0.5, leakY: 0.5, alpha: ease(p) },
  })),
  own('Luces', 'luzTunel', 'Luz en túnel', (p) => ({
    a: { leak: 0.6 * hump(p), tunnel: 0.4 * arch(p), leakX: 0.5, leakY: 0.5 },
    b: { leak: 0.5 * bump(p, 0.15, 0.9), polar: 0.4 * bump(p, 0.15, 0.9), leakX: 0.5, leakY: 0.5, alpha: cross(p) },
  })),
  own('Luces', 'luzEsquina', 'Luz desde la esquina', (p) => ({
    a: { leak: 0.75 * arch(p), skew: 0.15 * hump(p), leakX: 0.1, leakY: 0.1 },
    b: { leak: 0.65 * bump(p, 0.1, 0.85), skew: -0.2 * bump(p, 0.1, 0.85), leakX: 0.9, leakY: 0.9, alpha: late(p) },
  })),
  own('Luces', 'luzCortina', 'Luz en cortina', (p) => ({
    a: { leak: 0.8 * hump(p), mkind: 1, mangle: 0.5, mblur: 0.03 * hump(p), msize: 0.2 },
    b: { leak: 0.7 * bump(p, 0.1, 0.9), mkind: 1, mangle: -0.5, mblur: 0.03 * bump(p, 0.1, 0.9), msize: 0.3, alpha: cross(p) },
  })),
  own('Luces', 'luzGrano', 'Luz con grano', (p) => ({
    a: { leak: 0.6 * arch(p), grain: 0.3 * hump(p), leakX: 0.5, leakY: 0.2 },
    b: { leak: 0.5 * bump(p, 0.15, 0.95), grain: 0.5 * bump(p, 0.15, 0.95), leakX: 0.5, leakY: 0.8, alpha: ease(p) },
  })),
  own('Luces', 'luzOndas', 'Luz ondulada', (p) => ({
    a: { leak: 0.65 * hump(p), wave: 0.03 * hump(p), waves: 4, phase: p * 12, leakX: 0.5, leakY: 0.5 },
    b: { leak: 0.55 * bump(p, 0.1, 0.9), wave: 0.05 * bump(p, 0.1, 0.9), waves: 6, phase: -p * 16, leakX: 0.5, leakY: 0.5, alpha: cross(p) },
  })),
  own('Luces', 'contraluz', 'Contraluz', (p) => ({
    a: { contour: 0.6 * arch(p), flash: 0.2 * hump(p) },
    b: { contour: 0.8 * bump(p, 0.15, 0.9), dark: 0.3 * bump(p, 0.15, 0.9), alpha: late(p) },
  })),
  own('Luces', 'neonEntra', 'Neón que entra', (p) => ({
    a: { halftone: 0.5 * hump(p), leak: 0.5 * arch(p), leakX: 0.5, leakY: 0.5, leakR: 1, leakG: 0.2, leakB: 0.8 },
    b: { poster: 0.5 * bump(p, 0.1, 0.9), leak: 0.4 * bump(p, 0.1, 0.9), leakX: 0.5, leakY: 0.5, alpha: cross(p) },
  })),

  // ── Texturas y glitch ─────────────────────────────────────────────────────
  own('Texturas', 'bloquesRompen', 'Bloques que rompen', (p) => ({
    a: { blocks: 0.6 * arch(p), seed: Math.floor(p * 9) * hump(p), zoom: 1 + 0.1 * arch(p) },
    b: { blocks: 0.8 * bump(p, 0.1, 0.9), split: 0.02 * bump(p, 0.1, 0.9), alpha: cross(p) },
  })),
  own('Texturas', 'pixelesCaen', 'Píxeles que caen', (p) => ({
    a: { pixel: 0.06 * hump(p), dy: 0.12 * twin(p) },
    b: { pixel: 0.08 * bump(p, 0.1, 0.9), dx: -0.2 * bump(p, 0.1, 0.9), alpha: ease(p) },
  })),
  own('Texturas', 'tramaEntra', 'Trama que entra', (p) => ({
    a: { dither: 0.6 * arch(p), contrast: 1 + 0.2 * arch(p) },
    b: { dither: 0.8 * bump(p, 0.15, 0.9), poster: 0.3 * bump(p, 0.15, 0.9), alpha: cross(p) },
  })),
  own('Texturas', 'posteriza', 'Posteriza', (p) => ({
    a: { poster: 0.7 * hump(p), saturation: 1 + 0.3 * hump(p) },
    b: { poster: 0.5 * bump(p, 0.1, 0.85), hue: 0.8 * bump(p, 0.1, 0.85), alpha: late(p) },
  })),
  own('Texturas', 'semitonoGira', 'Semitono que gira', (p) => ({
    a: { halftone: 0.6 * arch(p), angle: 0.4 * hump(p) },
    b: { halftone: 0.5 * bump(p, 0.1, 0.9), angle: -0.3 * bump(p, 0.1, 0.9), alpha: cross(p) },
  })),
  own('Texturas', 'contornoCruza', 'Contorno que cruza', (p) => ({
    a: { contour: 0.8 * arch(p), split: 0.01 * hump(p) },
    b: { contour: 0.6 * bump(p, 0.2, 0.95), scan: 0.5 * bump(p, 0.2, 0.95), alpha: ease(p) },
  })),
  own('Texturas', 'scanRueda', 'Barrido que rueda', (p) => ({
    a: { scan: 0.6 * hump(p), dy: 0.15 * swing(p) },
    b: { scan: 0.8 * bump(p, 0.15, 0.9), grain: 0.3 * bump(p, 0.15, 0.9), alpha: cross(p) },
  })),
  own('Texturas', 'glitchTiras', 'Glitch en tiras', (p) => ({
    a: { vslice: 0.4 * arch(p), vbands: 12, seed: Math.floor(p * 12) * hump(p) },
    b: { vslice: 0.6 * bump(p, 0.1, 0.85), split: 0.02 * bump(p, 0.1, 0.85), alpha: late(p) },
  })),
  own('Texturas', 'glitchBloques', 'Glitch de bloques', (p) => ({
    a: { blocks: 0.5 * hump(p), slice: 0.1 * arch(p), seed: Math.floor(p * 8) * hump(p) },
    b: { blocks: 0.4 * bump(p, 0.15, 0.9), slice: -0.08 * bump(p, 0.15, 0.9), dither: 0.3 * bump(p, 0.15, 0.9), alpha: cross(p) },
  })),
  own('Texturas', 'glitchCaleido', 'Glitch caleidoscópico', (p) => ({
    a: { kaleido: 0.5 * arch(p), slice: 0.1 * hump(p), seed: Math.floor(p * 10) * hump(p) },
    b: { kaleido: 0.7 * bump(p, 0.1, 0.9), split: 0.03 * bump(p, 0.1, 0.9), alpha: ease(p) },
  })),
  own('Texturas', 'lluviaBits', 'Lluvia de bits', (p) => ({
    a: { pixel: 0.04 * arch(p), scan: 0.5 * hump(p) },
    b: { dither: 0.7 * bump(p, 0.15, 0.9), grain: 0.4 * bump(p, 0.15, 0.9), alpha: cross(p) },
  })),
  own('Texturas', 'espejoRoto', 'Espejo roto', (p) => ({
    a: { mirrorx: 0.6 * hump(p), split: 0.02 * arch(p) },
    b: { mirrory: 0.7 * bump(p, 0.1, 0.85), split: -0.02 * bump(p, 0.1, 0.85), alpha: late(p) },
  })),
  own('Texturas', 'tramaOndas', 'Trama ondulada', (p) => ({
    a: { halftone: 0.4 * hump(p), wave: 0.03 * hump(p), waves: 5, phase: p * 10 },
    b: { dither: 0.5 * bump(p, 0.1, 0.9), wave: -0.04 * bump(p, 0.1, 0.9), waves: 7, phase: -p * 14, alpha: cross(p) },
  })),
  own('Texturas', 'contornoPolar', 'Contorno polar', (p) => ({
    a: { contour: 0.5 * arch(p), polar: 0.3 * hump(p) },
    b: { contour: 0.7 * bump(p, 0.15, 0.95), polar: -0.4 * bump(p, 0.15, 0.95), alpha: ease(p) },
  })),

  // ── Fluido y lentes ───────────────────────────────────────────────────────
  own('Fluidos', 'olaEntra', 'Ola que entra', (p) => ({
    a: { wave: 0.06 * hump(p), waves: 3, phase: p * 8, zoom: 1 + 0.08 * arch(p) },
    b: { wave: 0.1 * bump(p, 0.1, 0.9), waves: 4, phase: -p * 10, dy: -0.15 * bump(p, 0.1, 0.9), alpha: cross(p) },
  })),
  own('Fluidos', 'olaSale', 'Ola que se lleva', (p) => ({
    a: { wave: 0.08 * arch(p), waves: 6, phase: p * 12, dx: 0.2 * hump(p) },
    b: { wave: 0.05 * bump(p, 0.15, 0.95), waves: 2, phase: p * 6, zoom: 1 - 0.1 * bump(p, 0.15, 0.95), alpha: ease(p) },
  })),
  own('Fluidos', 'remolinoEntra', 'Remolino que entra', (p) => ({
    a: { swirl: 2.5 * arch(p), zoom: 1 + 0.15 * hump(p) },
    b: { swirl: -3 * bump(p, 0.1, 0.9), zoom: 1 + 0.2 * bump(p, 0.1, 0.9), alpha: cross(p) },
  })),
  own('Fluidos', 'vortice', 'Vórtice', (p) => ({
    a: { swirl: 3.5 * hump(p), polar: 0.4 * arch(p), rip: 0.02 * arch(p), ripf: 14, ripph: p * 10 },
    b: { swirl: -2.5 * bump(p, 0.15, 0.9), polar: -0.3 * bump(p, 0.15, 0.9), rip: 0.03 * bump(p, 0.15, 0.9), alpha: late(p) },
  })),
  own('Fluidos', 'ojoPez', 'Pecera', (p) => ({
    a: { fish: 0.6 * hump(p), zoom: 1 + 0.2 * arch(p) },
    b: { fish: -0.7 * bump(p, 0.1, 0.9), zoom: 1 - 0.2 * bump(p, 0.1, 0.9), alpha: cross(p) },
  })),
  own('Fluidos', 'abombado', 'Abombado girando', (p) => ({
    a: { bulge: 0.7 * arch(p), spin: 0.2 * hump(p) },
    b: { bulge: -0.5 * bump(p, 0.15, 0.95), spin: -0.3 * bump(p, 0.15, 0.95), alpha: ease(p) },
  })),
  own('Fluidos', 'tunelCurvo', 'Túnel curvo', (p) => ({
    a: { tunnel: 0.5 * hump(p), bendy: 0.3 * arch(p) },
    b: { tunnel: 0.7 * bump(p, 0.1, 0.85), bendy: -0.4 * bump(p, 0.1, 0.85), alpha: cross(p) },
  })),
  own('Fluidos', 'ondasRadiales', 'Ondas radiales', (p) => ({
    a: { rip: 0.06 * arch(p), ripf: 20, ripph: p * 9 },
    b: { rip: 0.05 * bump(p, 0.2, 0.95), ripf: 30, ripph: -p * 15, mirrorx: 0.3 * bump(p, 0.2, 0.95), alpha: late(p) },
  })),
  own('Fluidos', 'ondasEspejo', 'Ondas espejadas', (p) => ({
    a: { rip: 0.04 * hump(p), ripf: 16, ripph: p * 7, mirrorx: 0.4 * arch(p) },
    b: { rip: 0.05 * bump(p, 0.1, 0.9), ripf: 24, ripph: -p * 11, mirrory: 0.5 * bump(p, 0.1, 0.9), alpha: cross(p) },
  })),
  own('Fluidos', 'liquidoEntra', 'Líquido que entra', (p) => ({
    a: { wave: 0.05 * hump(p), waves: 8, phase: p * 14, blur: 0.008 * arch(p) },
    b: { wave: 0.08 * bump(p, 0.1, 0.9), waves: 5, phase: -p * 12, zoom: 1 + 0.15 * bump(p, 0.1, 0.9), alpha: cross(p) },
  })),
  own('Fluidos', 'distorsionCaleido', 'Distorsión caleidoscópica', (p) => ({
    a: { kaleido: 0.4 * hump(p), wave: 0.03 * arch(p), waves: 4, phase: p * 8 },
    b: { kaleido: 0.6 * bump(p, 0.15, 0.9), wave: -0.04 * bump(p, 0.15, 0.9), waves: 6, phase: -p * 10, alpha: ease(p) },
  })),
  own('Fluidos', 'distorsionPolar', 'Distorsión polar', (p) => ({
    a: { polar: 0.5 * hump(p), wave: 0.02 * arch(p), waves: 3, phase: p * 6 },
    b: { polar: -0.6 * bump(p, 0.1, 0.85), angle: 0.3 * bump(p, 0.1, 0.85), alpha: cross(p) },
  })),

  // ── Cine y fundidos ───────────────────────────────────────────────────────
  own('Cine', 'fundeNegro', 'Funde a negro con eco', (p) => ({
    a: { dark: 0.7 * arch(p), zoom: 1 - 0.12 * hump(p) },
    b: { dark: 0.5 * bump(p, 0.15, 0.95), grain: 0.2 * bump(p, 0.15, 0.95), alpha: cross(p) },
  })),
  own('Cine', 'fundeBlanco', 'Funde a blanco', (p) => ({
    a: { flash: 0.75 * arch(p), blur: 0.015 * arch(p) },
    b: { flash: 0.5 * bump(p, 0.1, 0.9), zoom: 1 + 0.1 * bump(p, 0.1, 0.9), alpha: late(p) },
  })),
  own('Cine', 'fundeGrano', 'Funde con grano', (p) => ({
    a: { grain: 0.5 * hump(p), saturation: 1 - 0.4 * hump(p), time: p },
    b: { grain: 0.3 * bump(p, 0.2, 0.95), contrast: 1 + 0.2 * bump(p, 0.2, 0.95), alpha: cross(p) },
  })),
  own('Cine', 'fundeCine', 'Funde de cine', (p) => ({
    a: { bars: 0.25 * arch(p), vignette: 0.5 * hump(p), time: p },
    b: { bars: 0.15 * bump(p, 0.1, 0.9), vignette: 0.3 * bump(p, 0.1, 0.9), alpha: ease(p) },
  })),
  own('Cine', 'fundeSuave', 'Funde suave', (p) => ({
    a: { blur: 0.03 * hump(p), zoom: 1 + 0.08 * hump(p) },
    b: { blur: 0.04 * bump(p, 0.2, 0.95), zoom: 1 - 0.06 * bump(p, 0.2, 0.95), alpha: cross(p) },
  })),
  own('Cine', 'fundeColor', 'Funde de color', (p) => ({
    a: { hue: 1.2 * hump(p), poster: 0.4 * hump(p) },
    b: { saturation: 1 + 0.6 * bump(p, 0.1, 0.9), contrast: 1 + 0.3 * bump(p, 0.1, 0.9), alpha: late(p) },
  })),
  own('Cine', 'cinemaScope', 'CinemaScope', (p) => ({
    a: { bars: 0.18 * hump(p), zoom: 1 + 0.1 * arch(p) },
    b: { bars: 0.12 * bump(p, 0.15, 0.9), dy: 0.08 * bump(p, 0.15, 0.9), alpha: cross(p) },
  })),
  own('Cine', 'polaroidEntra', 'Polaroid que entra', (p) => ({
    a: { poster: 0.5 * hump(p), vignette: 0.4 * hump(p) },
    b: { poster: 0.4 * bump(p, 0.1, 0.85), flash: 0.2 * bump(p, 0.1, 0.85), saturation: 1 - 0.3 * bump(p, 0.1, 0.85), alpha: ease(p) },
  })),
  own('Cine', 'proyector', 'Proyector viejo', (p) => ({
    a: { grain: 0.5 * arch(p), scan: 0.4 * hump(p), dark: 0.15 * hump(p), time: p },
    b: { grain: 0.3 * bump(p, 0.2, 0.95), dither: 0.3 * bump(p, 0.2, 0.95), alpha: cross(p) },
  })),
  own('Cine', 'desenfoqueEntrada', 'Entrada desenfocada', (p) => ({
    a: { blur: 0.02 * hump(p), zblur: 0.2 * arch(p) },
    b: { blur: 0.03 * bump(p, 0.1, 0.9), zblur: 0.15 * bump(p, 0.1, 0.9), alpha: late(p) },
  })),

  // ── Firmas: combinaciones que no se parecen a ninguna otra ────────────────
  own('Especiales', 'firmaMosaico', 'Mosaico que respira', (p) => ({
    a: { blocks: 0.5 * Math.floor(arch(p) * 6 + 0.5) / 6, pixel: 0.03 * hump(p), zoom: 1 + 0.12 * swing(p) },
    b: { blocks: 0.3 * bump(p, 0.1, 0.8), halftone: 0.4 * bump(p, 0.1, 0.8), alpha: cross(p) },
  })),
  own('Especiales', 'firmaOnda', 'Onda en escalera', (p) => ({
    a: { wave: 0.07 * Math.floor(twin(p) * 4 + 0.5) / 4, waves: 6, phase: p * 18 },
    b: { wave: 0.05 * bump(p, 0.15, 0.9), vslice: 0.2 * bump(p, 0.15, 0.9), vbands: 8, alpha: ease(p) },
  })),
  own('Especiales', 'firmaLente', 'Lente que estalla', (p) => ({
    a: { fish: 0.5 * hump(p), kaleido: 0.4 * arch(p), flash: 0.15 * hump(p) },
    b: { bulge: -0.6 * bump(p, 0.1, 0.9), mirrorx: 0.4 * bump(p, 0.1, 0.9), alpha: cross(p) },
  })),
  own('Especiales', 'firmaPapel', 'Papel que se arruga', (p) => ({
    a: { skew: 0.25 * Math.sin(p * 8) * arch(p), wave: 0.02 * hump(p), waves: 12, phase: p * 20 },
    b: { dither: 0.5 * bump(p, 0.15, 0.95), contour: 0.4 * bump(p, 0.15, 0.95), alpha: late(p) },
  })),
  own('Especiales', 'firmaTunelDoble', 'Túnel doble', (p) => ({
    a: { tunnel: 0.4 * hump(p), polar: 0.3 * arch(p), angle: 0.2 * hump(p) },
    b: { tunnel: -0.5 * bump(p, 0.1, 0.85), polar: 0.4 * bump(p, 0.1, 0.85), spin: 0.25 * bump(p, 0.1, 0.85), alpha: cross(p) },
  })),
  own('Especiales', 'firmaCostura', 'Costura de luz', (p) => ({
    a: { split: 0.04 * hump(p), mirrorx: 0.3 * arch(p), flash: 0.2 * hump(p) },
    b: { split: -0.03 * bump(p, 0.2, 0.95), mirrory: 0.4 * bump(p, 0.2, 0.95), leak: 0.4 * bump(p, 0.2, 0.95), leakX: 0.5, leakY: 0.5, alpha: ease(p) },
  })),
]
