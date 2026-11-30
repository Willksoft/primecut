/**
 * Muchos efectos animados más. Solo calculan los números de siempre (ver animfx.ts),
 * así que la vista previa y el motor los hacen iguales.
 */
import type { Params } from './animfx.ts'

type Row = [group: string, id: string, name: string, at: (t: number, a: number) => Params]

const TURN = Math.PI * 2
const hash = (n: number) => {
  const v = Math.sin(n * 91.7 + 13.13) * 43758.5453
  return v - Math.floor(v)
}
const beat = (t: number, period: number, sharp = 8) => Math.exp(-((t % period) / period) * sharp)
const wave = (t: number, speed: number) => Math.sin(t * speed)
/** De 0 a 1 y vuelta a empezar. */
const saw = (t: number, period: number) => (t % period) / period

const LIGHTS: [id: string, name: string, r: number, g: number, b: number][] = [
  ['red', 'roja', 1, 0.15, 0.1], ['orange', 'naranja', 1, 0.5, 0.1], ['gold', 'dorada', 1, 0.82, 0.35], ['green', 'verde', 0.25, 1, 0.4],
  ['teal', 'turquesa', 0.1, 0.9, 0.8], ['blue', 'azul', 0.2, 0.4, 1], ['violet', 'violeta', 0.6, 0.25, 1], ['white', 'blanca', 1, 1, 1],
]
const light = (a: number, x: number, y: number, r: number, g: number, b: number): Params => ({ leak: a, leakX: x, leakY: y, leakR: r, leakG: g, leakB: b })

/** De golpe casi todo y luego frena largo: el ritmo de los anuncios. */
const snap = (p: number) => (p >= 1 ? 1 : p <= 0 ? 0 : 1 - 2 ** (-10 * p))
/** Un impulso cada `period` segundos que se apaga enseguida. */
const kick = (t: number, period: number) => 1 - snap(saw(t, period) * 2.2)

