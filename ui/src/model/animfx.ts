/**
 * Efectos animados, en bucle. Cada uno solo dice, para un instante, qué hacer con la
 * imagen: una lista corta de números. La vista previa (media/gl.ts) y la exportación
 * (Animate.cs) aplican esos mismos números con la misma cuenta, así coinciden.
 */
import { CONTROLLED_ENTRIES, controlledById, rgbOf, valuesOf } from './aefx.ts'
import { MORE_EFFECTS } from './animfx-more.ts'
import { BULK_EFFECTS } from './animfx-bulk.ts'
import { compileFormula, type Formula } from './formula.ts'
import { fxAt, trackValue } from './fxanim.ts'
import type { LayerFx } from './layerfx.ts'
import { CAMERA_EFFECTS } from './animfx-camera.ts'
import { SOLID_EFFECTS } from './animfx-3d.ts'
import { ALL_EFFECTS, type Applied, type Entry, type Zone, type ZoneKind } from './fx.ts'

/** El orden de los números. No cambiarlo sin cambiar también el motor y el sombreador. */
export const PARAMS = [
  'zoom', 'dx', 'dy', 'angle', // transformar: escala, desplazamiento (fracción) y giro (radianes)
  'split', // separación de colores, fracción del ancho
  'slice', 'bands', 'seed', // franjas descolocadas: cuánto, cuántas y cuáles
  'wave', 'waves', 'phase', // ondulación horizontal
  'flash', 'dark', 'saturation', 'contrast', 'hue', 'invert', // color
  'grain', 'scan', 'vignette', 'bars', 'pixel',
  'leak', 'leakX', 'leakY', 'leakR', 'leakG', 'leakB', // luz que se cuela
  'particles', 'density', 'time', // 1 nieve, 2 lluvia, 3 brillos, 4 confeti
  'alpha', // opacidad
  'cx', 'cy', // alrededor de qué punto se transforma, en fracciones
  'edge', // 1: fuera de la imagen es transparente (si no, se repite el borde)
  'blur', // desenfoque, fracción del alto
  'sx', 'sy', // estirar a lo ancho y a lo alto
  'fish', 'bulge', 'swirl', // lentes: ojo de pez (+) o hundido (-), abombado en el centro y remolino
  'zblur', 'spin', 'dblur', 'dangle', 'chroma', // desenfoques en movimiento y aberración de color
  // La zona: 0 todo, 1 lineal, 2 radial, 3 franja, 4 baldosas; dónde, hacia dónde, desde cuánto, cómo de suave e invertida.
  'mkind', 'mblur', 'mfade', 'mx', 'my', 'mangle', 'msize', 'msoft', 'minvert',
  // En 3D: el cuadro como un plano que se inclina (rx) y gira (ry) visto con perspectiva (persp: distancia
  // de la cámara en altos del cuadro, 0 = la de siempre), enrollado en un cilindro o sobre una esfera.
  'rx', 'ry', 'persp', 'cyl', 'cylturn', 'sph', 'sphturn',
  // Una capa 3D: con `mon` el giro viene en la matriz m0 a m8 (por filas), no en rx y ry (ver solid3d.ts).
  'mon', 'm0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8',
  // Ondulación radial (alto, frecuencia, fase) y doblar el cuadro (cuánto sube o baja en los lados).
  'rip', 'ripf', 'ripph', 'bendy',
  // Operaciones nuevas por píxel: caleidoscopio, espejos, bloques, póster, semitono, contorno,
  // túnel, inclinar, tramado, tiras verticales (con su número) y coordenadas polares.
  'kaleido', 'mirrorx', 'mirrory', 'blocks', 'poster', 'halftone', 'contour',
  'tunnel', 'skew', 'dither', 'vslice', 'vbands', 'polar',
  // Cristal acanalado: cada estría es una lente. Cuánto tuerce (0 nada; 1, un solo color por estría; más de 1,
  // lo de detrás al revés y más pequeño), cuántas hay en el alto (o en el ancho), dónde empiezan (en fracción
  // de una estría; si crece con el tiempo, el cristal corre) y si van de arriba abajo (columnas).
  'flute', 'flutes', 'flutep', 'flutedir',
  // Lo que tapa la zona se aclara hacia el blanco (velo) y, si la zona es de baldosas, se marcan sus bordes
  // con una línea clara (costuras).
  'mveil', 'mseam',
  // Barrido de píxeles: el cuadro se tapa (1) o se descubre (0) por bloques que avanzan en una dirección. Tamaño
  // del bloque (fracción del alto), hacia dónde va (ángulo), borde dentado, ancho de la franja de bloques que se
  // pixelan, cuánto se transparentan en ella y cuántos de ellos van de color (y cuál).
  'pwipe', 'pwcell', 'pwangle', 'pwrag', 'pwband', 'pwsoft', 'pwtint', 'pwr', 'pwg', 'pwb',
  // La caja que recorre el barrido (izquierda, arriba, ancho y alto, en fracciones del cuadro): la de la capa, para
  // que una foto pequeña no se descubra de golpe. Con ancho 0, el cuadro entero.
  'pwbx', 'pwby', 'pwbw', 'pwbh',
  // Cuadrícula (ver gridwipe.ts): el cuadro se tapa (1) o se descubre (0) por baldosas, cada una en su turno. Columnas y
  // filas, el orden (índice + 1; negativo, el mismo orden al salir), el espacio entre baldosas y la redondez de las esquinas.
  // Recorre la misma caja que el barrido de píxeles (pwbx…pwbh).
  'gwipe', 'gcols', 'grows', 'gorder', 'ggap', 'gcorner',
] as const

