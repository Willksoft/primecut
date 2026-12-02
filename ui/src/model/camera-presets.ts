/**
 * Cámaras hechas: tipos (un nodo o dos), lentes, movimientos y profundidad de campo. Cada una es una
 * receta que cambia una cámara ya puesta o da la de una nueva; los movimientos dejan fotogramas clave
 * normales, que se editan después como cualquier otro (ver props.ts y channels.ts).
 *
 * Los valores van como en el resto de la aplicación: x e y en fracciones del cuadro, acercarse (z) y
 * el objetivo en alturas del cuadro, giros en grados y el enfoque como con la lente estándar
 * (3 = el plano de profundidad 0). Mira solid3d.ts.
 */
import type { Channel, Channels } from './channels.ts'
import type { KeyEase } from './keyframes.ts'
import { viewDistance } from './solid3d.ts'
import { ADJUSTMENT } from './fx.ts'
import { newClip, type Clip, type Look } from './timeline.ts'

export type CameraGroup = 'Tipos' | 'Lentes' | 'Movimientos' | 'Profundidad de campo'

export interface CameraPreset {
  id: string
  name: string
  group: CameraGroup
  /** Para qué sirve, en una frase. */
  hint: string
  /** Un movimiento dura unos segundos; lo demás vale para todo el proyecto. */
  moves: boolean
  /** Cambia una cámara: `aspect` es el ancho entre el alto del cuadro. */
  apply: (clip: Clip, aspect: number) => Clip
}

/** Lo que dura un movimiento al ponerlo sin más (segundos). */
export const MOVE_SECONDS = 4

const round = (v: number) => Math.round(v * 1e5) / 1e5
const seconds = (clip: Clip) => Math.max(0.1, clip.to - clip.from)

type Keys = [at: number, value: number][]

/** Cambia valores fijos de la cámara; `undefined` deja el valor de siempre. */
function setLook(clip: Clip, fields: { [K in keyof Look]?: Look[K] | undefined }): Clip {
  const look: Record<string, unknown> = { ...clip.look }
  for (const [name, value] of Object.entries(fields)) {
    if (value === undefined) delete look[name]
    else look[name] = value
  }
  return { ...clip, look: Object.keys(look).length ? (look as Look) : undefined }
}

/**
 * Pone la pista de esas propiedades: `[0..1, valor]` repartido sobre lo que dura la cámara; `null` la quita.
 * Quien tuviera pista y ahora se fija en un valor la pierde: por eso `fixed` también las limpia.
 */
function setTracks(clip: Clip, tracks: Partial<Record<Channel, Keys | null>>, ease: KeyEase = 'smooth'): Clip {
  const channels: Channels = { ...clip.channels }
  const total = seconds(clip)
  for (const [name, keys] of Object.entries(tracks) as [Channel, Keys | null][]) {
    if (!keys) delete channels[name]
    else channels[name] = { keys: keys.map(([at, value]): [number, number] => [round(clip.from + at * total), round(value)]), ease }
  }
  return { ...clip, channels: Object.keys(channels).length ? channels : undefined }
}

const without = (clip: Clip, ...names: Channel[]) => setTracks(clip, Object.fromEntries(names.map((n) => [n, null])))

/** Un movimiento entre dos valores, con arranque y frenada suaves. */
const slide = (from: number, to: number): Keys => [[0, from], [1, to]]

/** Una pista muestreada con una forma de ir y venir: lineal entre muestras, que ya llevan el ritmo. */
function sampled(count: number, at: (u: number) => number, shape: (u: number) => number = (u) => u): Keys {
  return Array.from({ length: count + 1 }, (_, i) => [i / count, at(shape(i / count))])
}
const smoothstep = (u: number) => u * u * (3 - 2 * u)

/** Números al azar que siempre salen iguales para la misma semilla. */
function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Un temblor suave: cada muestra se parece a la anterior; de -amplitud a +amplitud. */
function shaking(clip: Clip, amplitude: number, seed: number): Keys {
  const total = seconds(clip)
  const count = Math.max(2, Math.min(600, Math.round(total / 0.1)))
  const random = seeded(seed)
  let value = 0
  return Array.from({ length: count + 1 }, (_, i): [number, number] => {
    value = value * 0.55 + (random() * 2 - 1) * 0.45
    return [i / count, value * amplitude * 1.6]
  })
}

const lens = (mm: number, name: string, hint: string): CameraPreset => ({
  id: `${mm}mm`,
  name: `${name} ${mm} mm`,
  group: 'Lentes',
  hint,
  moves: false,
  apply: (clip) => without(setLook(clip, { lens: mm === 50 ? undefined : mm }), 'lens'),
})

const field = (id: string, name: string, hint: string, aperture: number, focus: number): CameraPreset => ({
  id,
  name,
  group: 'Profundidad de campo',
  hint,
  moves: false,
  apply: (clip) => without(setLook(clip, { aperture: aperture || undefined, focus: focus === 3 ? undefined : focus }), 'aperture', 'focus'),
})

const move = (id: string, name: string, hint: string, build: (clip: Clip, aspect: number) => Clip): CameraPreset => ({ id, name, group: 'Movimientos', hint, moves: true, apply: build })