export const MORE_EFFECTS: Row[] = [
  // Los de los anuncios de aplicaciones.
  ['Del anuncio', 'ad-bloom', 'Fogonazo suave', (t, a) => ({ flash: 0.55 * a * kick(t, 1.6), blur: 0.012 * a * kick(t, 1.6), zoom: 1 + 0.07 * a * kick(t, 1.6) })],
  ['Del anuncio', 'ad-whip', 'Latigazo y frena', (t, a) => ({ dx: (Math.floor(t / 1.5) % 2 ? -1 : 1) * 0.16 * a * kick(t, 1.5), blur: 0.045 * a * kick(t, 1.5), zoom: 1 + 0.16 * a * kick(t, 1.5) })],
  ['Del anuncio', 'ad-snapzoom', 'Zoom seco que respira', (t, a) => ({ zoom: 1 + 0.2 * a * snap(saw(t, 2) * 3) * (1 - saw(t, 2) * 0.6), blur: 0.02 * a * kick(t, 2) })],
  ['Del anuncio', 'ad-dream', 'Brillo de ensueño', (t, a) => ({ blur: 0.004 * a * (1.4 + Math.sin(t * 1.7)), flash: 0.1 * a * (1 + Math.sin(t * 1.7)), saturation: 1 + 0.2 * a, vignette: 0.2 * a })],
  ['Del anuncio', 'ad-glow', 'Luz que sube', (t, a) => ({ ...light(0.7 * a * (0.6 + 0.4 * Math.sin(t * 1.3)), 0.5 + 0.3 * Math.sin(t * 0.6), 0.95, 0.78, 1, 0.15), zoom: 1 + 0.03 * a })],
  ['Del anuncio', 'ad-push', 'Cámara que se acerca sola', (t, a) => ({ zoom: 1 + 0.22 * a * saw(t, 6), vignette: 0.15 * a })],
  // Movimiento de cámara
  ['Cámara', 'panleft', 'Paneo ←', (t, a) => ({ zoom: 1 + 0.2 * a, dx: Math.sin(t * 0.8) * -0.09 * a })],
  ['Cámara', 'panright', 'Paneo →', (t, a) => ({ zoom: 1 + 0.2 * a, dx: Math.sin(t * 0.8) * 0.09 * a })],
  ['Cámara', 'panup', 'Paneo ↑', (t, a) => ({ zoom: 1 + 0.2 * a, dy: Math.sin(t * 0.8) * -0.09 * a })],
  ['Cámara', 'pandown', 'Paneo ↓', (t, a) => ({ zoom: 1 + 0.2 * a, dy: Math.sin(t * 0.8) * 0.09 * a })],
  ['Cámara', 'circle', 'Deriva en círculo', (t, a) => ({ zoom: 1 + 0.2 * a, dx: Math.cos(t * 1.4) * 0.05 * a, dy: Math.sin(t * 1.4) * 0.05 * a })],
  ['Cámara', 'eight', 'Deriva en ocho', (t, a) => ({ zoom: 1 + 0.22 * a, dx: Math.sin(t * 1.2) * 0.07 * a, dy: Math.sin(t * 2.4) * 0.035 * a })],
  ['Cámara', 'zoomin', 'Acercar en bucle', (t, a) => ({ zoom: 1 + 0.5 * a * saw(t, 3) })],
  ['Cámara', 'zoomout', 'Alejar en bucle', (t, a) => ({ zoom: 1 + 0.5 * a * (1 - saw(t, 3)) })],
  ['Cámara', 'zoomtl', 'Zoom a la esquina ↖', (t, a) => ({ zoom: 1 + 0.5 * a * (0.5 - 0.5 * Math.cos(t * 1.6)), cx: 0, cy: 0 })],
  ['Cámara', 'zoomtr', 'Zoom a la esquina ↗', (t, a) => ({ zoom: 1 + 0.5 * a * (0.5 - 0.5 * Math.cos(t * 1.6)), cx: 1, cy: 0 })],
  ['Cámara', 'zoombl', 'Zoom a la esquina ↙', (t, a) => ({ zoom: 1 + 0.5 * a * (0.5 - 0.5 * Math.cos(t * 1.6)), cx: 0, cy: 1 })],
  ['Cámara', 'zoombr', 'Zoom a la esquina ↘', (t, a) => ({ zoom: 1 + 0.5 * a * (0.5 - 0.5 * Math.cos(t * 1.6)), cx: 1, cy: 1 })],
  ['Cámara', 'dolly', 'Travelling inclinado', (t, a) => ({ zoom: 1 + (0.15 + 0.2 * saw(t, 4)) * a, angle: 0.05 * a * Math.sin(t * 0.9) })],
  ['Cámara', 'orbitzoom', 'Órbita con zoom', (t, a) => ({ zoom: 1 + (0.3 + 0.12 * Math.sin(t)) * a, angle: Math.sin(t * 0.7) * 0.08 * a, dx: Math.cos(t * 0.7) * 0.05 * a })],

  // Sacudidas y rebotes
  ['Sacudidas', 'nod', 'Asentir', (t, a) => ({ zoom: 1 + 0.12 * a, dy: Math.abs(wave(t, 6)) * 0.05 * a })],
  ['Sacudidas', 'deny', 'Negar', (t, a) => ({ zoom: 1 + 0.12 * a, dx: wave(t, 9) * 0.05 * a })],
  ['Sacudidas', 'shakex', 'Temblor lateral', (t, a) => ({ zoom: 1 + 0.12 * a, dx: (hash(Math.floor(t * 30)) - 0.5) * 0.1 * a })],
  ['Sacudidas', 'shakey', 'Temblor vertical', (t, a) => ({ zoom: 1 + 0.12 * a, dy: (hash(Math.floor(t * 30) + 5) - 0.5) * 0.1 * a })],
  ['Sacudidas', 'nervous', 'Nervioso', (t, a) => ({ zoom: 1 + 0.08 * a, dx: (hash(Math.floor(t * 40)) - 0.5) * 0.02 * a, angle: (hash(Math.floor(t * 40) + 3) - 0.5) * 0.04 * a })],
  ['Sacudidas', 'rocking', 'Mecedora', (t, a) => ({ zoom: 1 + 0.2 * a, angle: wave(t, 2.6) * 0.12 * a, cy: 1 })],
  ['Sacudidas', 'swinging', 'Colgado', (t, a) => ({ zoom: 1 + 0.2 * a, angle: wave(t, 3.2) * 0.12 * a, cy: 0 })],
  ['Sacudidas', 'wobble', 'Gelatina', (t, a) => ({ sx: 1 + 0.1 * a * wave(t, 9), sy: 1 - 0.1 * a * wave(t, 9), zoom: 1 + 0.12 * a })],
  ['Sacudidas', 'boing', 'Rebote elástico', (t, a) => ({ sx: 1 + 0.25 * a * beat(t, 1, 5) * Math.cos(saw(t, 1) * 20), sy: 1 - 0.2 * a * beat(t, 1, 5) * Math.cos(saw(t, 1) * 20), zoom: 1 + 0.08 * a })],
  ['Sacudidas', 'slowspin', 'Giro lento', (t, a) => ({ zoom: 1 + 0.45 * a, angle: t * a * 0.35 })],
  ['Sacudidas', 'twistback', 'Giro de vaivén', (t, a) => ({ zoom: 1 + 0.35 * a, angle: wave(t, 1.8) * 0.35 * a })],

  // Al ritmo
  ...([90, 100, 120, 140] as const).map((bpm): Row => ['Al ritmo', `bpm${bpm}`, `Golpe ${bpm} BPM`, (t, a) => ({ zoom: 1 + 0.22 * a * beat(t, 60 / bpm, 6) })]),
  ['Al ritmo', 'double', 'Doble golpe', (t, a) => ({ zoom: 1 + 0.2 * a * (beat(t, 1.2, 14) + beat(t + 0.9, 1.2, 14)) })],
  ['Al ritmo', 'beatspin', 'Golpe con giro', (t, a) => ({ zoom: 1 + 0.25 * a * beat(t, 0.6, 5), angle: (Math.floor(t / 0.6) % 2 ? 1 : -1) * 0.09 * a * beat(t, 0.6, 4) })],
  ['Al ritmo', 'beatlight', 'Golpe de luz', (t, a) => ({ ...light(a * beat(t, 0.6, 5), 0.5, 0.5, 1, 0.95, 0.85), zoom: 1 + 0.08 * a * beat(t, 0.6, 6) })],
  ['Al ritmo', 'beatcolor', 'Golpe de color', (t, a) => ({ saturation: 1 + 1.4 * a * beat(t, 0.6, 4), contrast: 1 + 0.35 * a * beat(t, 0.6, 5) })],
  ['Al ritmo', 'beatgray', 'Golpe en gris', (t, a) => ({ saturation: 1 - a * beat(t, 0.8, 2), zoom: 1 + 0.12 * a * beat(t, 0.8, 6) })],
  ['Al ritmo', 'beatsplit', 'Golpe separado', (t, a) => ({ split: 0.05 * a * beat(t, 0.6, 7), zoom: 1 + 0.1 * a * beat(t, 0.6, 7) })],

  // Luces de colores que viajan o laten
  ...LIGHTS.map(([id, name, r, g, b]): Row => ['Luces', `sweep${id}`, `Luz ${name} que pasa`, (t, a) => light(a, -0.4 + saw(t, 2.2) * 1.8, 0.4 + 0.2 * Math.sin(t), r, g, b)]),
  ...LIGHTS.map(([id, name, r, g, b]): Row => ['Luces', `glow${id}`, `Resplandor ${name === 'dorada' ? 'dorado' : name.replace(/a$/, 'o')}`, (t, a) => light(a * (0.55 + 0.45 * Math.sin(t * 3)), 0.5, 0.5, r, g, b)]),
  ['Luces', 'police', 'Sirena', (t, a) => light(a, saw(t, 0.6) < 0.5 ? 0.05 : 0.95, 0.35, saw(t, 0.6) < 0.5 ? 1 : 0.1, 0.1, saw(t, 0.6) < 0.5 ? 0.1 : 1)],
  ['Luces', 'sunrise', 'Amanecer', (t, a) => ({ ...light(a, 0.5, 1.05 - 0.75 * Math.min(1, t / 4), 1, 0.65, 0.25), saturation: 1 + 0.15 * a })],
  ['Luces', 'searchlight', 'Foco que busca', (t, a) => ({ ...light(a, 0.5 + 0.45 * Math.sin(t * 1.7), 0.5 + 0.35 * Math.cos(t * 1.1), 1, 0.98, 0.9), dark: 0.35 * a, vignette: 0.6 * a })],
  ['Luces', 'doubleflash', 'Doble destello', (t, a) => ({ flash: a * (beat(t, 1.4, 18) + beat(t + 1.22, 1.4, 18)) })],
  ['Luces', 'lightning', 'Relámpago', (t, a) => ({ flash: hash(Math.floor(t * 12)) > 0.88 ? 0.85 * a : 0, dark: 0.25 * a, saturation: 1 - 0.3 * a })],

  // Color
  ['Color', 'huewarm', 'Tono girado cálido', (t, a) => ({ hue: -a * (0.1 + 0.8 * (0.5 - 0.5 * Math.cos(t * 2.4))), saturation: 1 + 0.15 * a })],
  ['Color', 'huecool', 'Tono girado frío', (t, a) => ({ hue: a * (0.1 + 0.8 * (0.5 - 0.5 * Math.cos(t * 2.4))), saturation: 1 + 0.15 * a })],
  ['Color', 'huealien', 'Mundo raro', (t, a) => ({ hue: 2.1 * a, saturation: 1 + (0.4 + 0.1 * Math.sin(t)) * a })],
  ['Color', 'hueopposite', 'Colores opuestos', (t, a) => ({ hue: Math.PI * a * (0.5 - 0.5 * Math.cos(t * 2)), contrast: 1 + 0.12 * a })],
  ['Color', 'vivid', 'Color a tope', (t, a) => ({ saturation: 1 + (1.2 + 0.1 * Math.sin(t * 2)) * a, contrast: 1 + 0.2 * a })],
  ['Color', 'hardcontrast', 'Contraste duro', (t, a) => ({ contrast: 1 + (0.3 + 1 * (0.5 - 0.5 * Math.cos(t * 3))) * a, saturation: 1 + 0.2 * a })],
  ['Color', 'washed', 'Lavado', (t, a) => ({ contrast: 1 - (0.1 + 0.4 * (0.5 - 0.5 * Math.cos(t * 2))) * a, saturation: 1 - 0.4 * a, flash: 0.16 * a * (0.5 - 0.5 * Math.cos(t * 2)) })],
  ['Color', 'bwslow', 'Entra y sale el color', (t, a) => ({ saturation: 1 - a * (0.5 - 0.5 * Math.cos(t * 1.4)) })],
  ['Color', 'invertslow', 'Negativo lento', (t, a) => ({ invert: a * (0.5 - 0.5 * Math.cos(t * 1.8)) })],
  ['Color', 'invertstrobe', 'Negativo a golpes', (t, a) => ({ invert: Math.floor(t * 8) % 2 ? a : 0 })],
  ['Color', 'colorstrobe', 'Estrobo de color', (t, a) => ({ hue: Math.floor(t * 10) * 1.3 * a, flash: Math.floor(t * 10) % 3 === 0 ? 0.25 * a : 0 })],
  ['Color', 'fadeloop', 'Se apaga y vuelve', (t, a) => ({ dark: a * (0.5 - 0.5 * Math.cos(t * 2)) })],
  ['Color', 'whiteloop', 'Se aclara y vuelve', (t, a) => ({ flash: 0.85 * a * (0.5 - 0.5 * Math.cos(t * 2)) })],

  // Glitch
  ['Glitch', 'thin', 'Líneas rotas', (t, a) => ({ slice: 0.08 * a, bands: 80, seed: Math.floor(t * 24), split: 0.004 * a })],
  ['Glitch', 'wide', 'Bloques corridos', (t, a) => ({ slice: hash(Math.floor(t * 7)) > 0.5 ? 0.25 * a : 0.01 * a, bands: 5, seed: Math.floor(t * 7) })],
  ['Glitch', 'roll', 'Imagen que rueda', (t, a) => ({ dy: (saw(t, 1.2) < 0.2 ? saw(t, 1.2) - 0.1 : 0) * 0.6 * a, scan: 0.5 * a, grain: 0.2 * a, time: t })],
  ['Glitch', 'cctv', 'Cámara de seguridad', (t, a) => ({ saturation: 1 - a, scan: 0.6 * a, grain: 0.3 * a, vignette: 0.6 * a, contrast: 1 + 0.25 * a, time: t })],
  ['Glitch', 'night', 'Visión nocturna', (t, a) => ({ ...light(0.85 * a, 0.5, 0.5, 0.05, 1, 0.2), saturation: 1 - a, grain: 0.45 * a, vignette: 0.85 * a, scan: 0.25 * a, time: t })],
  ['Glitch', 'oldmonitor', 'Monitor verde', (t, a) => ({ ...light(0.7 * a, 0.5, 0.5, 0.1, 1, 0.45), saturation: 1 - a, scan: 0.8 * a, dark: 0.15 * a, flash: 0.03 * a * Math.sin(t * 40) })],
  ['Glitch', 'broken', 'Píxeles rotos', (t, a) => ({ pixel: hash(Math.floor(t * 9)) > 0.6 ? 0.05 * a : 0, slice: hash(Math.floor(t * 9) + 2) > 0.7 ? 0.15 * a : 0, bands: 16, seed: Math.floor(t * 9) })],
  ['Glitch', 'rgbfast', 'Colores que vibran', (t, a) => ({ split: 0.025 * a * Math.sin(t * 38) })],
  ['Glitch', 'digital', 'Corte digital', (t, a) => ({ slice: beat(t, 0.7, 10) * 0.3 * a, bands: 20, seed: Math.floor(t / 0.7), split: beat(t, 0.7, 10) * 0.05 * a, invert: saw(t, 0.7) < 0.08 ? 0.6 * a : 0 })],
  ['Glitch', 'dropout', 'Cortes a negro', (t, a) => ({ dark: hash(Math.floor(t * 11)) > 0.82 ? a : 0, slice: hash(Math.floor(t * 11) + 4) > 0.8 ? 0.1 * a : 0, bands: 10, seed: Math.floor(t * 11) })],

  // Distorsión
  ['Distorsión', 'bigwaves', 'Olas grandes', (t, a) => ({ wave: 0.09 * a, waves: 2, phase: t * 3, zoom: 1 + 0.2 * a })],
  ['Distorsión', 'ripple', 'Ondas finas', (t, a) => ({ wave: 0.006 * a, waves: 60, phase: t * 20 })],
  ['Distorsión', 'mirage', 'Espejismo', (t, a) => ({ wave: 0.014 * a, waves: 7, phase: t * 6, blur: 0.004 * a, flash: 0.06 * a })],
  ['Distorsión', 'jellywave', 'Gelatina líquida', (t, a) => ({ wave: 0.03 * a, waves: 3, phase: t * 8, sx: 1 + 0.05 * a * Math.sin(t * 8), zoom: 1 + 0.1 * a })],
  ['Distorsión', 'string', 'Cuerda que vibra', (t, a) => ({ wave: 0.05 * a * beat(t, 1, 4), waves: 14, phase: t * 40 })],
  ['Distorsión', 'squeeze', 'Acordeón', (t, a) => ({ sx: 1 + 0.18 * a * Math.max(0, wave(t, 4)), sy: 1 + 0.18 * a * Math.max(0, -wave(t, 4)) })],

  // Desenfoque
  ['Desenfoque', 'softpulse', 'Pulso suave', (t, a) => ({ blur: 0.015 * a * (0.5 - 0.5 * Math.cos(t * 1.5)) })],
  ['Desenfoque', 'fastpulse', 'Pulso rápido', (t, a) => ({ blur: 0.02 * a * (0.5 - 0.5 * Math.cos(t * 9)) })],
  ['Desenfoque', 'dreamy', 'Sueño borroso', (t, a) => ({ blur: 0.01 * a, flash: (0.14 + 0.05 * Math.sin(t)) * a, saturation: 1 + 0.35 * a })],
  ['Desenfoque', 'rushzoom', 'Acelerón', (t, a) => ({ zoom: 1 + 0.4 * a * beat(t, 1.1, 4), blur: 0.03 * a * beat(t, 1.1, 5) })],
  ['Desenfoque', 'focusin', 'Enfocar al entrar', (t, a) => ({ blur: 0.06 * a * Math.max(0, 1 - t / 1.2), zoom: 1 + 0.2 * a * Math.max(0, 1 - t / 1.2) })],

  // Partículas
  ['Partículas', 'softsnow', 'Nieve suave', (t, a) => ({ particles: 1, density: 0.45 * a, time: t * 0.55 })],
  ['Partículas', 'magicsnow', 'Nieve mágica', (t, a) => ({ ...light(0.5 * a, 0.5, 0.1, 0.35, 0.6, 1), particles: 1, density: a, time: t * 0.8 })],
  ['Partículas', 'drizzle', 'Llovizna', (t, a) => ({ particles: 2, density: 0.4 * a, time: t * 0.8, saturation: 1 - 0.15 * a })],
  ['Partículas', 'storm', 'Tormenta', (t, a) => ({ particles: 2, density: a, time: t * 1.8, dark: 0.35 * a, flash: hash(Math.floor(t * 9)) > 0.93 ? 0.8 * a : 0, dx: (hash(Math.floor(t * 20)) - 0.5) * 0.008 * a, zoom: 1 + 0.02 * a })],
  ['Partículas', 'golddust', 'Polvo dorado', (t, a) => ({ ...light(0.55 * a, 0.5, 0.9, 1, 0.78, 0.3), particles: 3, density: a, time: t * 0.8 })],
  ['Partículas', 'glitter', 'Lluvia de brillos', (t, a) => ({ particles: 3, density: Math.min(1, 1.5 * a), time: t * 2, flash: 0.08 * a })],
  ['Partículas', 'slowconfetti', 'Confeti lento', (t, a) => ({ particles: 4, density: 0.6 * a, time: t * 0.45 })],
  ['Partículas', 'celebrate', 'Celebración', (t, a) => ({ particles: 4, density: a, time: t * 1.4, flash: 0.35 * a * beat(t, 1, 8) })],
  ['Partículas', 'starnight', 'Noche estrellada', (t, a) => ({ particles: 3, density: a, time: t * 0.4, dark: 0.5 * a, vignette: 0.7 * a, saturation: 1 - 0.4 * a })],

  // Segunda tanda
  ['Novedades', 'seesaw', 'Balancín a golpes', (t, a) => ({ zoom: 1 + 0.25 * a, angle: (Math.floor(t / 0.7) % 2 ? 1 : -1) * 0.1 * a * snap(saw(t, 0.7) * 2.5), cy: 1 })],
  ['Novedades', 'cornerhop', 'Salta de esquina en esquina', (t, a) => {
    const at = Math.floor(t / 0.9) % 4
    return { zoom: 1 + 0.45 * a, cx: [0.05, 0.95, 0.95, 0.05][at], cy: [0.05, 0.95, 0.05, 0.95][at], blur: 0.02 * a * kick(t, 0.9) }
  }],
  ['Novedades', 'slides', 'Pase de diapositivas', (t, a) => {
    const p = saw(t, 2.4)
    const out = p > 0.85 ? (p - 0.85) / 0.15 : p < 0.15 ? p / 0.15 - 1 : 0
    return { dx: out * out * out * a, blur: 0.03 * a * Math.abs(out), flash: 0.2 * a * Math.max(0, 1 - Math.abs(p - 0.15) * 14) }
  }],
  ['Novedades', 'channel', 'Cambio de canal', (t, a) => {
    const on = saw(t, 2) < 0.14
    return { slice: on ? 0.4 * a : 0, bands: 24, seed: Math.floor(t * 40), grain: on ? a : 0.06 * a, invert: saw(t, 2) < 0.04 ? a : 0, dy: on ? 0.12 * a * Math.sin(t * 90) : 0, time: t }
  }],
  ['Novedades', 'swell', 'Mar de fondo', (t, a) => ({ zoom: 1 + 0.2 * a, angle: Math.sin(t * 0.9) * 0.07 * a, dy: Math.sin(t * 1.4) * 0.04 * a, wave: 0.018 * a * (0.5 + 0.5 * Math.sin(t * 0.7)), waves: 2, phase: t * 2.2 })],
  ['Novedades', 'warp', 'Salto al hiperespacio', (t, a) => {
    const p = saw(t, 1.8)
    return { zoom: 1 + 0.9 * a * p ** 3, blur: 0.05 * a * p ** 3, split: 0.03 * a * p ** 3, flash: 0.7 * a * Math.max(0, 1 - p * 9) }
  }],
  ['Novedades', 'toggle', 'Dos planos al ritmo', (t, a) => ({ zoom: Math.floor(t / 0.5) % 2 ? 1 + 0.35 * a : 1 + 0.02 * a, cy: 0.35 })],
  ['Novedades', 'lighthouse', 'Faro de colores', (t, a) => ({ leak: a * 0.9, leakX: 0.5 + 0.55 * Math.cos(t * 1.8), leakY: 0.5 + 0.55 * Math.sin(t * 1.8), leakR: 0.55 + 0.45 * Math.sin(t * 0.9), leakG: 0.55 + 0.45 * Math.sin(t * 0.9 + 2.1), leakB: 0.55 + 0.45 * Math.sin(t * 0.9 + 4.2) })],
  ['Novedades', 'swingdoor', 'Puerta que se abre', (t, a) => ({ sx: 1 - 0.75 * a * (1 - snap(saw(t, 2.2) * 2)), cx: 0, edge: 1, dark: 0.4 * a * (1 - snap(saw(t, 2.2) * 2)) })],
  ['Novedades', 'hop', 'Salto con aterrizaje', (t, a) => {
    const p = saw(t, 1.1)
    const up = p < 0.6 ? Math.sin((p / 0.6) * Math.PI) : 0
    const land = p >= 0.6 ? Math.exp(-(p - 0.6) * 14) : 0
    return { dy: -0.09 * a * up, sx: 1 + 0.14 * a * land, sy: 1 - 0.12 * a * land, zoom: 1 + 0.16 * a }
  }],
  ['Novedades', 'blinds', 'Rendija de luz', (t, a) => ({ bars: a * 0.34 * (0.5 + 0.5 * Math.cos(t * 1.6)), flash: 0.18 * a * Math.max(0, Math.cos(t * 1.6)), saturation: 1 + 0.2 * a })],
  ['Novedades', 'heartcam', 'Corazón acelerado', (t, a) => {
    const speed = 0.9 - 0.5 * Math.min(1, t / 6)
    return { zoom: 1 + 0.14 * a * (beat(t, speed, 14) + 0.6 * beat(t + speed * 0.75, speed, 14)), vignette: (0.45 + 0.4 * beat(t, speed, 4)) * a, saturation: 1 - 0.25 * a }
  }],

  // Cine
  ['Cine', 'scope', 'Cinemascope', (t, a) => ({ bars: 0.13 * a * (0.72 + 0.28 * Math.sin(t * 1.8)), contrast: 1 + 0.08 * a })],
  ['Cine', 'softbars', 'Franjas que respiran', (t, a) => ({ bars: (0.07 + 0.04 * Math.sin(t * 1.4)) * a })],
  ['Cine', 'deepvignette', 'Viñeta fuerte', (t, a) => ({ vignette: Math.min(1, (0.95 + 0.05 * Math.sin(t)) * a), contrast: 1 + 0.1 * a })],
  ['Cine', 'super8', 'Súper 8', (t, a) => ({ ...light(0.35 * a, 0.2, 0.2, 1, 0.55, 0.2), grain: 0.5 * a, vignette: 0.75 * a, dx: (hash(Math.floor(t * 18)) - 0.5) * 0.012 * a, dy: (hash(Math.floor(t * 18) + 3) - 0.5) * 0.012 * a, zoom: 1 + 0.03 * a, time: t })],
  ['Cine', 'silent', 'Cine mudo', (t, a) => ({ saturation: 1 - a, contrast: 1 + 0.3 * a, grain: 0.6 * a, dark: hash(Math.floor(t * 16)) * 0.3 * a, vignette: 0.85 * a, bars: 0.04 * a, time: t })],
  ['Cine', 'documentary', 'Documental', (t, a) => ({ saturation: 1 - 0.35 * a, contrast: 1 + 0.18 * a, grain: 0.18 * a, vignette: 0.4 * a, time: t })],
  ['Cine', 'finegrain', 'Grano fino', (t, a) => ({ grain: 0.25 * a, time: t })],
  ['Cine', 'coarsegrain', 'Grano grueso', (t, a) => ({ grain: a, contrast: 1 + 0.12 * a, time: t })],
  ['Cine', 'burnt', 'Rollo quemado', (t, a) => ({ ...light(a * (0.4 + 0.6 * beat(t, 1.6, 4)), 0.1 + 0.8 * hash(Math.floor(t / 1.6)), 0.3, 1, 0.45, 0.08), grain: 0.35 * a, flash: 0.4 * a * beat(t, 1.6, 12), time: t })],
  ['Cine', 'projector', 'Proyector', (t, a) => ({ dark: (0.08 + hash(Math.floor(t * 24)) * 0.18) * a, grain: 0.3 * a, vignette: 0.8 * a, dy: hash(Math.floor(t * 5)) > 0.9 ? 0.03 * a : 0, time: t })],
  ['Cine', 'flashback', 'Recuerdo', (t, a) => ({ saturation: 1 - 0.75 * a, flash: (0.12 + 0.05 * Math.sin(t * 2)) * a, blur: 0.003 * a, vignette: 0.6 * a })],
]