export type ParamName = (typeof PARAMS)[number]
export type Params = Partial<Record<ParamName, number>>

const ONES: ParamName[] = ['zoom', 'saturation', 'contrast', 'alpha', 'sx', 'sy']

export const REST: Record<ParamName, number> = Object.fromEntries(
  PARAMS.map((p) => [p, ONES.includes(p) ? 1 : p === 'cx' || p === 'cy' || p === 'mx' || p === 'my' ? 0.5 : 0]),
) as Record<ParamName, number>

/** Los números en su orden, redondeados. */
export const pack = (params: Params): number[] =>
  PARAMS.map((name) => Math.round((params[name] ?? REST[name]) * 1e5) / 1e5)

export const COUNT = PARAMS.length

/** Número "al azar" y repetible, entre 0 y 1. */
const hash = (n: number) => {
  const v = Math.sin(n * 91.7 + 13.13) * 43758.5453
  return v - Math.floor(v)
}
const TURN = Math.PI * 2
/** Golpe corto al empezar cada periodo: 1 y cae. */
const beat = (t: number, period: number, sharp = 8) => Math.exp(-((t % period) / period) * sharp)

interface Animated extends Entry {
  /** `t` en segundos desde que empieza; `a` es la intensidad (0 a 1). */
  at: (t: number, a: number) => Params
}

const fx = (group: string, id: string, name: string, at: Animated['at']): Animated => ({ group, id: `a-${id}`, name, at })

