/**
 * Los degradados de las referencias: luces suaves sobre una forma, quietas o moviéndose despacio.
 * Valen como material (textos y formas) y como fondo. Colores: principal, segundo y base.
 */
export interface Gradient {
  id: string
  name: string
  colors: [main: string, second: string, base: string]
}

const g = (id: string, name: string, main: string, second: string, base: string): Gradient => ({ id, name, colors: [main, second, base] })

/** El orden es el número que entiende el dibujo (media/material.ts): los nuevos van al final. */
export const GRADIENTS: Gradient[] = [
  g('brasa', 'Brasa', '#f5240c', '#ff8a3c', '#140410'),
  g('lima-iris', 'Lima e iris', '#c6ee10', '#7b34ff', '#f2f230'),
  g('esmeralda', 'Esmeralda', '#59ec80', '#1d5a2c', '#041606'),
  g('petalos', 'Pétalos', '#58d4f6', '#f25fd0', '#031505'),
  g('orquidea', 'Orquídea', '#f08be0', '#6c2492', '#170418'),
  g('saturno', 'Saturno', '#36a8ff', '#ff3b08', '#0a1a10'),
  g('oleaje', 'Oleaje', '#ff34e0', '#ff7a30', '#041405'),
  g('franja-lima', 'Franja lima', '#52e807', '#167a00', '#000000'),
  g('amanecer-rosa', 'Amanecer rosa', '#ff0880', '#fdf2ff', '#4f55ff'),
  g('crepusculo', 'Crepúsculo', '#ff72f4', '#4c52b8', '#030806'),
  g('capsula', 'Cápsula de luz', '#8fd8ff', '#2f3be0', '#101a4a'),
  g('diamante', 'Diamante', '#ff2a72', '#c00838', '#06140a'),
  g('pico-violeta', 'Pico violeta', '#ffffff', '#4a26ff', '#101012'),
  g('horizonte', 'Horizonte naranja', '#ffeeb4', '#ff7646', '#161010'),
  g('aurora-rosa', 'Aurora rosa', '#ffa8ff', '#ff48f8', '#121014'),
  g('aurora-verde', 'Aurora verde', '#e8ffe0', '#4cf452', '#101210'),
  g('cupula-azul', 'Cúpula azul', '#c8fcff', '#2440ff', '#101014'),
]

/**
 * Los orbes de los proyectos: la esfera plateada de «Motor de voz», la veteada y la mate de «Agentes
 * de voz», la de luz del «Arquitecto» y la de abanico del «Asistente». El orden es su número en el dibujo.
 */
export const ORBS: Gradient[] = [
  g('orbe-plata', 'Orbe plateado', '#e9e9e9', '#7d7d7d', '#2c2c2c'),
  g('orbe-veteado', 'Orbe veteado', '#1a86ea', '#c9cf3c', '#06304f'),
  g('orbe-mate', 'Orbe mate', '#37a6c8', '#ffffff', '#0c1a20'),
  g('orbe-luz', 'Orbe de luz', '#ff6a2a', '#f1d9e2', '#ffffff'),
  g('orbe-abanico', 'Orbe en abanico', '#39e8de', '#0b5c8c', '#041b45'),
]

export const orbIndex = (id: string | undefined) => Math.max(0, ORBS.findIndex((x) => x.id === id))

export const gradientIndex = (id: string | undefined) => Math.max(0, GRADIENTS.findIndex((x) => x.id === id))
export const gradientOf = (id: string | undefined) => GRADIENTS[gradientIndex(id)]
