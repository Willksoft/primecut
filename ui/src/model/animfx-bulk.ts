/**
 * Efectos animados de la segunda vuelta. Cada uno es un gesto pensado para él, con su
 * propia curva de tiempo y su propia mezcla de movimiento, textura y luz. No hay
 * familias que solo cambien una cantidad, un periodo, una dirección ni un color.
 * Solo devuelven números de PARAMS, así que la vista previa y la exportación coinciden.
 */
import type { Params } from './animfx.ts'

type Row = [group: string, id: string, name: string, at: (t: number, a: number) => Params]

const TURN = Math.PI * 2
const hash = (n: number) => {
  const v = Math.sin(n * 91.7 + 13.13) * 43758.5453
  return v - Math.floor(v)
}
/** Golpe corto al empezar cada periodo: 1 y cae. */
const beat = (t: number, period: number, sharp = 8) => {
  const phase = ((t % period) + period) % period
  return Math.exp(-(phase / period) * sharp)
}
/** De 0 a 1 dentro del periodo. */
const saw = (t: number, period: number) => (t % period) / period
/** Sube y baja una vez por periodo. */
const hump = (t: number, period: number) => Math.sin(((t % period) / period) * Math.PI)
const quant = (v: number, n: number) => Math.floor(v * n + 1e-9) / n
const light = (a: number, x: number, y: number, r: number, g: number, b: number): Params =>
  ({ leak: a, leakX: x, leakY: y, leakR: r, leakG: g, leakB: b })