export const ANIMATED: Animated[] = [
  // Los de cámara y los desenfoques por zonas, primero.
  ...SOLID_EFFECTS.map(([group, id, name, at]) => fx(group, id, name, at)),
  ...CAMERA_EFFECTS.map(([group, id, name, at]) => fx(group, id, name, at)),
  fx('Movimiento', 'shake', 'Temblor', (t, a) => ({ zoom: 1 + 0.08 * a, dx: (hash(Math.floor(t * 24)) - 0.5) * 0.06 * a, dy: (hash(Math.floor(t * 24) + 7) - 0.5) * 0.06 * a })),
  fx('Movimiento', 'quake', 'Terremoto', (t, a) => ({ zoom: 1 + 0.2 * a, dx: Math.sin(t * 47) * 0.05 * a, dy: Math.cos(t * 61) * 0.05 * a, angle: Math.sin(t * 33) * 0.07 * a })),
  fx('Movimiento', 'pulse', 'Zoom al ritmo', (t, a) => ({ zoom: 1 + 0.35 * a * beat(t, 0.6, 5) })),
  fx('Movimiento', 'heart', 'Latido', (t, a) => ({ zoom: 1 + 0.22 * a * (beat(t, 1, 12) + beat(t + 0.75, 1, 12) * 0.6) })),
  fx('Movimiento', 'breathe', 'Respirar', (t, a) => ({ zoom: 1 + 0.18 * a * (0.5 - 0.5 * Math.cos(t * TURN * 0.35)) })),
  fx('Movimiento', 'sway', 'Balanceo', (t, a) => ({ zoom: 1 + 0.18 * a, angle: Math.sin(t * TURN * 0.4) * 0.12 * a })),
  fx('Movimiento', 'handheld', 'Cámara en mano', (t, a) => ({ zoom: 1 + 0.07 * a, dx: (Math.sin(t * 2.3) + Math.sin(t * 5.1) * 0.5) * 0.012 * a, dy: (Math.cos(t * 1.9) + Math.sin(t * 4.3) * 0.5) * 0.012 * a })),
  fx('Movimiento', 'bounce', 'Rebote', (t, a) => ({ zoom: 1 + 0.12 * a, dy: -Math.abs(Math.sin(t * TURN * 0.8)) * 0.06 * a })),
  fx('Movimiento', 'spin', 'Giro', (t, a) => ({ zoom: 1 + 0.5 * a, angle: t * a * 1.2 })),
  fx('Movimiento', 'whip', 'Latigazo', (t, a) => ({ zoom: 1 + 0.15 * a, dx: Math.sin(Math.min(1, (t % 1.2) / 0.25) * Math.PI) * 0.14 * a, split: beat(t, 1.2, 14) * 0.02 * a })),

  fx('Glitch', 'glitch', 'Glitch', (t, a) => {
    const tick = Math.floor(t * 12)
    const on = hash(tick) > 0.55
    return { slice: on ? 0.12 * a : 0, bands: 12, seed: tick, split: on ? 0.018 * a : 0.002 * a }
  }),
  fx('Glitch', 'glitchhard', 'Glitch fuerte', (t, a) => {
    const tick = Math.floor(t * 16)
    return { slice: 0.2 * a * hash(tick + 3), bands: 24, seed: tick, split: 0.03 * a * hash(tick + 5), invert: hash(tick + 9) > 0.92 ? a : 0, dy: (hash(tick + 11) - 0.5) * 0.04 * a }
  }),
  fx('Glitch', 'rgb', 'Colores separados', (t, a) => ({ split: (0.004 + 0.02 * (0.5 + 0.5 * Math.sin(t * TURN * 1.2))) * a })),
  fx('Glitch', 'vhs', 'VHS', (t, a) => ({ split: 0.006 * a, grain: 0.35 * a, scan: 0.5 * a, slice: hash(Math.floor(t * 8)) > 0.8 ? 0.04 * a : 0, bands: 30, seed: Math.floor(t * 8), saturation: 1 + 0.25 * a, time: t })),
  fx('Glitch', 'tv', 'Tele vieja', (t, a) => ({ scan: 0.7 * a, grain: 0.25 * a, vignette: 0.6 * a, saturation: 1 - 0.85 * a, flash: hash(Math.floor(t * 20)) * 0.06 * a, dy: hash(Math.floor(t * 3)) > 0.85 ? 0.03 * a : 0, time: t })),
  fx('Glitch', 'pixel', 'Píxeles al ritmo', (t, a) => ({ pixel: 0.07 * a * beat(t, 0.8, 7) })),

  fx('Luz', 'flash', 'Flash', (t, a) => ({ flash: beat(t, 1, 9) * a })),
  fx('Luz', 'strobe', 'Estrobo', (t, a) => ({ dark: Math.floor(t * 10) % 2 ? 0.75 * a : 0 })),
  fx('Luz', 'flicker', 'Parpadeo de cine', (t, a) => ({ dark: hash(Math.floor(t * 14)) * 0.28 * a, grain: 0.3 * a, vignette: 0.55 * a, time: t })),
  fx('Luz', 'leakwarm', 'Luz cálida', (t, a) => ({ leak: a, leakX: 0.5 + 0.55 * Math.sin(t * 0.9), leakY: 0.3 + 0.2 * Math.cos(t * 1.3), leakR: 1, leakG: 0.55, leakB: 0.2 })),
  fx('Luz', 'leakcold', 'Luz fría', (t, a) => ({ leak: a, leakX: 0.5 - 0.55 * Math.sin(t * 0.8), leakY: 0.6 + 0.25 * Math.sin(t * 1.1), leakR: 0.2, leakG: 0.6, leakB: 1 })),
  fx('Luz', 'leakpink', 'Luz rosa', (t, a) => ({ leak: a, leakX: 0.5 + 0.5 * Math.cos(t * 1.1), leakY: 0.5 + 0.4 * Math.sin(t * 0.7), leakR: 1, leakG: 0.25, leakB: 0.75 })),
  fx('Luz', 'disco', 'Discoteca', (t, a) => ({ hue: Math.floor(t * 4) * 1.9 * a, flash: beat(t, 0.5, 8) * 0.5 * a, saturation: 1 + 0.6 * a })),
  fx('Luz', 'rainbow', 'Arcoíris', (t, a) => ({ hue: t * 2.4 * a, saturation: 1 + 0.4 * a })),
  fx('Luz', 'dream', 'Ensueño', (t, a) => ({ flash: (0.12 + 0.08 * Math.sin(t * 2)) * a, saturation: 1 + 0.2 * a, contrast: 1 - 0.18 * a, vignette: 0.3 * a })),

  fx('Distorsión', 'wave', 'Ondas', (t, a) => ({ wave: 0.03 * a, waves: 4, phase: t * 5, zoom: 1 + 0.07 * a })),
  fx('Distorsión', 'water', 'Bajo el agua', (t, a) => ({ wave: 0.012 * a, waves: 11, phase: t * 3, zoom: 1 + 0.04 * a, hue: 0, saturation: 1 - 0.2 * a, leak: 0.45 * a, leakX: 0.5, leakY: 0.2, leakR: 0.1, leakG: 0.7, leakB: 0.9 })),
  fx('Distorsión', 'heat', 'Calor', (t, a) => ({ wave: 0.005 * a, waves: 38, phase: t * 14, saturation: 1 + 0.15 * a })),
  // Franjas de cristal: cada una da la vuelta a lo de detrás y lo encoge (como el reel de monday.com). Lo de
  // detrás se aprieta un poco hacia el centro (sy, sx) para que las estrías de los bordes no se salgan del cuadro.
  fx('Distorsión', 'fluted', 'Cristal acanalado', (_t, a) => ({ flute: 3.7 * a, flutes: 4.19, flutep: 0.58, sy: 1 + 0.61 * a })),
  fx('Distorsión', 'reeded', 'Cristal estriado', (_t, a) => ({ flute: 3.7 * a, flutes: 16, flutedir: 1, sx: 1 + 0.11 * a })),
  fx('Distorsión', 'flutedrun', 'Cristal acanalado que corre', (t, a) => ({ flute: 3.7 * a, flutes: 6, flutep: t * 0.4, sy: 1 + 0.61 * a })),
  fx('Distorsión', 'negative', 'Negativo al ritmo', (t, a) => ({ invert: t % 0.8 < 0.16 ? a : 0 })),
  fx('Distorsión', 'bw', 'Color al ritmo', (t, a) => ({ saturation: 1 - a * (1 - beat(t, 0.8, 4)), contrast: 1 + 0.25 * a })),

  fx('Partículas', 'snow', 'Nieve', (t, a) => ({ particles: 1, density: a, time: t })),
  fx('Partículas', 'rain', 'Lluvia', (t, a) => ({ particles: 2, density: a, time: t, dark: 0.12 * a })),
  fx('Partículas', 'sparkle', 'Destellos', (t, a) => ({ particles: 3, density: a, time: t })),
  fx('Partículas', 'confetti', 'Confeti', (t, a) => ({ particles: 4, density: a, time: t })),

  fx('Movimiento', 'zoomshake', 'Zoom con temblor', (t, a) => ({ zoom: 1 + 0.3 * a * beat(t, 0.7, 5), dx: (hash(Math.floor(t * 30)) - 0.5) * 0.05 * a * beat(t, 0.7, 6), dy: (hash(Math.floor(t * 30) + 3) - 0.5) * 0.05 * a * beat(t, 0.7, 6) })),
  fx('Movimiento', 'zoomsnap', 'Zoom a saltos', (t, a) => ({ zoom: 1 + a * 0.18 * (Math.floor(t * 2) % 3) })),
  fx('Movimiento', 'zoomswing', 'Zoom columpio', (t, a) => ({ zoom: 1 + 0.4 * a * (0.5 - 0.5 * Math.cos(t * 3)), angle: Math.sin(t * 2) * 0.1 * a })),
  fx('Movimiento', 'drunk', 'Mareo', (t, a) => ({ zoom: 1 + 0.2 * a, angle: Math.sin(t * 1.7) * 0.1 * a, dx: Math.sin(t * 1.1) * 0.05 * a, blur: 0.006 * a * (0.5 + 0.5 * Math.sin(t * 2.3)), split: 0.008 * a * Math.sin(t * 1.9) })),
  fx('Movimiento', 'panic', 'Alarma', (t, a) => ({ zoom: 1 + 0.12 * a, dx: Math.sin(t * 70) * 0.02 * a, flash: 0, saturation: 1 + 0.8 * a * beat(t, 0.5, 4), leak: a * beat(t, 0.5, 3), leakX: 0.5, leakY: 0.5, leakR: 1, leakG: 0.05, leakB: 0.05 })),
  fx('Movimiento', 'stretch', 'Estirar al ritmo', (t, a) => ({ sx: 1 + 0.25 * a * beat(t, 0.6, 6), sy: 1 + 0.12 * a * beat(t + 0.3, 0.6, 6) })),
  fx('Movimiento', 'flipbeat', 'Espejo al ritmo', (t, a) => ({ sx: Math.max(0.05, Math.abs(Math.cos(t * Math.PI))), zoom: 1 + 0.1 * a })),

  fx('Desenfoque', 'focus', 'Enfoque que respira', (t, a) => ({ blur: 0.025 * a * (0.5 - 0.5 * Math.cos(t * 2.5)) })),
  fx('Desenfoque', 'blurbeat', 'Golpe borroso', (t, a) => ({ blur: 0.04 * a * beat(t, 0.8, 7), zoom: 1 + 0.15 * a * beat(t, 0.8, 7) })),
  fx('Desenfoque', 'haze', 'Neblina', (t, a) => ({ blur: 0.008 * a, flash: (0.1 + 0.05 * Math.sin(t)) * a, contrast: 1 - 0.2 * a })),
  // Baldosas que se ordenan: el cuadro borroso, partido en baldosas de un cuarto del alto que se ponen nítidas una tras
  // otra, de abajo a la izquierda hacia arriba a la derecha (la entrada del cristal del reel de monday.com). Con la
  // intensidad animada de 1 a 0 se ordenan; quieta en 1, todo borroso.
  // Medido en el reel de monday: la baldosa sin ordenar va desenfocada (11 px a 720), un 15 % hacia el blanco
  // y con su borde claro; con 1 están todas así y al bajar se ordenan de izquierda a derecha.
  fx('Desenfoque', 'tilesort', 'Baldosas que se ordenan', (_t, a) => ({
    mkind: 4, mblur: a > 0 ? 0.0153 : 0, mveil: a > 0 ? 0.15 : 0, mseam: a > 0 ? 0.08 : 0, mx: 0, my: 0, mangle: 0, msize: 1.1 - 1.2 * a, msoft: 0.02,
  })),

  fx('Color', 'neonpulse', 'Neón vivo', (t, a) => ({ saturation: 1 + a * (0.8 + 0.5 * Math.sin(t * 5)), contrast: 1 + 0.4 * a, hue: Math.sin(t * 2) * 0.5 * a })),
  fx('Color', 'huebeat', 'Cambio de color', (t, a) => ({ hue: Math.floor(t * 2) * 2.1 * a })),
  fx('Color', 'grayflash', 'Fogonazo gris', (t, a) => ({ saturation: 1 - a * beat(t, 1, 3), flash: 0.5 * a * beat(t, 1, 10) })),
  fx('Color', 'warmcold', 'Cálido y frío', (t, a) => ({ leak: 0.7 * a, leakX: 0.5 + 0.5 * Math.sin(t * 1.5), leakY: 0.5, leakR: Math.sin(t * 1.5) > 0 ? 1 : 0.2, leakG: 0.45, leakB: Math.sin(t * 1.5) > 0 ? 0.2 : 1 })),
  fx('Color', 'sunset', 'Atardecer', (t, a) => ({ leak: a, leakX: 0.8 + 0.1 * Math.sin(t * 0.5), leakY: 0.15, leakR: 1, leakG: 0.45, leakB: 0.15, saturation: 1 + 0.2 * a, vignette: 0.35 * a })),
  fx('Color', 'aurora', 'Aurora', (t, a) => ({ leak: a, leakX: 0.5 + 0.6 * Math.sin(t * 0.7), leakY: 0.1 + 0.1 * Math.sin(t * 1.7), leakR: 0.2 + 0.2 * Math.sin(t), leakG: 1, leakB: 0.6 + 0.4 * Math.cos(t * 0.8) })),
  fx('Color', 'sweep', 'Barrido de luz', (t, a) => ({ leak: a, leakX: -0.4 + ((t * 0.7) % 1) * 1.8, leakY: 0.5, leakR: 1, leakG: 0.97, leakB: 0.88 })),

  fx('Glitch', 'slicewave', 'Cortes ondulantes', (t, a) => ({ slice: 0.07 * a, bands: 40, seed: Math.floor(t * 20), wave: 0.008 * a, waves: 9, phase: t * 12 })),
  fx('Glitch', 'double', 'Visión doble', (t, a) => ({ split: (0.03 + 0.01 * Math.sin(t * 3)) * a, blur: 0.002 * a })),
  fx('Glitch', 'signal', 'Sin señal', (t, a) => ({ grain: a, saturation: 1 - 0.7 * a, slice: hash(Math.floor(t * 6)) > 0.6 ? 0.3 * a : 0, bands: 8, seed: Math.floor(t * 6), dy: hash(Math.floor(t * 4)) > 0.7 ? 0.2 * a : 0, scan: 0.5 * a, time: t })),

  fx('Partículas', 'blizzard', 'Ventisca', (t, a) => ({ particles: 1, density: Math.min(1, 0.6 + a), time: t * 2.4, flash: 0.1 * a })),
  fx('Partículas', 'downpour', 'Aguacero', (t, a) => ({ particles: 2, density: Math.min(1, 0.6 + a), time: t * 1.5, dark: 0.3 * a, saturation: 1 - 0.3 * a, flash: hash(Math.floor(t * 8)) > 0.95 ? 0.6 * a : 0 })),
  fx('Partículas', 'party', 'Fiesta', (t, a) => ({ particles: 4, density: a, time: t, saturation: 1 + 0.3 * a, zoom: 1 + 0.08 * a * beat(t, 0.5, 6) })),
  fx('Partículas', 'stars', 'Estrellas', (t, a) => ({ particles: 3, density: Math.min(1, a * 1.4), time: t * 0.6, dark: 0.35 * a, saturation: 1 - 0.2 * a })),

  fx('Cine', 'bars', 'Franjas que entran', (t, a) => ({ bars: 0.14 * a * Math.min(1, t / 0.8) })),
  fx('Cine', 'vignette', 'Viñeta que late', (t, a) => ({ vignette: a * (0.55 + 0.45 * Math.sin(t * TURN * 0.5)) })),
  fx('Cine', 'oldfilm', 'Película antigua', (t, a) => ({ saturation: 1 - a, grain: 0.55 * a, vignette: 0.8 * a, dark: hash(Math.floor(t * 18)) * 0.18 * a, dx: (hash(Math.floor(t * 18) + 2) - 0.5) * 0.008 * a, zoom: 1 + 0.02 * a, time: t })),
]