/** Se desliza sin girar (la de un nodo): lo suyo es mover la cámara sin que mire a otro sitio. */
const sliding = (clip: Clip) => setLook(clip, { nodes: undefined })
/** Mira siempre al centro de la escena mientras se mueve. */
const watching = (clip: Clip) => setLook(clip, { nodes: 2, goalX: undefined, goalY: undefined, goalZ: undefined })

const orbit = (id: string, name: string, hint: string, sign: 1 | -1): CameraPreset =>
  move(id, name, hint, (clip, aspect) => {
    const d = viewDistance(clip.look?.lens ?? 50)
    const angle = (u: number) => ((-35 + 70 * (sign === 1 ? u : 1 - u)) * Math.PI) / 180
    const made = watching(clip)
    return setTracks(
      made,
      {
        x: sampled(16, (u) => (d * Math.sin(angle(u))) / aspect, smoothstep),
        z: sampled(16, (u) => d * (1 - Math.cos(angle(u))), smoothstep),
        goalX: null,
        goalY: null,
        goalZ: null,
      },
      'linear',
    )
  })

const shake = (id: string, name: string, hint: string, strength: number, seed: number): CameraPreset =>
  move(id, name, hint, (clip) => {
    const aimed = clip.look?.nodes === 2
    // Con un nodo tiembla lo que mira; con dos, el punto al que mira.
    return setTracks(
      clip,
      aimed
        ? { goalX: shaking(clip, 0.012 * strength, seed), goalY: shaking(clip, 0.012 * strength, seed + 1), x: shaking(clip, 0.004 * strength, seed + 2), y: shaking(clip, 0.004 * strength, seed + 3) }
        : { rotY: shaking(clip, 0.35 * strength, seed), rotX: shaking(clip, 0.35 * strength, seed + 1), x: shaking(clip, 0.004 * strength, seed + 2), y: shaking(clip, 0.004 * strength, seed + 3) },
      'linear',
    )
  })