export const BULK_EFFECTS: Row[] = [
  // ── Cámara con gesto propio ───────────────────────────────────────────────
  ['Cámara', 'focoQueRespira', 'Foco que respira', (t, a) => ({
    mkind: 2, mblur: 0.05 * a * (0.5 - 0.5 * Math.cos(t * 1.6)), msize: 0.35 + 0.2 * Math.sin(t * 1.6),
    msoft: 0.6, zoom: 1 + 0.04 * a * hump(t, 3.2),
  })],
  ['Cámara', 'manoDoble', 'Mano con dos temblores', (t, a) => ({
    dx: (Math.sin(t * 2.1) * 0.01 + Math.sin(t * 6.7) * 0.004) * a,
    dy: (Math.cos(t * 1.7) * 0.008 + Math.sin(t * 5.3) * 0.003) * a,
    skew: 0.01 * a * Math.sin(t * 3.1), angle: 0.008 * a * Math.cos(t * 2.6), blur: 0.002 * a,
  })],
  ['Cámara', 'caminarPesado', 'Caminar pesado', (t, a) => ({
    dy: -Math.abs(Math.sin(t * TURN * 0.8)) * 0.025 * a, dx: Math.sin(t * TURN * 0.4) * 0.018 * a,
    angle: Math.sin(t * TURN * 0.8) * 0.035 * a, zoom: 1 + 0.06 * a * hump(t, 1.6),
  })],
  ['Cámara', 'derivaLarga', 'Deriva larga', (t, a) => ({
    dx: Math.sin(t * 0.4) * 0.07 * a, dy: Math.cos(t * 0.3) * 0.04 * a,
    bulge: 0.05 * a * Math.sin(t * 0.5), zoom: 1 + 0.05 * a,
  })],
  ['Cámara', 'nerviosaPixel', 'Cámara nerviosa digital', (t, a) => ({
    dx: (hash(Math.floor(t * 20)) - 0.5) * 0.02 * a, dy: (hash(Math.floor(t * 20) + 4) - 0.5) * 0.02 * a,
    pixel: 0.012 * a, angle: (hash(Math.floor(t * 20) + 8) - 0.5) * 0.03 * a,
  })],
  ['Cámara', 'gruaAlta', 'Grúa que sube', (t, a) => ({
    zoom: 1 + 0.14 * a * saw(t, 5), dy: -0.1 * a * saw(t, 5), tunnel: 0.2 * a * saw(t, 5),
    angle: 0.03 * a * (saw(t, 5) - 0.5),
  })],
  ['Cámara', 'orbitaPolar', 'Órbita polar', (t, a) => ({
    cx: 0.5 + 0.12 * a * Math.cos(t * 0.8), cy: 0.5 + 0.12 * a * Math.sin(t * 0.8),
    angle: 0.04 * a * Math.sin(t * 0.8), polar: 0.18 * a, zoom: 1 + 0.1 * a,
  })],
  ['Cámara', 'travellingTunel', 'Travelling en túnel', (t, a) => ({
    dx: 0.1 * a * Math.sin(t * 0.7), tunnel: 0.35 * a * (0.5 + 0.5 * Math.sin(t * 0.7)),
    zblur: 0.15 * a * Math.abs(Math.cos(t * 0.7)), skew: 0.04 * a * Math.sin(t * 0.7),
  })],
  ['Cámara', 'contrapicado', 'Contrapicado', (t, a) => ({
    dy: 0.05 * a, zoom: 1 + 0.1 * a, fish: 0.25 * a * (0.5 + 0.5 * Math.sin(t * 0.9)),
    angle: 0.02 * a * Math.sin(t * 1.2),
  })],
  ['Cámara', 'dronCircular', 'Dron circular', (t, a) => ({
    dx: Math.cos(t * 0.5) * 0.09 * a, dy: Math.sin(t * 0.5) * 0.06 * a,
    mirrory: 0.15 * a, zoom: 1 + 0.08 * a, spin: 0.05 * a * Math.sin(t * 0.5),
  })],
  ['Cámara', 'zoomResorte', 'Zoom de resorte', (t, a) => ({
    zoom: 1 + 0.2 * a * (1 - Math.exp(-((t % 2) * 3)) * Math.cos((t % 2) * 7)),
    spin: 0.03 * a * Math.sin(t * 4),
  })],
  ['Cámara', 'giroHolandes', 'Giro holandés', (t, a) => ({
    angle: 0.15 * a * Math.sin(t * 1.4), skew: 0.04 * a * Math.cos(t * 1.4),
    dither: 0.05 * a * (0.5 + 0.5 * Math.sin(t * 2.2)), zoom: 1 + 0.06 * a,
  })],
  ['Cámara', 'pulsoCamara', 'Pulso de cámara', (t, a) => ({
    zoom: 1 + 0.1 * a * beat(t, 0.9, 5), halftone: 0.15 * a * beat(t, 0.9, 5),
    mkind: 2, mblur: 0.02 * a * beat(t, 0.9, 5), msize: 0.5, msoft: 0.8,
  })],
  ['Cámara', 'retrocesoCamara', 'Cámara que retrocede', (t, a) => ({
    zoom: 1 - 0.12 * a * saw(t, 4), blur: 0.004 * a, vignette: 0.2 * a * saw(t, 4),
    dy: 0.04 * a * Math.sin(t * 1.3),
  })],

  // ── Impactos: cada golpe con su tiempo y su textura ───────────────────────
  ['Impactos', 'golpeDobleCaleido', 'Doble golpe de espejos', (t, a) => {
    const hit = beat(t, 1.2, 10) + 0.6 * beat(t - 0.35, 1.2, 12)
    return { kaleido: 0.6 * a * hit, zoom: 1 + 0.2 * a * hit, flash: 0.15 * a * hit, angle: 0.06 * a * hit }
  }],
  ['Impactos', 'golpeTarde', 'Golpe que llega tarde', (t, a) => {
    const p = saw(t, 1.4)
    const hit = p > 0.35 ? Math.exp(-(p - 0.35) * 9) : 0
    return { blocks: 0.5 * a * hit, zoom: 1 + 0.18 * a * hit, dy: -0.12 * a * hit, seed: Math.floor(t * 8) }
  }],
  ['Impactos', 'golpeAnticipado', 'Golpe anticipado', (t, a) => {
    const p = saw(t, 1.3)
    const wind = p < 0.25 ? -Math.sin((p / 0.25) * Math.PI) * 0.08 : 0
    const hit = p < 0.25 ? 0 : Math.exp(-(p - 0.25) * 14)
    return { zoom: 1 + (wind + 0.35 * hit) * a, poster: 0.4 * a * hit, angle: wind * a }
  }],
  ['Impactos', 'golpeLargo', 'Golpe que se apaga', (t, a) => {
    const p = saw(t, 2)
    const hit = Math.exp(-p * 2.2)
    return { mirrorx: 0.5 * a * hit, zoom: 1 + 0.25 * a * hit, blur: 0.015 * a * hit, contrast: 1 + 0.3 * a * hit }
  }],
  ['Impactos', 'golpeCorto', 'Golpe seco y corto', (t, a) => ({
    pixel: 0.08 * a * beat(t, 1.7, 18), zoom: 1 + 0.28 * a * beat(t, 1.7, 20),
    flash: 0.3 * a * beat(t, 1.7, 22),
  })],
  ['Impactos', 'golpeReverso', 'Golpe al revés', (t, a) => {
    const p = saw(t, 1.5)
    const wind = p < 0.7 ? (p / 0.7) ** 2 : 0
    const release = p < 0.7 ? 0 : Math.max(0, 1 - (p - 0.7) / 0.3)
    return { tunnel: 0.6 * a * wind, zoom: 1 + 0.3 * a * release, split: 0.03 * a * release }
  }],
  ['Impactos', 'golpeEscalonado', 'Golpe a escalones', (t, a) => ({
    blocks: 0.5 * a * quant(beat(t, 1.1, 6), 4), zoom: 1 + 0.2 * a * quant(beat(t, 1.1, 6), 3),
    halftone: 0.4 * a * quant(beat(t, 1.1, 6), 5), seed: Math.floor(t * 9),
  })],
  ['Impactos', 'golpeOndas', 'Golpe de ondas', (t, a) => ({
    rip: 0.07 * a * beat(t, 1.6, 5), ripf: 24, ripph: t * 16, contour: 0.3 * a * beat(t, 1.6, 6),
    zoom: 1 + 0.12 * a * beat(t, 1.6, 6),
  })],
  ['Impactos', 'golpeLuz', 'Impacto luminoso', (t, a) => ({
    ...light(0.7 * a * beat(t, 1.8, 7), 0.5 + 0.2 * Math.sin(t * 9), 0.4, 1, 0.95, 0.85),
    flash: 0.5 * a * beat(t, 1.8, 10), dither: 0.2 * a * beat(t, 1.8, 8),
  })],
  ['Impactos', 'golpeCromado', 'Golpe cromado', (t, a) => ({
    split: 0.05 * a * beat(t, 1.25, 9), skew: 0.25 * a * beat(t, 1.25, 9) * Math.sin(t * 40),
    zoom: 1 + 0.15 * a * beat(t, 1.25, 11), chroma: 0.05 * a * beat(t, 1.25, 9),
  })],
  ['Impactos', 'golpeResorte', 'Golpe de resorte', (t, a) => {
    const p = saw(t, 1.4)
    const spring = Math.exp(-p * 4) * Math.cos(p * TURN * 3)
    return { bulge: 0.5 * a * spring, zoom: 1 + 0.2 * a * spring, sx: 1 + 0.12 * a * spring }
  }],
  ['Impactos', 'golpeSismico', 'Golpe sísmico', (t, a) => {
    const hit = beat(t, 1.9, 7)
    return {
      dx: 0.06 * a * hit * Math.sin(t * 60), dy: 0.05 * a * hit * Math.cos(t * 47),
      angle: 0.08 * a * hit * Math.sin(t * 33), vignette: 0.4 * a * hit, zoom: 1 + 0.1 * a * hit,
    }
  }],

  // ── Zooms rítmicos con coreografía ────────────────────────────────────────
  ['Zoom', 'zoomQueEspera', 'Zoom que espera', (t, a) => {
    const p = saw(t, 2)
    const k = p < 0.5 ? 0 : quant((p - 0.5) / 0.5, 3)
    return { zoom: 1 + 0.35 * a * k, blur: 0.02 * a * k, poster: 0.2 * a * k }
  }],
  ['Zoom', 'zoomDoble', 'Zoom de dos tiempos', (t, a) => ({
    zoom: 1 + 0.15 * a * beat(t, 1.2, 6) + 0.1 * a * beat(t - 0.4, 1.2, 6),
    spin: 0.06 * a * beat(t, 1.2, 6),
  })],
  ['Zoom', 'zoomAtras', 'Zoom que se aleja', (t, a) => ({
    zoom: 1 - 0.25 * a * saw(t, 3), dx: 0.04 * a * Math.sin(t * 2), zblur: 0.1 * a * saw(t, 3),
    vignette: 0.15 * a * saw(t, 3),
  })],
  ['Zoom', 'zoomEscalera', 'Zoom en escalera', (t, a) => ({
    zoom: 1 + 0.4 * a * quant((t % 2.4) / 2.4, 5), dither: 0.15 * a * quant((t % 2.4) / 2.4, 5),
  })],
  ['Zoom', 'zoomGiroContrario', 'Zoom que gira al revés', (t, a) => ({
    zoom: 1 + 0.3 * a * (0.5 - 0.5 * Math.cos(t * 2)), angle: -0.5 * a * (0.5 - 0.5 * Math.cos(t * 2)),
    tunnel: 0.25 * a * (0.5 - 0.5 * Math.cos(t * 2)),
  })],
  ['Zoom', 'zoomLentoRebote', 'Zoom lento con rebote', (t, a) => {
    const p = saw(t, 3)
    const k = Math.exp(-p * 2.5) * Math.cos(p * TURN * 2)
    return { zoom: 1 + 0.3 * a * k, blur: 0.01 * a * Math.abs(k) }
  }],
  ['Zoom', 'zoomTextura', 'Zoom con textura', (t, a) => ({
    zoom: 1 + 0.3 * a * hump(t, 1.8), halftone: 0.35 * a * hump(t, 1.8),
    contour: 0.25 * a * hump(t, 1.8), angle: 0.1 * a * hump(t, 1.8),
  })],
  ['Zoom', 'zoomPolar', 'Zoom polar', (t, a) => ({
    zoom: 1 + 0.25 * a * hump(t, 2.2), polar: 0.5 * a * hump(t, 2.2), spin: 0.2 * a * hump(t, 2.2),
  })],
  ['Zoom', 'zoomEspejoRitmico', 'Zoom espejado al ritmo', (t, a) => ({
    zoom: 1 + 0.2 * a * beat(t, 0.8, 5), mirrorx: 0.4 * a * beat(t, 0.8, 5),
    mirrory: 0.2 * a * beat(t, 0.8, 5),
  })],
  ['Zoom', 'zoomMosaico', 'Zoom en mosaico', (t, a) => ({
    zoom: 1 + 0.3 * a * hump(t, 2), blocks: 0.4 * a * hump(t, 2), pixel: 0.02 * a * hump(t, 2),
    seed: Math.floor(t * 6),
  })],
  ['Zoom', 'zoomSuaveVuelta', 'Zoom que vuelve', (t, a) => ({
    zoom: 1 + 0.2 * a * Math.sin(t * 0.9), dx: 0.03 * a * Math.cos(t * 0.9),
    blur: 0.003 * a * (0.5 + 0.5 * Math.sin(t * 0.9)),
  })],
  ['Zoom', 'zoomCaleidoBeat', 'Zoom caleidoscópico al ritmo', (t, a) => ({
    zoom: 1 + 0.2 * a * beat(t, 1.1, 7), kaleido: 0.5 * a * beat(t, 1.1, 7),
    angle: 0.15 * a * beat(t, 1.1, 7),
  })],

  // ── Giros ─────────────────────────────────────────────────────────────────
  ['Giros', 'giroConViento', 'Giro con viento', (t, a) => ({
    angle: 0.4 * a * Math.sin(t * 1.1), dblur: 0.15 * a * Math.abs(Math.cos(t * 1.1)),
    dangle: t * 0.6, dx: 0.04 * a * Math.cos(t * 1.1),
  })],
  ['Giros', 'voltereta', 'Voltereta', (t, a) => ({
    angle: TURN * a * saw(t, 3), sy: 1 - 0.15 * a * hump(t, 3), mirrorx: 0.1 * a,
  })],
  ['Giros', 'monedaDoble', 'Moneda de dos caras', (t, a) => ({
    sx: 1 - 0.8 * a * (1 - Math.abs(Math.cos(t * 2.4))), mirrorx: 0.4 * a * (Math.cos(t * 2.4) < 0 ? 1 : 0),
    dy: 0.05 * a * Math.abs(Math.sin(t * 2.4)),
  })],
  ['Giros', 'trompo', 'Trompo', (t, a) => ({
    angle: t * 2.2 * a, zoom: 1 + 0.12 * a, spin: 0.3 * a, swirl: 0.4 * a,
  })],
  ['Giros', 'penduloLento', 'Péndulo lento', (t, a) => ({
    angle: Math.sin(t * 1.3) * 0.35 * a, cx: 0.5, cy: 0.1, skew: Math.sin(t * 1.3) * 0.05 * a,
  })],
  ['Giros', 'giroTridimensional', 'Giro tridimensional', (t, a) => ({
    rx: 0.5 * a * Math.sin(t * 0.8), ry: 0.6 * a * Math.cos(t * 0.8), persp: 2.2,
    zoom: 1 + 0.08 * a,
  })],
  ['Giros', 'giroEsfera', 'Giro en esfera', (t, a) => ({
    sph: 0.5 * a, sphturn: t * 0.8 * a, cyl: 0, angle: 0.1 * a * Math.sin(t),
  })],
  ['Giros', 'giroCilindro', 'Giro en cilindro', (t, a) => ({
    cyl: 0.6 * a, cylturn: t * 0.9 * a, zoom: 1 + 0.1 * a,
  })],
  ['Giros', 'giroAsimetrico', 'Giro asimétrico', (t, a) => {
    const p = saw(t, 2.5)
    return { angle: (p < 0.7 ? (p / 0.7) ** 2 : 1 - (p - 0.7) / 0.3) * 1.2 * a, skew: 0.1 * a * (1 - p) }
  }],
  ['Giros', 'giroMosaico', 'Giro en mosaico', (t, a) => ({
    angle: 0.5 * a * hump(t, 2.4), blocks: 0.35 * a * hump(t, 2.4), seed: Math.floor(t * 7),
    mirrorx: 0.2 * a * hump(t, 2.4),
  })],

  // ── Glitch digital ────────────────────────────────────────────────────────
  ['Glitch', 'corteQueBarre', 'Corte que barre', (t, a) => ({
    vslice: 0.35 * a, vbands: 14, seed: Math.floor(t * 16), scan: 0.4 * a * saw(t, 1.2),
    dy: (saw(t, 1.2) - 0.5) * 0.1 * a,
  })],
  ['Glitch', 'bloquesGotean', 'Bloques que gotean', (t, a) => ({
    blocks: 0.45 * a, dy: (hash(Math.floor(t * 7)) - 0.5) * 0.15 * a, seed: Math.floor(t * 7),
    split: 0.01 * a * hash(Math.floor(t * 7) + 2),
  })],
  ['Glitch', 'tramaRota', 'Trama rota', (t, a) => ({
    dither: 0.7 * a, poster: 0.4 * a, split: 0.02 * a * hash(Math.floor(t * 11)),
    seed: Math.floor(t * 11), hue: 0.4 * a * Math.sin(t * 3),
  })],
  ['Glitch', 'lineasLocas', 'Líneas locas', (t, a) => ({
    scan: 0.7 * a, dy: (hash(Math.floor(t * 9)) > 0.5 ? 0.08 : -0.04) * a,
    slice: 0.08 * a, bands: 20, seed: Math.floor(t * 9),
  })],
  ['Glitch', 'cuantosRoturas', 'Cuántico roto', (t, a) => ({
    poster: 0.8 * a, dither: 0.5 * a, contour: 0.4 * a, hue: 1.2 * a * Math.sin(t * 1.7),
    blocks: 0.15 * a,
  })],
  ['Glitch', 'espejoElectrico', 'Espejo eléctrico', (t, a) => ({
    mirrorx: 0.6 * a, split: 0.03 * a, scan: 0.5 * a, vslice: 0.1 * a, vbands: 9,
    seed: Math.floor(t * 12),
  })],
  ['Glitch', 'tunelRoto', 'Túnel roto', (t, a) => ({
    tunnel: 0.5 * a, blocks: 0.3 * a, split: 0.03 * a, seed: Math.floor(t * 10),
    dither: 0.2 * a,
  })],
  ['Glitch', 'polarSuelto', 'Polar suelto', (t, a) => ({
    polar: 0.6 * a, wave: 0.02 * a, waves: 8, phase: t * 12, split: 0.02 * a,
    seed: Math.floor(t * 8),
  })],
  ['Glitch', 'pixelFantasma', 'Píxel fantasma', (t, a) => ({
    pixel: 0.05 * a, split: 0.04 * a * Math.sin(t * 20), blur: 0.004 * a,
    mirrorx: 0.25 * a, seed: Math.floor(t * 14),
  })],
  ['Glitch', 'contornoDigital', 'Contorno digital', (t, a) => ({
    contour: 0.8 * a, poster: 0.3 * a, split: 0.02 * a, scan: 0.3 * a,
    seed: Math.floor(t * 13),
  })],
  ['Glitch', 'lluviaTiras', 'Lluvia de tiras', (t, a) => ({
    vslice: 0.25 * a, vbands: 24, dy: 0.1 * a * saw(t, 0.7), grain: 0.3 * a,
    seed: Math.floor(t * 18), time: t * a,
  })],
  ['Glitch', 'bloquesLuz', 'Bloques de luz', (t, a) => ({
    blocks: 0.35 * a, split: 0.02 * a, ...light(0.5 * a, 0.5, 0.5, 0.3, 0.9, 1),
    seed: Math.floor(t * 6),
  })],
  ['Glitch', 'glitchOndulado', 'Glitch ondulado', (t, a) => ({
    slice: 0.15 * a, wave: 0.02 * a, waves: 12, phase: t * 18, split: 0.015 * a,
    bands: 16, seed: Math.floor(t * 15),
  })],
  ['Glitch', 'negativoRoto', 'Negativo roto', (t, a) => ({
    invert: 0.7 * a * (Math.floor(t * 6) % 2), dither: 0.4 * a, blocks: 0.2 * a,
    seed: Math.floor(t * 5),
  })],

  // ── Retro y cine ──────────────────────────────────────────────────────────
  ['Retro', 'vhsDoble', 'VHS de dos pistas', (t, a) => ({
    split: 0.012 * a, scan: 0.5 * a, vslice: 0.08 * a, vbands: 7,
    grain: 0.35 * a, dy: (saw(t, 2.1) < 0.2 ? saw(t, 2.1) * 0.4 : 0) * a, time: t * a,
  })],
  ['Retro', 'superOcho', 'Súper ocho gastado', (t, a) => ({
    grain: 0.6 * a, poster: 0.2 * a, vignette: 0.6 * a, dark: 0.1 * a * hash(Math.floor(t * 16)),
    time: t * a,
  })],
  ['Retro', 'teleCurva', 'Tele curvada', (t, a) => ({
    scan: 0.7 * a, fish: 0.12 * a, halftone: 0.3 * a, contrast: 1 + 0.25 * a,
    saturation: 1 - 0.3 * a,
  })],
  ['Retro', 'cineMudo', 'Película muda', (t, a) => ({
    saturation: 1 - a, contour: 0.5 * a, grain: 0.4 * a, vignette: 0.5 * a,
    dark: 0.05 * a * hash(Math.floor(t * 12)), time: t * a,
  })],
  ['Retro', 'polaroidGastada', 'Polaroid gastada', (t, a) => ({
    poster: 0.35 * a, flash: 0.12 * a, vignette: 0.4 * a, saturation: 1 - 0.25 * a,
    dx: 0.01 * a * Math.sin(t),
  })],
  ['Retro', 'betaRayada', 'Beta rayada', (t, a) => ({
    hue: 0.15 * a, scan: 0.4 * a, split: 0.018 * a, vslice: 0.05 * a, vbands: 40,
    grain: 0.25 * a, time: t * a,
  })],
  ['Retro', 'proyectorTemblor', 'Proyector que tiembla', (t, a) => ({
    dither: 0.25 * a, grain: 0.4 * a, dx: (hash(Math.floor(t * 18)) - 0.5) * 0.01 * a,
    dy: (hash(Math.floor(t * 18) + 3) - 0.5) * 0.01 * a, time: t * a,
  })],
  ['Retro', 'vhsFantasma', 'VHS fantasma', (t, a) => ({
    split: 0.05 * a, blur: 0.005 * a, mirrorx: 0.2 * a, scan: 0.3 * a,
    grain: 0.2 * a, alpha: 1, time: t * a,
  })],
  ['Retro', 'filmQuemado', 'Film quemado', (t, a) => ({
    ...light(0.6 * a, 0.2 + 0.6 * saw(t, 4), 0.3, 1, 0.4, 0.05), grain: 0.5 * a,
    flash: 0.2 * a * beat(t, 2, 6), time: t * a,
  })],
  ['Retro', 'cinePanorama', 'Cine panorámico', (t, a) => ({
    bars: 0.14 * a, zoom: 1 + 0.08 * a, dx: 0.05 * a * Math.sin(t * 0.5),
    grain: 0.15 * a, time: t * a,
  })],

  // ── Luz ───────────────────────────────────────────────────────────────────
  ['Luz', 'luzDeLado', 'Luz de lado', (t, a) => ({
    ...light(0.7 * a, 0.1 + 0.15 * Math.sin(t * 0.7), 0.5 + 0.2 * Math.cos(t * 0.5), 1, 0.9, 0.7),
    skew: 0.08 * a * Math.sin(t * 0.7),
  })],
  ['Luz', 'luzQueGira', 'Luz que gira', (t, a) => ({
    ...light(0.8 * a, 0.5 + 0.45 * Math.cos(t * 1.1), 0.5 + 0.45 * Math.sin(t * 1.1), 1, 0.85, 0.5),
    kaleido: 0.2 * a, flash: 0.1 * a * (0.5 + 0.5 * Math.sin(t * 1.1)),
  })],
  ['Luz', 'luzPunteada', 'Luz punteada', (t, a) => ({
    ...light(0.6 * a, 0.5, 0.5, 0.9, 1, 0.8), halftone: 0.6 * a,
    zoom: 1 + 0.05 * a,
  })],
  ['Luz', 'luzTunel', 'Luz en túnel', (t, a) => ({
    ...light(0.7 * a, 0.5, 0.2, 1, 0.9, 0.75), tunnel: 0.3 * a,
    zoom: 1 + 0.08 * a, dither: 0.1 * a,
  })],
  ['Luz', 'auroraPropia', 'Aurora propia', (t, a) => ({
    ...light(0.55 * a, 0.5 + 0.4 * Math.sin(t * 0.6), 0.2, 0.2, 1, 0.6),
    wave: 0.015 * a, waves: 3, phase: t * 4, polar: 0.15 * a,
  })],
  ['Luz', 'destellosEspejo', 'Destellos espejados', (t, a) => ({
    ...light(0.5 * a, 0.5 + 0.3 * Math.cos(t * 2.4), 0.5 + 0.2 * Math.sin(t * 2.4), 1, 1, 0.9),
    mirrorx: 0.6 * a, particles: a > 0 ? 3 : 0, density: 0.4 * a, time: t * a,
  })],
  ['Luz', 'luzContorno', 'Luz en el contorno', (t, a) => ({
    contour: 0.7 * a, ...light(0.4 * a, 0.5, 0.5, 0.7, 0.9, 1), zoom: 1 + 0.03 * a,
  })],
  ['Luz', 'luzEscalonada', 'Luz escalonada', (t, a) => ({
    ...light(0.7 * a, 0.5, 0.5, 1, 0.7, 0.3), poster: quant(0.6 * a, 4),
    contrast: 1 + 0.2 * a,
  })],
  ['Luz', 'luzOndulada', 'Luz ondulada', (t, a) => ({
    ...light(0.6 * a, 0.5 + 0.3 * Math.sin(t * 1.4), 0.5, 1, 0.95, 0.8),
    wave: 0.02 * a, waves: 6, phase: t * 10,
  })],
  ['Luz', 'luzGlitch', 'Luz con glitch', (t, a) => ({
    ...light(0.5 * a, 0.5, 0.5, 0.9, 1, 0.9), split: 0.02 * a,
    slice: 0.05 * a, bands: 10, seed: Math.floor(t * 10),
  })],
  ['Luz', 'luzVigneta', 'Luz con viñeta', (t, a) => ({
    ...light(0.5 * a, 0.5, 0.1, 1, 0.8, 0.5), vignette: 0.5 * a,
    flash: 0.1 * a,
  })],
  ['Luz', 'luzNeon', 'Neón propio', (t, a) => ({
    ...light(0.6 * a, 0.5, 0.5, 0.9, 0.2, 1), saturation: 1 + 0.5 * a,
    poster: 0.4 * a, hue: 0.6 * a * Math.sin(t * 2),
  })],

  // ── Ondas y fluido ────────────────────────────────────────────────────────
  ['Ondas', 'olaLenta', 'Ola lenta', (t, a) => ({
    wave: 0.04 * a, waves: 3, phase: t * 3, zoom: 1 + 0.06 * a,
    bendy: 0.1 * a * Math.sin(t * 0.6),
  })],
  ['Ondas', 'olaCorta', 'Ola corta', (t, a) => ({
    wave: 0.02 * a, waves: 14, phase: t * 22, scan: 0.15 * a, saturation: 1 + 0.1 * a,
  })],
  ['Ondas', 'remolinoDoble', 'Remolino doble', (t, a) => ({
    swirl: 3 * a * Math.sin(t * 0.9), polar: 0.3 * a, zoom: 1 + 0.1 * a,
  })],
  ['Ondas', 'vorticeLento', 'Vórtice lento', (t, a) => ({
    swirl: t * 0.8 * a, rip: 0.03 * a, ripf: 12, ripph: t * 6,
    tunnel: 0.2 * a,
  })],
  ['Ondas', 'liquidoCalmo', 'Líquido calmo', (t, a) => ({
    wave: 0.025 * a, waves: 4, phase: t * 2, blur: 0.006 * a,
    sx: 1 + 0.03 * a * Math.sin(t * 0.8), sy: 1 - 0.03 * a * Math.sin(t * 0.8),
  })],
  ['Ondas', 'gelatinaLenta', 'Gelatina lenta', (t, a) => ({
    sx: 1 + 0.15 * a * Math.sin(t * 3), sy: 1 - 0.15 * a * Math.sin(t * 3),
    wave: 0.01 * a, waves: 3, phase: t * 4,
  })],
  ['Ondas', 'ondasTunel', 'Ondas en túnel', (t, a) => ({
    tunnel: 0.35 * a, wave: 0.02 * a, waves: 7, phase: t * 9, zoom: 1 + 0.1 * a,
  })],
  ['Ondas', 'ondasPolar', 'Ondas polares', (t, a) => ({
    polar: 0.5 * a, wave: 0.02 * a, waves: 5, phase: t * 7, spin: 0.15 * a,
  })],
  ['Ondas', 'ondasEspejo', 'Ondas en espejo', (t, a) => ({
    rip: 0.04 * a, ripf: 18, ripph: t * 8, mirrorx: 0.4 * a, zoom: 1 + 0.08 * a,
  })],
  ['Ondas', 'nieblaOndulada', 'Niebla ondulada', (t, a) => ({
    mkind: 1, mblur: 0.04 * a, mangle: 0.3, msize: 0.4, msoft: 1,
    wave: 0.01 * a, waves: 4, phase: t * 3,
  })],

  // ── Espejos, polares y mosaicos ───────────────────────────────────────────
  ['Espejos', 'espejoQueLate', 'Espejo que late', (t, a) => ({
    mirrorx: a * (0.5 + 0.5 * Math.sin(t * 2.2)), zoom: 1 + 0.08 * a,
  })],
  ['Espejos', 'espejoDoble', 'Espejo doble', (t, a) => ({
    mirrorx: 0.6 * a, mirrory: 0.4 * a * Math.cos(t * 1.3), skew: 0.05 * a * Math.sin(t * 1.3),
  })],
  ['Espejos', 'caleidoLento', 'Caleidoscopio lento', (t, a) => ({
    kaleido: 0.4 * a, angle: t * 0.25 * a, zoom: 1 + 0.1 * a,
  })],
  ['Espejos', 'caleidoPolar', 'Caleidoscopio polar', (t, a) => ({
    kaleido: 0.5 * a, polar: 0.3 * a, spin: 0.15 * a, mirrorx: 0.2 * a,
  })],
  ['Espejos', 'mosaicoLento', 'Mosaico lento', (t, a) => ({
    blocks: 0.3 * a, pixel: 0.02 * a, zoom: 1 + 0.06 * a, seed: Math.floor(t * 3),
  })],
  ['Espejos', 'mosaicoGira', 'Mosaico que gira', (t, a) => ({
    blocks: 0.4 * a, angle: 0.3 * a * Math.sin(t * 0.7), mirrorx: 0.2 * a,
    seed: Math.floor(t * 4),
  })],
  ['Espejos', 'polarLento', 'Polar lento', (t, a) => ({
    polar: 0.4 * a, zoom: 1 + 0.1 * a, angle: 0.2 * a * Math.sin(t * 0.5),
  })],
  ['Espejos', 'tunelLento', 'Túnel lento', (t, a) => ({
    tunnel: 0.5 * a, zoom: 1 + 0.12 * a, spin: 0.1 * a * Math.sin(t * 0.6),
  })],

  // ── Dibujo y trama ────────────────────────────────────────────────────────
  ['Dibujo', 'lapizSuave', 'Lápiz suave', (t, a) => ({
    contour: 0.5 * a, saturation: 1 - 0.7 * a, contrast: 1 + 0.2 * a,
    dither: 0.2 * a, wave: 0.004 * a, waves: 8, phase: t * 5,
  })],
  ['Dibujo', 'comicVivo', 'Cómic vivo', (t, a) => ({
    poster: 0.7 * a, contour: 0.8 * a, saturation: 1 + 0.4 * a,
    halftone: 0.3 * a,
  })],
  ['Dibujo', 'grabadoFino', 'Grabado fino', (t, a) => ({
    dither: 0.8 * a, contour: 0.3 * a, saturation: 1 - 0.8 * a,
    angle: 0.2 * a * Math.sin(t),
  })],
  ['Dibujo', 'semitonoLento', 'Semitono lento', (t, a) => ({
    halftone: 0.6 * a, angle: t * 0.15 * a, contrast: 1 + 0.2 * a,
    zoom: 1 + 0.04 * a,
  })],
  ['Dibujo', 'tramaQueLate', 'Trama que late', (t, a) => ({
    dither: 0.5 * a * (0.5 + 0.5 * Math.sin(t * 2)), poster: 0.3 * a,
    contrast: 1 + 0.15 * a,
  })],
  ['Dibujo', 'contornoVivo', 'Contorno vivo', (t, a) => ({
    contour: 0.7 * a, hue: 1.1 * a * Math.sin(t * 1.4), contrast: 1 + 0.25 * a,
    saturation: 1 + 0.3 * a,
  })],

  // ── Ambiente ──────────────────────────────────────────────────────────────
  ['Ambiente', 'polvoLento', 'Polvo lento', (t, a) => ({
    particles: a > 0 ? 1 : 0, density: 0.35 * a, time: t * 0.4,
    grain: 0.1 * a, mkind: 2, mblur: 0.01 * a, msize: 0.6,
  })],
  ['Ambiente', 'lluviaSuave', 'Lluvia suave', (t, a) => ({
    particles: a > 0 ? 2 : 0, density: 0.4 * a, time: t * 0.8,
    dark: 0.08 * a, blur: 0.002 * a,
  })],
  ['Ambiente', 'brillosQueSuben', 'Brillos que suben', (t, a) => ({
    particles: a > 0 ? 3 : 0, density: 0.5 * a, time: t * 1.2, spin: 0.08 * a, zoom: 1 + 0.05 * a,
    ...light(0.3 * a, 0.5, 0.3, 1, 0.9, 0.5),
  })],
  ['Ambiente', 'confetiLento', 'Confeti que flota', (t, a) => ({
    particles: a > 0 ? 4 : 0, density: 0.45 * a, time: t * 0.6,
    mirrorx: 0.15 * a, saturation: 1 + 0.2 * a,
  })],
  ['Ambiente', 'burbujasPolar', 'Burbujas polares', (t, a) => ({
    particles: a > 0 ? 3 : 0, density: 0.4 * a, time: t * 1.1,
    polar: 0.2 * a, ...light(0.25 * a, 0.5, 0.2, 0.2, 0.7, 1),
  })],
  ['Ambiente', 'cosmosLento', 'Cosmos lento', (t, a) => ({
    particles: a > 0 ? 3 : 0, density: 0.45 * a, time: t * 0.25,
    kaleido: 0.25 * a, dark: 0.3 * a, spin: 0.05 * a,
  })],
]