// Los de animfx-more.ts, con su identificador aparte para no chocar con los de arriba.
ANIMATED.push(...MORE_EFFECTS.map(([group, id, name, at]) => fx(group, `m-${id}`, name, at)))
// Los de animfx-bulk.ts: la tercera tanda, con su propio prefijo.
ANIMATED.push(...BULK_EFFECTS.map(([group, id, name, at]) => fx(group, `x-${id}`, name, at)))

const byId = new Map(ANIMATED.map((e) => [e.id, e]))
/** El efecto que aplica las propiedades de un video o una foto. Empieza por «a-» como los animados. */
export const LAYER_EFFECT = 'a-capa'

export const isAnimated = (id: string) => id === LAYER_EFFECT || byId.has(id) || controlledById.has(id)

/** Los números que dibujan unas propiedades: los mismos en la vista previa y en el motor. */
export function layerParams(fx: LayerFx | undefined): Params {
  const light = fx?.brightness ?? 0
  return {
    blur: fx?.blur ?? 0,
    // Más brillo va hacia el blanco; menos, hacia el negro.
    flash: Math.max(0, Math.min(1, light)),
    dark: Math.max(0, Math.min(1, -light)),
    saturation: Math.max(0, 1 + (fx?.saturation ?? 0)),
    contrast: Math.max(0, 1 + (fx?.contrast ?? 0)),
    hue: ((fx?.hue ?? 0) * Math.PI) / 180,
  }
}
/** Primero los que traen controles propios (aefx.ts), después los animados de siempre. */
export const ANIMATED_ENTRIES: Entry[] = [...CONTROLLED_ENTRIES, ...ANIMATED.map(({ id, name, group }) => ({ id, name, group }))]
ALL_EFFECTS.push(...ANIMATED_ENTRIES)

