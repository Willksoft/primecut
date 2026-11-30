/**
 * Muchas transiciones más, hechas con los mismos números que las de ktrans.ts: las
 * dibujan igual la vista previa y el motor. El que entra va encima del que sale.
 */
import type { Params } from './animfx.ts'
import type { Entry } from './fx.ts'

export interface Own extends Entry {
  at: (p: number) => { a: Params; b: Params }
}

const own = (group: string, id: string, name: string, at: Own['at']): Own => ({ group, id: `k-${id}`, name, at })

const TURN = Math.PI * 2
const ease = (p: number) => p * p * (3 - 2 * p)
const hump = (p: number) => Math.sin(p * Math.PI)
const late = (p: number) => (p < 0.5 ? 0 : 1)
const cross = (p: number) => Math.max(0, Math.min(1, (p - 0.35) / 0.3))
/** Se pasa un poco y vuelve. */
const back = (p: number) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2
const elastic = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : 2 ** (-8 * p) * Math.sin((p * 8 - 0.75) * (TURN / 3)) + 1)
/** Sube hasta la mitad (para el que sale) y baja desde ella (para el que entra). */
const rise = (p: number) => Math.min(1, p * 2)
const fall = (p: number) => Math.min(1, (1 - p) * 2)
/** Los dos con lo mismo; el cambio se hace a la mitad. */
const both = (make: (k: number, p: number) => Params) => (p: number) => ({ a: make(rise(p), p), b: { ...make(fall(p), p), alpha: late(p) } })
/** Los dos con lo mismo, cruzándose suave. */
const mixed = (make: (k: number, p: number) => Params) => (p: number) => ({ a: make(hump(p), p), b: { ...make(hump(p), p), alpha: cross(p) } })

/** Hacia dónde se mueve la imagen. */
const SIDES: [id: string, x: number, y: number, arrow: string][] = [
  ['l', -1, 0, '←'], ['r', 1, 0, '→'], ['u', 0, -1, '↑'], ['d', 0, 1, '↓'],
]
const DIAGONALS: [string, number, number, string][] = [
  ['ul', -1, -1, '↖'], ['ur', 1, -1, '↗'], ['dl', -1, 1, '↙'], ['dr', 1, 1, '↘'],
]
const CORNERS: [id: string, cx: number, cy: number, arrow: string][] = [
  ['tl', 0, 0, '↖'], ['tr', 1, 0, '↗'], ['bl', 0, 1, '↙'], ['br', 1, 1, '↘'],
]
const LIGHTS: [id: string, name: string, r: number, g: number, b: number][] = [
  ['red', 'roja', 1, 0.15, 0.1], ['orange', 'naranja', 1, 0.5, 0.1], ['gold', 'dorada', 1, 0.82, 0.35], ['green', 'verde', 0.25, 1, 0.4],
  ['cyan', 'cian', 0.2, 0.95, 1], ['blue', 'azul', 0.2, 0.4, 1], ['violet', 'violeta', 0.6, 0.25, 1], ['pink', 'rosa', 1, 0.3, 0.7],
]

