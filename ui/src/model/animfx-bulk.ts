/**
 * Tercera tanda de efectos animados. Solo devuelven números de PARAMS, así que la
 * vista previa y la exportación los pintan igual. Cada grupo es un tipo de gesto.
 */
import type { Params } from './animfx.ts'

type Row = [group: string, id: string, name: string, at: (t: number, a: number) => Params]

const TURN = Math.PI * 2
const hash = (n: number) => {
  const v = Math.sin(n * 91.7 + 13.13) * 43758.5453
  return v - Math.floor(v)
}
const beat = (t: number, period: number, sharp = 8) => Math.exp(-((t % period) / period) * sharp)
const saw = (t: number, period: number) => (t % period) / period
const pseudo = (t: number, speed: number, salt = 0) => hash(Math.floor(t * speed) + salt)

/** Luz que se cuela, con su color. */
const light = (a: number, x: number, y: number, r: number, g: number, b: number): Params =>
  ({ leak: a, leakX: x, leakY: y, leakR: r, leakG: g, leakB: b })

/** Un pulso de una operación nueva, para que cada golpe tenga su textura. */
const pulse = (value: number, a: number, t: number, period: number, sharp = 7): number => value * a * beat(t, period, sharp)

export const BULK_EFFECTS: Row[] = [
  // ── Cámara en mano e impactos ──────────────────────────────────────────────
  ['Cámara en mano', 'lowhand', 'Mano suave', (t, a) => ({
    zoom: 1 + 0.06 * a, dx: (Math.sin(t * 1.7) + 0.5 * Math.sin(t * 4.3)) * 0.008 * a,
    dy: (Math.cos(t * 1.3) + 0.5 * Math.cos(t * 3.7)) * 0.008 * a, skew: 0.006 * a * Math.sin(t * 2.1),
  })],
  ['Cámara en mano', 'walk', 'Caminando', (t, a) => ({
    zoom: 1 + 0.08 * a, dy: -Math.abs(Math.sin(t * TURN * 0.9)) * 0.02 * a,
    dx: Math.sin(t * TURN * 0.45) * 0.02 * a, skew: Math.sin(t * TURN * 0.9) * 0.03 * a,
  })],
  ['Cámara en mano', 'driftlow', 'Deriva lenta', (t, a) => ({
    zoom: 1 + 0.05 * a, dx: Math.sin(t * 0.35) * 0.06 * a, dy: Math.cos(t * 0.27) * 0.035 * a,
    skew: Math.sin(t * 0.21) * 0.02 * a,
  })],
  ['Cámara en mano', 'nervous', 'Cámara nerviosa', (t, a) => ({
    zoom: 1 + 0.09 * a, dx: (pseudo(t, 24) - 0.5) * 0.018 * a,
    dy: (pseudo(t, 24, 5) - 0.5) * 0.018 * a, angle: (pseudo(t, 24, 9) - 0.5) * 0.025 * a,
  })],
  ['Cámara en mano', 'breathcam', 'Cámara que respira', (t, a) => ({
    zoom: 1 + 0.1 * a * (0.5 - 0.5 * Math.cos(t * 1.1)), skew: 0.015 * a * Math.sin(t * 0.8),
    dx: 0.012 * a * Math.cos(t * 0.7),
  })],
  ['Cámara en mano', 'pushhand', 'Acercar a mano', (t, a) => ({
    zoom: 1 + 0.3 * a * saw(t, 4), dx: Math.sin(t * 2.4) * 0.01 * a, skew: 0.01 * a * Math.sin(t * 1.8),
  })],
  ['Cámara en mano', 'pullhand', 'Alejar a mano', (t, a) => ({
    zoom: 1 + 0.3 * a * (1 - saw(t, 4)), dy: Math.cos(t * 2.2) * 0.012 * a, angle: 0.015 * a * Math.sin(t * 1.4),
  })],
  ['Cámara en mano', 'orbitcam', 'Órbita a mano', (t, a) => ({
    zoom: 1 + 0.16 * a, cx: 0.5 + 0.16 * a * Math.cos(t * 0.9), cy: 0.5 + 0.12 * a * Math.sin(t * 0.9),
    angle: 0.03 * a * Math.sin(t * 0.9),
  })],
  ['Cámara en mano', 'cranecam', 'Grúa', (t, a) => ({
    zoom: 1 + 0.12 * a, dy: -0.08 * a * saw(t, 5), angle: 0.04 * a * (saw(t, 5) - 0.5),
  })],
  ['Cámara en mano', 'dutchcam', 'Cámara holandesa', (t, a) => ({
    zoom: 1 + 0.14 * a, angle: 0.14 * a * Math.sin(t * 1.6), skew: 0.03 * a * Math.cos(t * 1.6),
  })],
  ['Cámara en mano', 'vertigocam', 'Vértigo', (t, a) => ({
    zoom: 1 + 0.18 * a, tunnel: 0.35 * a * (0.5 + 0.5 * Math.sin(t * 1.2)), angle: 0.05 * a * Math.sin(t * 0.9),
  })],
  ['Cámara en mano', 'travelcam', 'Travelling', (t, a) => ({
    zoom: 1 + 0.1 * a, dx: 0.1 * a * Math.sin(t * 0.6), skew: 0.05 * a * Math.sin(t * 0.6),
    dblur: 0.03 * a * Math.abs(Math.cos(t * 0.6)), dangle: 0,
  })],

  ['Impactos', 'slamzoom', 'Golpe de zoom', (t, a) => ({
    zoom: 1 + 0.55 * a * beat(t, 1.2, 14), flash: 0.4 * a * beat(t, 1.2, 16),
  })],
  ['Impactos', 'knock', 'Empujón seco', (t, a) => ({
    dx: 0.12 * a * beat(t, 1.1, 12) * Math.cos(t * 42), zoom: 1 + 0.1 * a * beat(t, 1.1, 10),
    angle: 0.04 * a * beat(t, 1.1, 12) * Math.sin(t * 33),
  })],
  ['Impactos', 'hammer', 'Martillo', (t, a) => ({
    dy: -0.14 * a * beat(t, 1.3, 14), sy: 1 + 0.1 * a * beat(t, 1.3, 12),
    sx: 1 - 0.06 * a * beat(t, 1.3, 12),
  })],
  ['Impactos', 'shockwave', 'Onda de choque', (t, a) => ({
    rip: 0.08 * a * beat(t, 1.4, 5), ripf: 26, ripph: t * 22, zoom: 1 + 0.16 * a * beat(t, 1.4, 8),
  })],
  ['Impactos', 'punch', 'Puñetazo', (t, a) => ({
    zoom: 1 + 0.3 * a * beat(t, 1.5, 13), sx: 1 + 0.16 * a * beat(t, 1.5, 11),
    sy: 1 - 0.12 * a * beat(t, 1.5, 11), flash: 0.25 * a * beat(t, 1.5, 15),
  })],
  ['Impactos', 'flashbang', 'Granada de luz', (t, a) => ({
    flash: 0.95 * a * beat(t, 1.7, 18), zoom: 1 + 0.12 * a * beat(t, 1.7, 9),
    contrast: 1 + 0.4 * a * beat(t, 1.7, 12),
  })],
  ['Impactos', 'blackout', 'Apagón', (t, a) => ({
    dark: 0.9 * a * beat(t, 1.6, 9), zoom: 1 + 0.08 * a * beat(t, 1.6, 9),
  })],
  ['Impactos', 'joltspin', 'Sacudida y giro', (t, a) => ({
    angle: 0.16 * a * Math.sin(t * 48) * beat(t, 1.2, 6), zoom: 1 + 0.15 * a * beat(t, 1.2, 8),
  })],
  ['Impactos', 'blastkaleido', 'Estallido de espejos', (t, a) => ({
    kaleido: a * beat(t, 1.5, 4), zoom: 1 + 0.25 * a * beat(t, 1.5, 8), flash: 0.3 * a * beat(t, 1.5, 12),
  })],
  ['Impactos', 'debris', 'Se rompe en bloques', (t, a) => ({
    blocks: 0.85 * a * beat(t, 1.4, 5), seed: Math.floor(t * 14), zoom: 1 + 0.12 * a * beat(t, 1.4, 7),
  })],
  ['Impactos', 'shockchroma', 'Onda de color', (t, a) => ({
    split: 0.05 * a * beat(t, 1.3, 8), chroma: 0.06 * a * beat(t, 1.3, 8),
    zoom: 1 + 0.14 * a * beat(t, 1.3, 10),
  })],
  ['Impactos', 'recoil', 'Retroceso', (t, a) => {
    const p = saw(t, 1.6)
    const hit = Math.max(0, 1 - p * 12)
    return { dy: 0.16 * a * hit, angle: -0.09 * a * hit, zoom: 1 + 0.2 * a * hit, edge: 1 }
  }],

  // ── Zoom y pulso al ritmo ─────────────────────────────────────────────────
  ['Zoom al ritmo', 'beatkaleido', 'Golpe de caleidoscopio', (t, a) => ({
    kaleido: pulse(1, a, t, 0.7, 6), zoom: 1 + 0.18 * a * beat(t, 0.7, 6),
  })],
  ['Zoom al ritmo', 'beatmirror', 'Golpe de espejo', (t, a) => ({
    mirrorx: Math.min(1, pulse(2, a, t, 0.65, 6)), zoom: 1 + 0.14 * a * beat(t, 0.65, 6),
  })],
  ['Zoom al ritmo', 'beatblocks', 'Golpe de bloques', (t, a) => ({
    blocks: Math.min(1, pulse(1.6, a, t, 0.6, 5)), seed: Math.floor(t * 10), zoom: 1 + 0.12 * a * beat(t, 0.6, 6),
  })],
  ['Zoom al ritmo', 'beatposter', 'Golpe de póster', (t, a) => ({
    poster: pulse(1, a, t, 0.75, 5), zoom: 1 + 0.16 * a * beat(t, 0.75, 6),
  })],
  ['Zoom al ritmo', 'beathalftone', 'Golpe de semitono', (t, a) => ({
    halftone: pulse(1, a, t, 0.8, 5), zoom: 1 + 0.12 * a * beat(t, 0.8, 6),
  })],
  ['Zoom al ritmo', 'beatcontour', 'Golpe de contorno', (t, a) => ({
    contour: pulse(1, a, t, 0.7, 5), contrast: 1 + 0.2 * a * beat(t, 0.7, 5),
  })],
  ['Zoom al ritmo', 'beattunnel', 'Golpe de túnel', (t, a) => ({
    tunnel: pulse(1, a, t, 0.72, 5), zoom: 1 + 0.14 * a * beat(t, 0.72, 6),
  })],
  ['Zoom al ritmo', 'beatskew', 'Golpe inclinado', (t, a) => ({
    skew: pulse(0.5, a, t, 0.68, 5) * (Math.floor(t / 0.68) % 2 ? 1 : -1),
    angle: 0.05 * a * beat(t, 0.68, 6),
  })],
  ['Zoom al ritmo', 'beatdither', 'Golpe tramado', (t, a) => ({
    dither: pulse(1, a, t, 0.78, 5), zoom: 1 + 0.1 * a * beat(t, 0.78, 6),
  })],
  ['Zoom al ritmo', 'beatvslice', 'Golpe en tiras', (t, a) => ({
    vslice: Math.min(1, pulse(1.4, a, t, 0.66, 5)), vbands: 10, seed: Math.floor(t * 8),
    zoom: 1 + 0.12 * a * beat(t, 0.66, 6),
  })],
  ['Zoom al ritmo', 'beatpolar', 'Golpe polar', (t, a) => ({
    polar: pulse(1, a, t, 0.74, 5), zoom: 1 + 0.1 * a * beat(t, 0.74, 6),
  })],
  ['Zoom al ritmo', 'beatmirrorboth', 'Golpe en cruz', (t, a) => ({
    mirrorx: Math.min(1, pulse(1.2, a, t, 0.62, 6)), mirrory: Math.min(1, pulse(1.2, a, t, 0.62, 6)),
    zoom: 1 + 0.2 * a * beat(t, 0.62, 6),
  })],

  // ── Glitch y digital ──────────────────────────────────────────────────────
  ['Glitch digital', 'blockburst', 'Bloques que estallan', (t, a) => ({
    blocks: 0.7 * a, seed: Math.floor(t * 9), split: 0.02 * a * hash(Math.floor(t * 9)),
  })],
  ['Glitch digital', 'pixeldrop', 'Píxeles que caen', (t, a) => ({
    pixel: 0.06 * a, dy: (pseudo(t, 7) > 0.6 ? 0.12 : 0) * a, bands: 14, seed: Math.floor(t * 7),
  })],
  ['Glitch digital', 'scanroll', 'Barrido que rueda', (t, a) => ({
    scan: 0.7 * a, dy: (saw(t, 1.4) < 0.25 ? saw(t, 1.4) * 0.8 : 0) * a, grain: 0.2 * a, time: t,
  })],
  ['Glitch digital', 'tilejitter', 'Mosaico inquieto', (t, a) => ({
    blocks: 0.5 * a * (0.6 + 0.4 * Math.sin(t * 9)), seed: Math.floor(t * 16), mirrorx: 0.3 * a,
  })],
  ['Glitch digital', 'datamosh', 'Datos machacados', (t, a) => ({
    blocks: 0.45 * a, slice: 0.25 * a, bands: 12, seed: Math.floor(t * 11), hue: 1.2 * a,
  })],
  ['Glitch digital', 'tornstrip', 'Tiras rasgadas', (t, a) => ({
    vslice: 0.35 * a, vbands: 18, seed: Math.floor(t * 13), split: 0.025 * a, grain: 0.15 * a,
  })],
  ['Glitch digital', 'synccut', 'Corte de sincronía', (t, a) => ({
    slice: 0.3 * a, bands: 22, vslice: 0.2 * a, vbands: 9, seed: Math.floor(t * 15), split: 0.02 * a,
  })],
  ['Glitch digital', 'bitcrush', 'Bits rotos', (t, a) => ({
    poster: 0.85 * a, dither: 0.6 * a, contrast: 1 + 0.5 * a,
  })],
  ['Glitch digital', 'quantum', 'Cuántico', (t, a) => ({
    poster: 0.55 * a, contour: 0.8 * a, hue: 0.8 * a * Math.sin(t * 2),
  })],
  ['Glitch digital', 'invertflick', 'Negativo a tirones', (t, a) => ({
    invert: Math.floor(t * 9) % 3 === 0 ? a : 0, dither: 0.4 * a, dark: 0.08 * a,
  })],
  ['Glitch digital', 'digitalrain', 'Lluvia digital', (t, a) => ({
    vslice: 0.3 * a, vbands: 26, scan: 0.8 * a, grain: 0.25 * a, seed: Math.floor(t * 18), time: t,
  })],
  ['Glitch digital', 'rgbsplit', 'Canales rotos', (t, a) => ({
    split: 0.04 * a * (0.5 + 0.5 * Math.sin(t * 30)), mirrorx: 0.4 * a, scan: 0.25 * a,
  })],
  ['Glitch digital', 'hologram', 'Holograma', (t, a) => ({
    scan: 0.6 * a, mirrorx: 0.7 * a, split: 0.012 * a, leak: 0.5 * a, leakX: 0.5, leakY: 0.5,
    leakR: 0.2, leakG: 0.9, leakB: 1,
  })],
  ['Glitch digital', 'glitchblocks', 'Bloques y cortes', (t, a) => ({
    blocks: 0.5 * a, slice: 0.18 * a, bands: 9, seed: Math.floor(t * 12), split: 0.03 * a,
  })],
  ['Glitch digital', 'dithernoise', 'Ruido tramado', (t, a) => ({
    dither: a, grain: 0.4 * a, saturation: 1 - 0.5 * a, time: t,
  })],
  ['Glitch digital', 'pixelmirror', 'Píxeles espejados', (t, a) => ({
    pixel: 0.05 * a, mirrorx: 0.8 * a, mirrory: 0.4 * a, seed: Math.floor(t * 6),
  })],

  // ── Retro, VHS y cine ─────────────────────────────────────────────────────
  ['Retro y VHS', 'vhstrack', 'VHS con seguimiento', (t, a) => ({
    split: 0.008 * a, scan: 0.55 * a, vslice: 0.12 * a, vbands: 8, seed: Math.floor(t * 4),
    grain: 0.2 * a, time: t,
  })],
  ['Retro y VHS', 'vhsroll', 'VHS rodando', (t, a) => ({
    dy: (saw(t, 1.6) < 0.3 ? saw(t, 1.6) * 0.5 : 0) * a, scan: 0.6 * a, vslice: 0.08 * a,
    vbands: 5, grain: 0.25 * a, time: t,
  })],
  ['Retro y VHS', 'beta', 'Beta gastada', (t, a) => ({
    hue: 0.12 * a, scan: 0.45 * a, split: 0.015 * a, blocks: 0.18 * a, seed: Math.floor(t * 5),
  })],
  ['Retro y VHS', 'super8bulk', 'Súper 8 con polvo', (t, a) => ({
    grain: 0.55 * a, poster: 0.25 * a, dither: 0.3 * a, vignette: 0.7 * a, time: t,
  })],
  ['Retro y VHS', 'eightmm', 'Ocho milímetros', (t, a) => ({
    grain: 0.45 * a, dither: 0.5 * a, flash: 0.12 * a, time: t,
  })],
  ['Retro y VHS', 'polaroidbulk', 'Polaroid', (t, a) => ({
    poster: 0.4 * a, flash: 0.18 * a, vignette: 0.35 * a, saturation: 1 - 0.3 * a,
  })],
  ['Retro y VHS', 'noirline', 'Noir dibujado', (t, a) => ({
    saturation: 1 - a, contour: 0.9 * a, contrast: 1 + 0.3 * a,
  })],
  ['Retro y VHS', 'sepiabit', 'Sepia de pocos bits', (t, a) => ({
    hue: 0.75 * a, poster: 0.7 * a, contrast: 1 + 0.2 * a,
  })],
  ['Retro y VHS', 'projector2', 'Proyector viejo', (t, a) => ({
    dither: 0.35 * a, grain: 0.45 * a, dark: (0.05 + 0.1 * hash(Math.floor(t * 20))) * a, time: t,
  })],
  ['Retro y VHS', 'oldtv2', 'Tele de tubo', (t, a) => ({
    scan: 0.85 * a, halftone: 0.5 * a, contrast: 1 + 0.3 * a, saturation: 1 - 0.4 * a,
  })],
  ['Retro y VHS', 'filmscratch', 'Rayas de película', (t, a) => ({
    vslice: 0.06 * a, vbands: 40, grain: 0.5 * a, dark: 0.1 * a, seed: Math.floor(t * 20), time: t,
  })],
  ['Retro y VHS', 'crtbulk', 'CRT curvado', (t, a) => ({
    scan: 0.7 * a, mirrory: 0.15 * a, fish: 0.18 * a, contrast: 1 + 0.25 * a,
  })],
  ['Retro y VHS', 'laserdisc', 'Láser disc', (t, a) => ({
    split: 0.02 * a, scan: 0.5 * a, hue: 1.5 * a, blocks: 0.12 * a, seed: Math.floor(t * 9),
  })],
  ['Retro y VHS', 'vhsstop', 'VHS parado', (t, a) => ({
    dy: (0.5 - 0.5 * Math.cos(t * 6)) * 0.04 * a, blocks: 0.35 * a, scan: 0.4 * a, seed: Math.floor(t * 3),
  })],
  ['Retro y VHS', 'filmflicker', 'Parpadeo de celuloide', (t, a) => ({
    dither: 0.2 * a, dark: Math.max(0, 0.5 + 0.5 * Math.sin(t * 11)) * 0.3 * a,
    grain: 0.4 * a, time: t,
  })],

  // ── Luz y destellos ───────────────────────────────────────────────────────
  ['Luz y destellos', 'starflares', 'Estrella de luz', (t, a) => ({
    ...light(a * (0.7 + 0.3 * Math.sin(t * 2)), 0.5 + 0.4 * Math.sin(t * 0.8), 0.45, 1, 0.9, 0.7),
    kaleido: 0.4 * a, zoom: 1 + 0.08 * a,
  })],
  ['Luz y destellos', 'sunskew', 'Rayo inclinado', (t, a) => ({
    ...light(a, 0.5, 0.1, 1, 0.75, 0.3), skew: 0.12 * a * (0.5 + 0.5 * Math.sin(t * 0.9)),
  })],
  ['Luz y destellos', 'crosslight', 'Cruz de luz', (t, a) => ({
    ...light(a * (0.5 + 0.5 * Math.cos(t * 1.2)), 0.5, 0.5, 1, 1, 0.9), mirrorx: 0.5 * a, mirrory: 0.5 * a,
  })],
  ['Luz y destellos', 'contourlight', 'Luz en los bordes', (t, a) => ({
    ...light(0.5 * a, 0.5, 0.5, 0.8, 0.9, 1), contour: 0.6 * a,
  })],
  ['Luz y destellos', 'neonposter', 'Neón en escalones', (t, a) => ({
    ...light(0.6 * a, 0.5, 0.5, 1, 0.2, 0.8), poster: 0.6 * a, hue: 0.5 * a,
  })],
  ['Luz y destellos', 'strobehue', 'Estrobo de color', (t, a) => ({
    hue: Math.floor(t * 6) * 1.4 * a, dither: 0.25 * a,
    flash: Math.floor(t * 6) % 2 ? 0.2 * a : 0,
  })],
  ['Luz y destellos', 'lighthalftone', 'Luz punteada', (t, a) => ({
    halftone: 0.65 * a, flash: 0.15 * a, saturation: 1 + 0.4 * a,
  })],
  ['Luz y destellos', 'godrays', 'Rayos de dios', (t, a) => ({
    ...light(0.75 * a, 0.5, 0.05, 1, 0.95, 0.8), tunnel: 0.18 * a, zoom: 1 + 0.05 * a,
  })],
  ['Luz y destellos', 'aurorapolar', 'Aurora polar', (t, a) => ({
    ...light(a, 0.5 + 0.35 * Math.sin(t * 0.6), 0.2, 0.2, 1, 0.7),
    polar: 0.3 * a, hue: 0.6 * a,
  })],
  ['Luz y destellos', 'sparklelight', 'Destellos espejados', (t, a) => ({
    ...light(0.65 * a, 0.5 + 0.4 * Math.cos(t * 2), 0.5, 1, 0.95, 0.9),
    mirrorx: 0.7 * a, particles: a > 0 ? 3 : 0, density: 0.6 * a, time: t,
  })],
  ['Luz y destellos', 'rainbowdither', 'Arcoíris tramado', (t, a) => ({
    hue: t * 2.2 * a, dither: 0.7 * a, saturation: 1 + 0.6 * a,
  })],
  ['Luz y destellos', 'flashring', 'Anillo de luz', (t, a) => ({
    ...light(a * beat(t, 1.4, 5), 0.5, 0.5, 1, 1, 1), rip: 0.06 * a * beat(t, 1.4, 5),
    ripf: 22, ripph: t * 18, zoom: 1 + 0.1 * a * beat(t, 1.4, 6),
  })],

  // ── Distorsión y ondas ────────────────────────────────────────────────────
  ['Ondas y fluido', 'wavekaleido', 'Caleidoscopio ondulado', (t, a) => ({
    kaleido: 0.55 * a, wave: 0.02 * a, waves: 5, phase: t * 6, zoom: 1 + 0.08 * a,
  })],
  ['Ondas y fluido', 'wavepolar', 'Remolino polar', (t, a) => ({
    polar: 0.7 * a, wave: 0.02 * a, waves: 7, phase: t * 5, zoom: 1 + 0.1 * a,
  })],
  ['Ondas y fluido', 'liquidblocks', 'Líquido en bloques', (t, a) => ({
    wave: 0.03 * a, waves: 4, phase: t * 7, blocks: 0.25 * a, seed: Math.floor(t * 5),
  })],
  ['Ondas y fluido', 'ripplefold', 'Ondas espejadas', (t, a) => ({
    rip: 0.04 * a, ripf: 20, ripph: t * 9, mirrorx: 0.5 * a, zoom: 1 + 0.1 * a,
  })],
  ['Ondas y fluido', 'tunnelwave', 'Túnel ondulado', (t, a) => ({
    tunnel: 0.6 * a, wave: 0.018 * a, waves: 9, phase: t * 11, zoom: 1 + 0.12 * a,
  })],
  ['Ondas y fluido', 'swirlbulk', 'Remolino de agua', (t, a) => ({
    swirl: 3.2 * a, wave: 0.015 * a, waves: 6, phase: t * 8, zoom: 1 + 0.1 * a,
  })],
  ['Ondas y fluido', 'skewwave', 'Ondas inclinadas', (t, a) => ({
    skew: 0.18 * a * Math.sin(t * 2.2), wave: 0.025 * a, waves: 3, phase: t * 9,
  })],
  ['Ondas y fluido', 'foldwave', 'Pliegue líquido', (t, a) => ({
    mirrorx: 0.8 * a, wave: 0.03 * a, waves: 4, phase: t * 7, zoom: 1 + 0.14 * a,
  })],
  ['Ondas y fluido', 'jellybulk', 'Gelatina blanda', (t, a) => ({
    sx: 1 + 0.12 * a * Math.sin(t * 5), sy: 1 - 0.12 * a * Math.sin(t * 5),
    wave: 0.012 * a, waves: 3, phase: t * 6,
  })],
  ['Ondas y fluido', 'oceanbulk', 'Océano', (t, a) => ({
    wave: 0.04 * a, waves: 2, phase: t * 3, bendy: 0.08 * a,
    ...light(0.35 * a, 0.5, 0.5, 0.1, 0.5, 0.9),
  })],
  ['Ondas y fluido', 'heatcontour', 'Calor con contorno', (t, a) => ({
    wave: 0.004 * a, waves: 42, phase: t * 18, contour: 0.4 * a, saturation: 1 + 0.2 * a,
  })],
  ['Ondas y fluido', 'vortex', 'Vórtice', (t, a) => ({
    swirl: 4.5 * a, polar: 0.35 * a, rip: 0.03 * a, ripf: 16, ripph: t * 12,
  })],

  // ── Espejos y mosaicos ────────────────────────────────────────────────────
  ['Espejos y mosaicos', 'mirrorlx', 'Espejo izquierda', (t, a) => ({
    mirrorx: a, zoom: 1 + 0.06 * a, dx: -0.04 * a,
  })],
  ['Espejos y mosaicos', 'mirrortop', 'Espejo arriba', (t, a) => ({
    mirrory: a, zoom: 1 + 0.06 * a, dy: -0.04 * a,
  })],
  ['Espejos y mosaicos', 'mirrorcross', 'Espejo en cruz', (t, a) => ({
    mirrorx: a, mirrory: a, zoom: 1 + 0.1 * a,
  })],
  ['Espejos y mosaicos', 'mirrorbeat', 'Espejo al ritmo', (t, a) => ({
    mirrorx: Math.min(1, a * (0.5 + 0.5 * Math.sin(t * 3))), mirrory: Math.min(1, a * (0.5 - 0.5 * Math.sin(t * 3))),
  })],
  ['Espejos y mosaicos', 'kaleido3', 'Caleidoscopio de 3', (t, a) => ({
    kaleido: 0.12 * a, zoom: 1 + 0.08 * a, angle: 0.05 * a * Math.sin(t),
  })],
  ['Espejos y mosaicos', 'kaleido6', 'Caleidoscopio de 6', (t, a) => ({
    kaleido: 0.45 * a, zoom: 1 + 0.1 * a, mirrorx: 0.2 * a,
  })],
  ['Espejos y mosaicos', 'kaleido12', 'Caleidoscopio fino', (t, a) => ({
    kaleido: a, zoom: 1 + 0.14 * a, angle: 0.06 * a * Math.sin(t * 0.8), polar: 0.12 * a,
  })],
  ['Espejos y mosaicos', 'kaleidospin', 'Caleidoscopio girando', (t, a) => ({
    kaleido: 0.75 * a, angle: t * 0.4 * a, zoom: 1 + 0.12 * a,
  })],
  ['Espejos y mosaicos', 'blockmosaic', 'Mosaico de bloques', (t, a) => ({
    blocks: 0.55 * a, seed: Math.floor(t * 4), zoom: 1 + 0.1 * a,
  })],
  ['Espejos y mosaicos', 'pixelmosaic', 'Mosaico de píxeles', (t, a) => ({
    pixel: 0.05 * a, blocks: 0.2 * a, seed: Math.floor(t * 3), saturation: 1 + 0.2 * a,
  })],
  ['Espejos y mosaicos', 'polarbulk', 'Coordenadas polares', (t, a) => ({
    polar: a, zoom: 1 + 0.12 * a,
  })],
  ['Espejos y mosaicos', 'polarspin', 'Polares girando', (t, a) => ({
    polar: 0.8 * a, angle: t * 0.5 * a, hue: 0.4 * a,
  })],
  ['Espejos y mosaicos', 'tunnelbulk', 'Túnel recto', (t, a) => ({
    tunnel: 0.8 * a, zoom: 1 + 0.15 * a,
  })],
  ['Espejos y mosaicos', 'tunnelmosaic', 'Túnel en bloques', (t, a) => ({
    tunnel: 0.55 * a, blocks: 0.25 * a, seed: Math.floor(t * 6), zoom: 1 + 0.12 * a,
  })],

  // ── Desenfoques ───────────────────────────────────────────────────────────
  ['Desenfoques extra', 'blurspin2', 'Giro borroso', (t, a) => ({
    spin: 0.35 * a, blur: 0.006 * a * (0.5 + 0.5 * Math.sin(t * 2)),
  })],
  ['Desenfoques extra', 'blurzoom2', 'Zoom borroso', (t, a) => ({
    zblur: 0.28 * a, blur: 0.004 * a,
  })],
  ['Desenfoques extra', 'blurdrag2', 'Arrastre borroso', (t, a) => ({
    dblur: 0.2 * a, dangle: t * 0.7, blur: 0.003 * a,
  })],
  ['Desenfoques extra', 'blurradial', 'Desenfoque radial', (t, a) => ({
    rip: 0.025 * a, ripf: 12, ripph: t * 6, blur: 0.008 * a,
  })],
  ['Desenfoques extra', 'blurmirror', 'Borroso espejado', (t, a) => ({
    mirrorx: 0.7 * a, blur: 0.01 * a, mkind: 2, mblur: 0.03 * a, mx: 0.5, my: 0.5, msize: 0.25, msoft: 0.35,
  })],
  ['Desenfoques extra', 'blursoft', 'Enfoque suave', (t, a) => ({
    mkind: 2, mblur: 0.05 * a, mx: 0.5, my: 0.5, msize: 0.15, msoft: 0.5, mfade: 0.3 * a,
  })],
  ['Desenfoques extra', 'blurbeat2', 'Pulso de desenfoque', (t, a) => ({
    blur: 0.03 * a * beat(t, 0.9, 6), zoom: 1 + 0.08 * a * beat(t, 0.9, 6),
  })],
  ['Desenfoques extra', 'blurtunnel', 'Túnel borroso', (t, a) => ({
    tunnel: 0.4 * a, zblur: 0.2 * a, blur: 0.004 * a,
  })],
  ['Desenfoques extra', 'blurpolar', 'Polares borroso', (t, a) => ({
    polar: 0.4 * a, spin: 0.25 * a, blur: 0.006 * a,
  })],
  ['Desenfoques extra', 'blurpixel', 'Borroso en bloques', (t, a) => ({
    pixel: 0.035 * a, blur: 0.01 * a, contrast: 1 + 0.15 * a,
  })],

  // ── Dibujo y trama ────────────────────────────────────────────────────────
  ['Dibujo y trama', 'halftonefine', 'Semitono fino', (t, a) => ({
    halftone: 0.3 * a, contrast: 1 + 0.3 * a, zoom: 1 + 0.08 * a,
  })],
  ['Dibujo y trama', 'halftonebig', 'Semitono grueso', (t, a) => ({
    halftone: a, saturation: 1 - 0.4 * a, pixel: 0.02 * a,
  })],
  ['Dibujo y trama', 'halftonespin', 'Semitono girando', (t, a) => ({
    halftone: 0.7 * a, angle: t * 0.6 * a,
  })],
  ['Dibujo y trama', 'posterfew', 'Póster de pocos tonos', (t, a) => ({
    poster: a, contrast: 1 + 0.2 * a, dither: 0.2 * a,
  })],
  ['Dibujo y trama', 'postersoft', 'Póster suave', (t, a) => ({
    poster: 0.3 * a, saturation: 1 + 0.3 * a, blocks: 0.12 * a, seed: Math.floor(t * 4),
  })],
  ['Dibujo y trama', 'posterhue', 'Póster de color', (t, a) => ({
    poster: 0.6 * a, hue: 1.1 * a * Math.sin(t * 1.5), saturation: 1 + 0.5 * a,
  })],
  ['Dibujo y trama', 'contourfine', 'Contorno fino', (t, a) => ({
    contour: 0.4 * a, contrast: 1 + 0.2 * a, mirrorx: 0.15 * a,
  })],
  ['Dibujo y trama', 'contourstrong', 'Contorno fuerte', (t, a) => ({
    contour: a, saturation: 1 - 0.7 * a,
  })],
  ['Dibujo y trama', 'contourtint', 'Contorno de color', (t, a) => ({
    contour: 0.8 * a, hue: 1.8 * a,
  })],
  ['Dibujo y trama', 'dithersoft', 'Trama suave', (t, a) => ({
    dither: 0.35 * a, contrast: 1 + 0.1 * a, wave: 0.008 * a, waves: 4, phase: t * 4,
  })],
  ['Dibujo y trama', 'ditherhard', 'Trama dura', (t, a) => ({
    dither: a, saturation: 1 - 0.6 * a, split: 0.01 * a,
  })],
  ['Dibujo y trama', 'sketch', 'Dibujo a lápiz', (t, a) => ({
    contour: 0.7 * a, saturation: 1 - a, contrast: 1 + 0.3 * a, flash: 0.08 * a,
  })],
  ['Dibujo y trama', 'comic', 'Cómic', (t, a) => ({
    poster: 0.75 * a, contour: a, saturation: 1 + 0.5 * a,
  })],
  ['Dibujo y trama', 'engrave', 'Grabado', (t, a) => ({
    dither: 0.8 * a, contour: 0.3 * a, saturation: 1 - 0.8 * a,
  })],

  // ── Ambiente ──────────────────────────────────────────────────────────────
  ['Ambiente', 'dustmot', 'Polvo en el aire', (t, a) => ({
    particles: a > 0 ? 1 : 0, density: 0.4 * a, time: t * 0.5, grain: 0.12 * a,
  })],
  ['Ambiente', 'rainwindow', 'Lluvia en la ventana', (t, a) => ({
    particles: a > 0 ? 2 : 0, density: 0.55 * a, time: t * 0.7, blur: 0.004 * a, dark: 0.1 * a,
  })],
  ['Ambiente', 'snowdrift', 'Nieve que se refleja', (t, a) => ({
    particles: a > 0 ? 1 : 0, density: a, time: t * 0.6, mirrorx: 0.3 * a,
  })],
  ['Ambiente', 'embers', 'Brasas', (t, a) => ({
    particles: a > 0 ? 3 : 0, density: 0.5 * a, time: t * 0.7, ...light(0.5 * a, 0.5, 0.9, 1, 0.35, 0.05),
  })],
  ['Ambiente', 'bubbles', 'Burbujas', (t, a) => ({
    particles: a > 0 ? 3 : 0, density: 0.45 * a, time: t * 1.1, tunnel: 0.25 * a, ...light(0.3 * a, 0.5, 0.2, 0.2, 0.7, 1),
  })],
  ['Ambiente', 'pollen', 'Polen', (t, a) => ({
    particles: a > 0 ? 3 : 0, density: 0.5 * a, time: t * 0.4, polar: 0.2 * a,
    ...light(0.3 * a, 0.5, 0.5, 1, 0.9, 0.3),
  })],
  ['Ambiente', 'fireflies', 'Luciérnagas', (t, a) => ({
    particles: a > 0 ? 3 : 0, density: 0.4 * a, time: t * 0.9, dither: 0.15 * a, dark: 0.2 * a,
  })],
  ['Ambiente', 'underwater', 'Bajo el agua', (t, a) => ({
    wave: 0.018 * a, waves: 9, phase: t * 4, ...light(0.35 * a, 0.5, 0.2, 0.1, 0.55, 0.9),
    saturation: 1 - 0.25 * a,
  })],
  ['Ambiente', 'cosmic', 'Cósmico', (t, a) => ({
    particles: a > 0 ? 3 : 0, density: 0.5 * a, time: t * 0.3, kaleido: 0.3 * a, dark: 0.35 * a,
  })],
  ['Ambiente', 'auroraenv', 'Aurora de fondo', (t, a) => ({
    ...light(0.55 * a, 0.5 + 0.3 * Math.sin(t * 0.5), 0.15, 0.2, 1, 0.6),
    polar: 0.2 * a, wave: 0.01 * a, waves: 3, phase: t * 2,
  })],
  ['Ambiente', 'fogdrift', 'Niebla que pasa', (t, a) => ({
    mkind: 1, mblur: 0.025 * a, mfade: 0.5 * a, mx: 0.5, my: 0.5, mangle: 0, msize: 0.1, msoft: 0.7,
    blur: 0.003 * a,
  })],
  ['Ambiente', 'glitchair', 'Aire digital', (t, a) => ({
    dither: 0.1 * a, grain: 0.2 * a, split: 0.004 * a, hue: 0.3 * a * Math.sin(t),
  })],
]