/** Un efecto propio: cada número (de PARAMS) sale de una fórmula en `t` y `a` (ver formula.ts). */
export interface FormulaEffect {
  id: string
  name: string
  params: Partial<Record<ParamName, string>>
}

/** Los efectos propios que hay puestos ahora, para quitarlos al cambiar la lista. */
const mineIds = new Set<string>()
export const FORMULA_GROUP = 'Mis efectos nuevos'

/** Pone (o cambia) los efectos propios hechos con fórmulas: valen en todo como los de fábrica (vista previa, exportación y herramientas). */
export function setFormulaEffects(list: FormulaEffect[]): void {
  for (const id of mineIds) {
    byId.delete(id)
    const at = ANIMATED.findIndex((e) => e.id === id)
    if (at >= 0) ANIMATED.splice(at, 1)
  }
  mineIds.clear()
  for (const effect of list) {
    const runs = (Object.entries(effect.params) as [ParamName, string][]).flatMap(([name, source]): [ParamName, Formula][] => {
      const made = PARAMS.includes(name) ? compileFormula(source) : { error: 'no es un número del efecto' }
      return 'run' in made ? [[name, made.run]] : []
    })
    if (!runs.length) continue
    const entry = fx(FORMULA_GROUP, effect.id, effect.name, (t, a) => Object.fromEntries(runs.map(([name, run]) => [name, run(t, a)])) as Params)
    ANIMATED.push(entry)
    byId.set(entry.id, entry)
    mineIds.add(entry.id)
  }
  // Las listas que ya se repartieron se actualizan en su sitio.
  ANIMATED_ENTRIES.splice(0, ANIMATED_ENTRIES.length, ...CONTROLLED_ENTRIES, ...ANIMATED.map(({ id, name, group }) => ({ id, name, group })))
  const rest = ALL_EFFECTS.filter((e) => !(e.group === FORMULA_GROUP))
  ALL_EFFECTS.splice(0, ALL_EFFECTS.length, ...rest, ...ANIMATED_ENTRIES.filter((e) => e.group === FORMULA_GROUP))
  used.clear()
}