const rack = (id: string, name: string, hint: string, from: number, to: number): CameraPreset =>
  move(id, name, hint, (clip) =>
    // Se queda un rato en cada sitio y pasa de uno a otro por el medio.
    setTracks(setLook(clip, { aperture: 5 }), { aperture: null, focus: [[0, from], [0.3, from], [0.7, to], [1, to]] }),
  )

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'un-nodo',
    name: 'Cámara de un nodo',
    group: 'Tipos',
    hint: 'Se coloca y se le dice hacia dónde mira (inclinación y giro).',
    moves: false,
    apply: (clip) => setLook(clip, { nodes: undefined }),
  },
  {
    id: 'dos-nodos',
    name: 'Cámara de dos nodos',
    group: 'Tipos',
    hint: 'Mira siempre a un punto de interés (el objetivo): al moverla, gira sola hacia él.',
    moves: false,
    apply: (clip) => setLook(clip, { nodes: 2 }),
  },

  lens(24, 'Gran angular', 'Abarca mucho y exagera la perspectiva: lo cercano crece y lo lejano se aleja.'),
  lens(35, 'Angular', 'Un poco más abierta que la normal: buena para escenas amplias.'),
  lens(50, 'Estándar', 'La de siempre: así se veían las capas 3D antes de que hubiera lentes.'),
  lens(85, 'Retrato', 'Aplana un poco la perspectiva: queda bien con una sola cosa en primer plano.'),
  lens(135, 'Teleobjetivo', 'Casi sin perspectiva: las capas lejanas se ven casi tan grandes como las cercanas.'),

  move('dolly-acercar', 'Dolly: acercarse', 'La cámara avanza hacia la escena: lo cercano crece más que lo lejano.', (clip) => setTracks(sliding(clip), { z: slide(0, 1.2) })),
  move('dolly-alejar', 'Dolly: alejarse', 'La cámara retrocede: se ve más de la escena.', (clip) => setTracks(sliding(clip), { z: slide(0, -1.2) })),
  move('travelling-derecha', 'Travelling a la derecha', 'La cámara se desliza a la derecha sin girar: las capas más cercanas pasan más deprisa (paralaje).', (clip) =>
    setTracks(sliding(clip), { x: slide(-0.25, 0.25) }),
  ),
  move('travelling-izquierda', 'Travelling a la izquierda', 'La cámara se desliza a la izquierda sin girar.', (clip) => setTracks(sliding(clip), { x: slide(0.25, -0.25) })),
  orbit('orbita-derecha', 'Órbita a la derecha', 'Da la vuelta alrededor de la escena mirándola siempre (cámara de dos nodos).', 1),
  orbit('orbita-izquierda', 'Órbita a la izquierda', 'Da la vuelta alrededor de la escena, hacia el otro lado.', -1),
  move('grua-arriba', 'Grúa hacia arriba', 'Sube mirando siempre a la escena (cámara de dos nodos).', (clip) => setTracks(watching(clip), { y: slide(0.15, -0.3), goalX: null, goalY: null, goalZ: null })),
  move('grua-abajo', 'Grúa hacia abajo', 'Baja mirando siempre a la escena (cámara de dos nodos).', (clip) => setTracks(watching(clip), { y: slide(-0.15, 0.3), goalX: null, goalY: null, goalZ: null })),
  move('vertigo-clasico', 'Vértigo: el fondo se acerca', 'La lente se cierra de 24 a 135 mm: lo del centro no cambia de tamaño y el fondo se estira hacia ti (dolly zoom). Necesita capas a distintas profundidades.', (clip) =>
    setTracks(setLook(clip, { lens: undefined }), { lens: slide(24, 135) }),
  ),
  move('vertigo-inverso', 'Vértigo: el fondo se aleja', 'La lente se abre de 135 a 24 mm: lo del centro se queda y el fondo se encoge (dolly zoom al revés).', (clip) =>
    setTracks(setLook(clip, { lens: undefined }), { lens: slide(135, 24) }),
  ),
  // Los de «Agente inmobiliaria» (RealtorVideo): los planos que van acercándose a quien camina o habla.
  move('empuje-final', 'Empuje final: arranca despacio y se lanza', 'Casi quieta al principio y, al final, avanza deprisa hacia ella: el empuje que cierra un plano.', (clip) =>
    setTracks(sliding(clip), { z: [[0, 0], [0.55, 0.15], [1, 1.6]] }),
  ),
  move('empuje-paneo', 'Empuje con paneo suave', 'Avanza despacio mientras gira unos grados hacia un lado: sigue a quien camina hacia la cámara.', (clip) =>
    setTracks(sliding(clip), { z: slide(0, 0.7), rotY: slide(-4, 4) }),
  ),
  move('retroceso-lento', 'Retroceso lento con mano suave', 'La cámara se aleja despacio con un ligero temblor, como quien graba andando hacia atrás.', (clip) =>
    setTracks(sliding(clip), { z: slide(0, -0.6), x: sampled(8, (u) => 0.006 * Math.sin(u * 17), (u) => u), y: sampled(8, (u) => 0.005 * Math.sin(u * 23 + 1), (u) => u) }),
  ),
  shake('mano-suave', 'Cámara en mano: suave', 'Un temblor ligero, como de quien graba sin trípode.', 1, 7),
  shake('mano-nerviosa', 'Cámara en mano: nerviosa', 'Un temblor más marcado, para escenas de tensión.', 2.4, 19),
  rack('rack-cerca-a-lejos', 'Rack focus: de cerca a lejos', 'El foco pasa de lo cercano a lo lejano; lo demás se desenfoca.', 1.5, 6),
  rack('rack-lejos-a-cerca', 'Rack focus: de lejos a cerca', 'El foco pasa de lo lejano a lo cercano.', 6, 1.5),
  move('paneo-derecha', 'Paneo a la derecha', 'La cámara gira hacia la derecha sin moverse de su sitio.', (clip) => setTracks(sliding(clip), { rotY: slide(-9, 9) })),
  move('paneo-izquierda', 'Paneo a la izquierda', 'La cámara gira hacia la izquierda sin moverse de su sitio.', (clip) => setTracks(sliding(clip), { rotY: slide(9, -9) })),
  move('inclinar-arriba', 'Inclinación hacia arriba', 'La cámara mira cada vez más arriba.', (clip) => setTracks(sliding(clip), { rotX: slide(-6, 6) })),
  move('inclinar-abajo', 'Inclinación hacia abajo', 'La cámara mira cada vez más abajo.', (clip) => setTracks(sliding(clip), { rotX: slide(6, -6) })),

  field('retrato', 'Retrato: fondo muy desenfocado', 'Solo lo que está en el plano principal se ve nítido; lo cercano y lo lejano se desenfoca mucho.', 6, 3),
  field('fondo-suave', 'Fondo suave', 'Un desenfoque ligero de lo que no está en el plano principal.', 3, 3),
  field('macro', 'Macro: foco muy cercano', 'Foco en lo más cercano a la cámara y muy poca zona nítida.', 10, 1.8),
  field('todo-nitido', 'Todo nítido', 'Sin desenfoque de campo: todo se ve nítido, esté a la distancia que esté.', 0, 3),
]

export const cameraPreset = (id: string): CameraPreset | undefined => CAMERA_PRESETS.find((p) => p.id === id)

/** Las propiedades que un movimiento puede tocar: quitarlas deja la cámara quieta. */
export const MOVING: Channel[] = ['x', 'y', 'z', 'rotX', 'rotY', 'goalX', 'goalY', 'goalZ', 'lens', 'focus', 'aperture']

/** La cámara quieta: sin ninguna pista, con lo que tenga fijo. */
export function still(clip: Clip): Clip {
  return without(clip, ...MOVING)
}

/** Una cámara nueva, apagada o encendida, de esos segundos, con la receta puesta. */
export function newCamera(name: string, length: number, preset?: CameraPreset, aspect = 16 / 9): Clip {
  const blank: Clip = { ...newClip(ADJUSTMENT, 3600), from: 0, to: length, cam: true, name }
  return preset ? preset.apply(blank, aspect) : blank
}