export const MORE: Own[] = [
  ...[...SIDES, ...DIAGONALS].map(([id, x, y, arrow]) =>
    own('Deslizar con rebote', `bounce${id}`, `Rebote ${arrow}`, (p) => ({ a: {}, b: { dx: -x * (1 - back(p)), dy: -y * (1 - back(p)), edge: 1 } })),
  ),
  ...[...SIDES, ...DIAGONALS].map(([id, x, y, arrow]) =>
    own('Elástico', `elastic${id}`, `Elástico ${arrow}`, (p) => ({ a: {}, b: { dx: -x * (1 - elastic(p)), dy: -y * (1 - elastic(p)), edge: 1 } })),
  ),
  ...SIDES.map(([id, x, y, arrow]) =>
    own('Empujar', `pushzoom${id}`, `Empujar y alejar ${arrow}`, (p) => {
      const k = ease(p)
      const zoom = 1 - 0.35 * hump(p)
      return { a: { dx: x * k, dy: y * k, zoom, edge: 1 }, b: { dx: x * (k - 1), dy: y * (k - 1), zoom, edge: 1 } }
    }),
  ),
  ...SIDES.map(([id, x, y, arrow]) =>
    own('Empujar', `pushspin${id}`, `Empujar girando ${arrow}`, (p) => {
      const k = ease(p)
      return { a: { dx: x * k, dy: y * k, angle: 0.5 * k * (x || y), edge: 1 }, b: { dx: x * (k - 1), dy: y * (k - 1), angle: 0.5 * (k - 1) * (x || y), edge: 1 } }
    }),
  ),
  ...DIAGONALS.map(([id, x, y, arrow]) =>
    own('Latigazo', `whip${id}`, `Latigazo ${arrow}`, (p) => {
      const k = ease(p)
      const blur = 0.045 * hump(p)
      return { a: { dx: x * k, dy: y * k, blur, edge: 1 }, b: { dx: x * (k - 1), dy: y * (k - 1), blur, edge: 1 } }
    }),
  ),
  ...SIDES.map(([id, x, y, arrow]) =>
    own('Desenfoque', `drift${id}`, `Barrido borroso ${arrow}`, (p) => ({
      a: { dx: x * 0.35 * ease(p), dy: y * 0.35 * ease(p), blur: 0.06 * hump(p) },
      b: { dx: x * -0.35 * (1 - ease(p)), dy: y * -0.35 * (1 - ease(p)), blur: 0.06 * hump(p), alpha: cross(p) },
    })),
  ),
  ...CORNERS.map(([id, cx, cy, arrow]) =>
    own('Esquinas', `cornerin${id}`, `Zoom a la esquina ${arrow}`, (p) => ({
      a: { zoom: 1 + 2.2 * ease(p), cx, cy, blur: 0.02 * hump(p) },
      b: { zoom: 1 + 2.2 * (1 - ease(p)), cx: 1 - cx, cy: 1 - cy, blur: 0.02 * hump(p), alpha: cross(p) },
    })),
  ),
  ...CORNERS.map(([id, cx, cy, arrow]) =>
    own('Esquinas', `grow${id}`, `Crece desde ${arrow}`, (p) => ({ a: {}, b: { zoom: 0.01 + 0.99 * ease(p), cx, cy, edge: 1 } })),
  ),
  ...CORNERS.map(([id, cx, cy, arrow], i) =>
    own('Esquinas', `hinge${id}`, `Bisagra ${arrow}`, (p) => ({ a: { dark: 0.45 * p }, b: { angle: (i === 1 || i === 2 ? -1 : 1) * 1.7 * (1 - back(p)), cx, cy, edge: 1 } })),
  ),
  ...SIDES.map(([id, x, y, arrow]) =>
    own('Desplegar', `unfold${id}`, `Desplegar ${arrow}`, (p) => ({
      a: { dark: 0.4 * p },
      b: { ...(x ? { sx: Math.max(0.002, ease(p)), cx: x < 0 ? 1 : 0 } : { sy: Math.max(0.002, ease(p)), cy: y < 0 ? 1 : 0 }), edge: 1 },
    })),
  ),
  ...LIGHTS.map(([id, name, r, g, b]) =>
    own('Luces', `light${id}`, `Luz ${name}`, both((k) => ({ leak: k, flash: 0.35 * k * k, leakX: 0.5, leakY: 0.5, leakR: r, leakG: g, leakB: b }))),
  ),
  ...SIDES.map(([id, x, y, arrow]) =>
    own('Luces', `lightsweep${id}`, `Barrido de luz ${arrow}`, (p) => {
      const light = { leak: hump(p), leakX: 0.5 + x * (p - 0.5) * 2.4, leakY: 0.5 + y * (p - 0.5) * 2.4, leakR: 1, leakG: 0.95, leakB: 0.8 }
      return { a: light, b: { ...light, alpha: cross(p) } }
    }),
  ),

  own('Novedades', 'n-dropspin', 'Cae girando', (p) => ({ a: { dark: 0.45 * p }, b: { dy: -1.25 * (1 - back(p)), angle: 0.9 * (1 - back(p)), edge: 1 } })),
  own('Novedades', 'n-shred', 'Se arma por tiras', (p) => ({ a: {}, b: { slice: 0.9 * (1 - ease(p)), bands: 30, seed: 4, alpha: Math.min(1, p * 2.2) } })),
  own('Novedades', 'n-breathe', 'Respira y entra', (p) => ({ a: { zoom: 1 - 0.12 * ease(p), blur: 0.03 * p, edge: 1 }, b: { zoom: 1.35 - 0.35 * ease(p), blur: 0.05 * (1 - ease(p)), alpha: cross(p) } })),
  own('Novedades', 'n-card3d', 'Carta que llega volando', (p) => ({ a: { dark: 0.5 * p, zoom: 1 - 0.2 * ease(p), edge: 1 }, b: { sx: Math.max(0.002, Math.abs(Math.cos((1 - ease(p)) * Math.PI * 1.5))), zoom: 0.15 + 0.85 * ease(p), dx: 0.7 * (1 - ease(p)), edge: 1, alpha: Math.min(1, p * 5) } })),
  own('Novedades', 'n-spring', 'Muelle desde abajo', (p) => ({ a: {}, b: { sy: Math.max(0.002, elastic(p)), cy: 1, edge: 1, alpha: Math.min(1, p * 6) } })),
  own('Novedades', 'n-slam', 'Portazo con sacudida', (p) => {
    const hit = Math.min(1, p / 0.45)
    const after = p < 0.45 ? 0 : (1 - p) / 0.55
    const jolt = { dx: Math.sin(p * 90) * 0.035 * after * after, dy: Math.cos(p * 75) * 0.03 * after * after }
    return { a: { ...jolt, dark: 0.3 * hit }, b: { dx: (1 - hit * hit * hit) + jolt.dx, dy: jolt.dy, edge: 1 } }
  }),
  own('Novedades', 'n-surf', 'La trae una ola', (p) => ({ a: { wave: 0.05 * hump(p), waves: 3, phase: p * 8 }, b: { dy: 1 - ease(p), wave: 0.14 * (1 - ease(p)), waves: 3, phase: p * 12, edge: 1 } })),
  own('Novedades', 'n-cross', 'Cruce en aspa', (p) => ({ a: { dx: -0.55 * ease(p), dy: 0.55 * ease(p), angle: -0.5 * ease(p), edge: 1 }, b: { dx: 1.05 * (1 - ease(p)), dy: -1.05 * (1 - ease(p)), angle: 0.5 * (1 - ease(p)), edge: 1 } })),
  own('Novedades', 'n-doublezoom', 'Dos golpes de zoom', (p) => {
    const step = p < 0.25 ? 0.45 * ease(p / 0.25) : p < 0.5 ? 0.45 : p < 0.75 ? 0.45 + 0.55 * ease((p - 0.5) / 0.25) : 1
    return { a: { zoom: 1 + 1.1 * step }, b: { zoom: 2.1 - 1.1 * step, alpha: p < 0.5 ? 0 : 1 } }
  }),
  own('Novedades', 'n-orbitlight', 'Luz que da la vuelta', (p) => {
    const light = { leak: hump(p), leakX: 0.5 + 0.55 * Math.cos(p * TURN), leakY: 0.5 + 0.55 * Math.sin(p * TURN), leakR: 1, leakG: 0.86, leakB: 0.55, flash: 0.4 * hump(p) ** 4 }
    return { a: light, b: { ...light, alpha: cross(p) } }
  }),
  own('Novedades', 'n-clap', 'Claqueta', both((k) => ({ bars: 0.5 * Math.min(1, k * 1.6), zoom: 1 + 0.18 * k, flash: k > 0.96 ? 0.6 : 0 }))),
  own('Novedades', 'n-neonpixel', 'Bloques de neón', both((k, p) => ({ pixel: 0.08 * k, hue: 2.6 * k, saturation: 1 + 1.4 * k, split: 0.02 * k, seed: Math.floor(p * 10 + 1e-4) }))),

  own('Color', 'huespin', 'Giro de color', mixed((k) => ({ hue: 3.2 * k, saturation: 1 + 0.8 * k }))),
  own('Color', 'invertflash', 'Fogonazo en negativo', both((k) => ({ invert: k }))),
  own('Color', 'graywave', 'Pierde el color', mixed((k) => ({ saturation: 1 - k, contrast: 1 + 0.3 * k }))),
  own('Color', 'overexpose', 'Sobreexposición', both((k) => ({ flash: k, contrast: 1 + k, saturation: 1 - 0.5 * k }))),
  own('Color', 'darkburn', 'Sombra dura', both((k) => ({ dark: k * 0.9, contrast: 1 + 1.2 * k }))),
  own('Color', 'solarize', 'Solarizado', mixed((k) => ({ invert: 0.75 * k, hue: 1.6 * k, contrast: 1 + 0.5 * k }))),

  own('Glitch', 'glitchwide', 'Cortes anchos', both((k, p) => ({ slice: 0.45 * k, bands: 6, seed: Math.floor(p * 12 + 1e-4) }))),
  own('Glitch', 'glitchfine', 'Cortes finos', both((k, p) => ({ slice: 0.2 * k, bands: 60, seed: Math.floor(p * 20 + 1e-4), split: 0.02 * k }))),
  own('Glitch', 'static', 'Interferencia', both((k, p) => ({ grain: k, scan: 0.8 * k, slice: 0.12 * k, bands: 30, seed: Math.floor(p * 18 + 1e-4), saturation: 1 - 0.7 * k }))),
  own('Glitch', 'vhsjump', 'Salto de VHS', both((k, p) => ({ split: 0.03 * k, scan: 0.7 * k, dy: 0.12 * k * Math.sin(p * 30), grain: 0.4 * k }))),
  own('Glitch', 'nosignal', 'Señal perdida', both((k, p) => ({ saturation: 1 - k, grain: k, slice: 0.35 * k, bands: 8, seed: Math.floor(p * 9 + 1e-4), dark: 0.3 * k }))),
  own('Glitch', 'ghost', 'Doble imagen', mixed((k) => ({ split: 0.09 * k, blur: 0.006 * k }))),
  own('Glitch', 'datamosh', 'Datos corruptos', both((k, p) => ({ pixel: 0.05 * k, slice: 0.3 * k, bands: 14, seed: Math.floor(p * 14 + 1e-4), hue: 1.4 * k }))),
  own('Glitch', 'blink', 'Parpadeo', (p) => ({ a: { dark: p > 0 && Math.floor(p * 12) % 2 ? 0.85 : 0 }, b: { alpha: p >= 1 ? 1 : p > 0.35 && Math.floor(p * 14) % 2 ? 1 : p > 0.7 ? 1 : 0 } })),

  own('Distorsión', 'wavebig', 'Olas grandes', mixed((k, p) => ({ wave: 0.18 * k, waves: 2, phase: p * 10 }))),
  own('Distorsión', 'wavefine', 'Vibración fina', mixed((k, p) => ({ wave: 0.04 * k, waves: 30, phase: p * 30 }))),
  own('Distorsión', 'liquid', 'Líquido', mixed((k, p) => ({ wave: 0.1 * k, waves: 5, phase: p * 9, blur: 0.02 * k, zoom: 1 + 0.15 * k }))),
  own('Distorsión', 'jelly', 'Gelatina', both((k, p) => ({ sx: 1 + 0.3 * k * Math.sin(p * 26), sy: 1 - 0.3 * k * Math.sin(p * 26) }))),
  own('Distorsión', 'shakev', 'Sacudida vertical', both((k, p) => ({ dy: 0.12 * k * Math.sin(p * 46), zoom: 1 + 0.25 * k, blur: 0.006 * k }))),
  own('Distorsión', 'shakeh', 'Sacudida lateral', both((k, p) => ({ dx: 0.14 * k * Math.sin(p * 46), zoom: 1 + 0.25 * k, blur: 0.006 * k }))),
  own('Distorsión', 'quake', 'Terremoto', both((k, p) => ({ dx: 0.07 * k * Math.sin(p * 55), dy: 0.07 * k * Math.cos(p * 43), angle: 0.09 * k * Math.sin(p * 31), zoom: 1 + 0.3 * k }))),

  own('Cine', 'shutter', 'Franjas que cierran', both((k) => ({ bars: 0.5 * k }))),
  own('Cine', 'iris', 'Se apaga por los bordes', both((k) => ({ vignette: Math.min(1, k * 1.6), dark: k * k }))),
  own('Cine', 'filmburn', 'Película quemada', both((k, p) => ({ grain: 0.7 * k, leak: k, leakX: 0.2 + p * 0.6, leakY: 0.35, leakR: 1, leakG: 0.4, leakB: 0.05, flash: 0.6 * k * k }))),
  own('Cine', 'grainfade', 'Fundido con grano', (p) => ({ a: { grain: hump(p) }, b: { grain: hump(p), alpha: ease(p) } })),
  own('Cine', 'crt', 'Líneas de televisor', both((k) => ({ scan: k, split: 0.015 * k, contrast: 1 + 0.4 * k }))),
  own('Cine', 'tvoff', 'Apagar la tele', (p) => ({
    a: { sy: Math.max(0.004, 1 - ease(rise(p))), flash: rise(p) ** 3, edge: 1 },
    b: { sy: Math.max(0.004, ease(Math.max(0, p * 2 - 1))), flash: fall(p) ** 3, edge: 1, alpha: late(p) },
  })),

  ...([
    ['psnow', 'Con nieve', 1, {}],
    ['prain', 'Con lluvia', 2, { dark: 0.3 }],
    ['psparkle', 'Con destellos', 3, { flash: 0.3 }],
    ['pconfetti', 'Con confeti', 4, {}],
  ] as [string, string, number, { dark?: number; flash?: number }][]).map(([id, name, kind, extra]) =>
    own('Partículas', id, name, (p) => {
      // Redondeado: en los extremos no queda ni una partícula.
      const d = Math.round(hump(p) * 1000) / 1000
      const side = { particles: d ? kind : 0, density: d, dark: (extra.dark ?? 0) * d, flash: (extra.flash ?? 0) * d }
      return { a: side, b: { ...side, alpha: cross(p) } }
    }),
  ),

  own('Píxeles', 'pixelzoom', 'Píxeles y zoom', mixed((k) => ({ pixel: 0.09 * k, zoom: 1 + 0.8 * k }))),
  own('Píxeles', 'pixelspin', 'Píxeles girando', mixed((k) => ({ pixel: 0.07 * k, angle: 0.6 * k, zoom: 1 + 0.4 * k }))),
  own('Píxeles', 'mosaicdrop', 'Mosaico que cae', (p) => ({ a: { pixel: 0.12 * ease(p), dy: ease(p), edge: 1 }, b: { pixel: 0.12 * (1 - ease(p)), dy: ease(p) - 1, edge: 1 } })),

  own('Giros', 'halfturn', 'Media vuelta', (p) => ({ a: { angle: Math.PI * ease(p) }, b: { angle: Math.PI * (ease(p) - 1), alpha: cross(p) } })),
  own('Giros', 'twist', 'Vuelta y zoom', (p) => ({ a: { angle: TURN * ease(p), zoom: 1 + 3 * ease(p), blur: 0.03 * hump(p) }, b: { angle: TURN * (ease(p) - 1), zoom: 1 + 3 * (1 - ease(p)), blur: 0.03 * hump(p), alpha: cross(p) } })),
  own('Giros', 'pendulum', 'Péndulo', (p) => ({ a: { dark: 0.4 * p }, b: { angle: 1.3 * Math.cos(p * Math.PI * 3.5) * (1 - p) ** 2, cy: 0, dy: -(1 - ease(Math.min(1, p * 2))), edge: 1 } })),
  own('Giros', 'coin', 'Moneda', (p) => ({
    a: { sx: Math.max(0.002, Math.abs(Math.cos(rise(p) * (Math.PI / 2)))), dy: -0.12 * hump(p), edge: 1 },
    b: { sx: Math.max(0.002, Math.abs(Math.sin(Math.max(0, p * 2 - 1) * (Math.PI / 2)))), dy: -0.12 * hump(p), edge: 1, alpha: late(p) },
  })),
  own('Giros', 'flipzoom', 'Voltear alejando', (p) => ({
    a: { sx: Math.max(0.002, Math.cos(rise(p) * (Math.PI / 2))), zoom: 1 - 0.4 * rise(p), edge: 1 },
    b: { sx: Math.max(0.002, Math.sin(Math.max(0, p * 2 - 1) * (Math.PI / 2))), zoom: 1 - 0.4 * fall(p), edge: 1, alpha: late(p) },
  })),
]