/** Lo que se puede cambiar de cada efecto, con su nombre. */
export const TUNABLE: [ParamName, string][] = [
  ['zoom', 'Zoom'], ['dx', 'Mover de lado'], ['dy', 'Mover arriba'], ['angle', 'Giro'], ['sx', 'Estirar ancho'], ['sy', 'Estirar alto'],
  ['split', 'Separar colores'], ['slice', 'Cortes'], ['bands', 'Núm. de cortes'], ['wave', 'Ondas'], ['waves', 'Núm. de ondas'],
  ['flash', 'Destello'], ['dark', 'Oscurecer'], ['saturation', 'Saturación'], ['contrast', 'Contraste'], ['hue', 'Cambio de tono'],
  ['invert', 'Negativo'], ['grain', 'Grano'], ['scan', 'Líneas'], ['vignette', 'Viñeta'], ['bars', 'Franjas'], ['pixel', 'Pixelado'],
  ['leak', 'Luz'], ['density', 'Cantidad'], ['blur', 'Desenfoque'],
  ['fish', 'Ojo de pez'], ['bulge', 'Abombado'], ['swirl', 'Remolino'], ['zblur', 'Desenfoque de zoom'], ['spin', 'Desenfoque de giro'],
  ['dblur', 'Desenfoque movido'], ['chroma', 'Aberración de color'], ['mblur', 'Desenfoque de la zona'], ['mfade', 'Desvanecimiento'],
  ['rip', 'Ondulación'], ['bendy', 'Doblar'],
  ['kaleido', 'Caleidoscopio'], ['mirrorx', 'Espejo horizontal'], ['mirrory', 'Espejo vertical'],
  ['blocks', 'Bloques'], ['poster', 'Póster'], ['halftone', 'Semitono'], ['contour', 'Contorno'],
  ['tunnel', 'Túnel'], ['skew', 'Inclinar'], ['dither', 'Tramado'], ['vslice', 'Tiras verticales'],
  ['polar', 'Polares'], ['flute', 'Cristal acanalado'], ['flutes', 'Núm. de estrías'], ['flutep', 'Correr las estrías'],
  ['mveil', 'Velo de la zona'], ['mseam', 'Costuras'],
  ['rx', 'Inclinación 3D'], ['ry', 'Giro 3D'], ['cyl', 'Radio del cilindro'], ['cylturn', 'Giro del cilindro'], ['sph', 'Radio de la esfera'], ['sphturn', 'Giro de la esfera'],
]

export type Tuning = Pick<Applied, 'speed' | 'tune' | 'tint' | 'zone'>

const KINDS: Record<ZoneKind, number> = { all: 0, linear: 1, radial: 2, band: 3, tiles: 4 }

/** La zona que usa un efecto tal como viene, para enseñarla y cambiarla. */
export function zoneOf(id: string): Required<Zone> | null {
  const p = byId.get(id)?.at(0, 1)
  if (!p || p.mkind === undefined) return null
  const kind = (Object.keys(KINDS) as ZoneKind[]).find((k) => KINDS[k] === p.mkind) ?? 'all'
  return {
    kind,
    x: p.mx ?? 0.5,
    y: p.my ?? 0.5,
    angle: Math.round(((p.mangle ?? 0) * 180) / Math.PI),
    size: p.msize ?? 0,
    soft: p.msoft ?? 0.3,
    invert: Boolean(p.minvert),
    fade: p.mfade ?? 0,
  }
}

/** Los números que tienen un centro: se puede llevar a otro punto del cuadro. */
const LENSES: ParamName[] = ['fish', 'bulge', 'swirl', 'zblur', 'spin', 'chroma', 'kaleido', 'tunnel', 'polar']

/** El centro de una lente (o de un desenfoque de zoom o giro) sin zona propia; null si no tiene. */
export function centreOf(id: string): { x: number; y: number } | null {
  const p = byId.get(id)?.at(0, 1)
  if (!p || p.mkind !== undefined || !LENSES.some((name) => p[name] !== undefined)) return null
  return { x: p.cx ?? 0.5, y: p.cy ?? 0.5 }
}

/** Si el efecto cambia con el tiempo: solo a esos les sirve la velocidad. */
export function movesAlone(id: string): boolean {
  const own = controlledById.get(id)
  if (own) return own.moves
  const at = byId.get(id)?.at
  return !at || [0.37, 1.71].some((t) => JSON.stringify(at(t, 1)) !== JSON.stringify(at(0, 1)))
}

/** Lo elegido en el panel, encima de lo que trae el efecto. */
function zoned(params: Params, zone: Zone, amount: number): Params {
  const out = { ...params }
  if (zone.kind) out.mkind = KINDS[zone.kind]
  if (zone.x !== undefined) out.mx = zone.x
  if (zone.y !== undefined) out.my = zone.y
  // El zoom, el giro y las lentes salen del mismo punto.
  if (LENSES.some((name) => out[name] !== undefined)) {
    if (zone.x !== undefined) out.cx = zone.x
    if (zone.y !== undefined) out.cy = zone.y
  }
  if (zone.angle !== undefined) out.mangle = (zone.angle * Math.PI) / 180
  if (zone.size !== undefined) out.msize = zone.size
  if (zone.soft !== undefined) out.msoft = zone.soft
  if (zone.invert !== undefined) out.minvert = zone.invert ? 1 : 0
  // El desvanecimiento sigue a la intensidad del efecto.
  if (zone.fade !== undefined) out.mfade = Math.max(0, Math.min(1, zone.fade)) * amount
  return out
}

const used = new Map<string, [ParamName, string][]>()

/** Lo que ese efecto de verdad mueve: solo eso se ofrece. */
export function tunableOf(id: string): [ParamName, string][] {
  // Los que traen controles propios no usan «pesos»: se ajustan con sus nombres (ver aefx.ts).
  if (controlledById.has(id)) return []
  const known = used.get(id)
  if (known) return known
  const effect = byId.get(id)
  const seen = new Set<ParamName>()
  for (let t = 0; effect && t < 5; t += 0.037) {
    for (const [name, value] of Object.entries(effect.at(t, 1)) as [ParamName, number][])
      if (Math.abs(value - REST[name]) > 1e-6) seen.add(name)
  }
  if (!seen.has('slice')) seen.delete('bands')
  if (!seen.has('wave')) seen.delete('waves')
  if (!seen.has('flute')) for (const name of ['flutes', 'flutep'] as const) seen.delete(name)
  const list = TUNABLE.filter(([name]) => seen.has(name))
  used.set(id, list)
  return list
}

/** El color de la luz de un efecto, para empezar a cambiarlo desde el suyo. */
export function tintOf(id: string): string | null {
  const own = controlledById.get(id)
  if (own) return own.color ?? null
  const p = byId.get(id)?.at(0, 1)
  if (p?.leak === undefined) return null
  const part = (v = 0) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')
  return `#${part(p.leakR)}${part(p.leakG)}${part(p.leakB)}`
}

function tuned(params: Params, { tune, tint }: Tuning): Params {
  const result = { ...params }
  for (const [name, weight] of Object.entries(tune ?? {}) as [ParamName, number][]) {
    const value = result[name]
    if (value === undefined) continue
    // Los que cuentan cosas se multiplican; los demás, lo que se apartan del reposo.
    if (name === 'bands' || name === 'waves') result[name] = Math.max(1, Math.round(value * weight))
    // Las estrías no se redondean: su número también dice lo anchas que son.
    else if (name === 'flutes') result[name] = Math.max(0.5, value * weight)
    else result[name] = REST[name] + (value - REST[name]) * weight
  }
  // Dentro de lo que admiten la vista previa y el motor.
  if (result.zoom !== undefined) result.zoom = Math.max(0.05, result.zoom)
  if (result.sx !== undefined) result.sx = Math.max(0.01, result.sx)
  if (result.sy !== undefined) result.sy = Math.max(0.01, result.sy)
  if (result.saturation !== undefined) result.saturation = Math.max(0, result.saturation)
  if (result.contrast !== undefined) result.contrast = Math.max(0, result.contrast)
  for (const name of ['flash', 'dark', 'invert', 'density', 'alpha', 'grain', 'scan', 'vignette', 'leak'] as const)
    if (result[name] !== undefined) result[name] = Math.max(0, Math.min(1, result[name]!))
  if (result.bars !== undefined) result.bars = Math.max(0, Math.min(0.5, result.bars))
  if (tint && result.leak !== undefined) {
    const channel = (at: number) => parseInt(tint.slice(at, at + 2), 16) / 255
    result.leakR = channel(1)
    result.leakG = channel(3)
    result.leakB = channel(5)
  }
  return result
}

/** Los números de un efecto en un instante, en el orden de PARAMS. */
export function paramsAt(id: string, time: number, given: number, own: Tuning & Pick<Applied, 'layer' | 'amountKeys' | 'clock' | 'values'> = {}): number[] {
  const amount = own.amountKeys?.keys.length ? Math.max(0, Math.min(1, trackValue(own.amountKeys, (own.clock?.shift ?? 0) + time * (own.clock?.rate ?? 1)))) : given
  if (id === LAYER_EFFECT && own.layer) {
    const { fx: still, keys, shift, rate } = own.layer
    return pack(layerParams(fxAt(still, keys, shift + time * rate)))
  }
  const controlled = controlledById.get(id)
  if (controlled) {
    const full = controlled.at(valuesOf(controlled, own.values), time * (own.speed ?? 1), rgbOf(own.tint ?? controlled.color))
    // La intensidad mezcla el efecto con la imagen sin él: cada número vuelve hacia el de reposo.
    const mix = Math.max(0, Math.min(1, amount))
    // El caleidoscopio, el póster y el tipo de partícula no admiten mitad y mitad: o están o no.
    const faded = Object.fromEntries(
      (Object.entries(full) as [ParamName, number][]).map(([name, value]) => [
        name,
        FIXED.includes(name) ? value : STEPPED.includes(name) ? (mix > 0 ? value : REST[name]) : REST[name] + (value - REST[name]) * mix,
      ]),
    )
    return pack(tuned(faded as Params, {}))
  }
  const params = byId.get(id)?.at(time * (own.speed ?? 1), Math.max(0, Math.min(1, amount))) ?? {}
  const made = own.tune || own.tint ? tuned(params, own) : params
  // Con pocos decimales ocupan menos y las dos partes parten de lo mismo.
  return pack(own.zone ? zoned(made, own.zone, Math.max(0, Math.min(1, amount))) : made)
}

/** Solos no cambian nada: solo acompañan a otro número. */
const IDLE: ParamName[] = ['seed', 'time', 'bands', 'waves', 'phase', 'cx', 'cy', 'edge', 'leakX', 'leakY', 'leakR', 'leakG', 'leakB', 'dangle', 'mkind', 'mx', 'my', 'mangle', 'msize', 'msoft', 'minvert', 'persp', 'cylturn', 'sphturn', 'm0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'ripf', 'ripph', 'vbands', 'flutes', 'flutep', 'flutedir']

/** Los que no se mezclan con la intensidad: dicen qué hacer o dónde, no cuánto. */
const FIXED: ParamName[] = [...IDLE, 'mon']
const STEPPED: ParamName[] = ['kaleido', 'poster', 'particles']

/** Con estos números la imagen no cambia: ese cuadro se puede saltar. */
export const isStill = (params: number[]) =>
  PARAMS.every((name, i) => IDLE.includes(name) || Math.abs(params[i] - REST[name]) < 1e-6)
