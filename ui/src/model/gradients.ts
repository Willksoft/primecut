/**
 * Los degradados de las referencias: luces suaves sobre una forma, quietas o moviéndose despacio.
 * Valen como material (textos y formas) y como fondo. Colores: principal, segundo y base.
 */
export interface Gradient {
  id: string
  name: string
  colors: [main: string, second: string, base: string]
  /** El dibujo que usa (ver media/material.ts); sin decir, su posición en la lista. Los nuevos comparten dibujos con otros colores. */
  pattern?: number
}

const g = (id: string, name: string, main: string, second: string, base: string, pattern?: number): Gradient => ({ id, name, colors: [main, second, base], ...(pattern !== undefined ? { pattern } : {}) })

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

  // Luces suaves sobre negro, de la colección de degradados oscuros: cada dibujo con varios colores.
  g('oscuro-brillo-rosa', 'Brillo rosa y violeta', '#ff5fd2', '#6a2cff', '#07060f', 17),
  g('oscuro-brillo-naranja', 'Brillo naranja y rosa', '#ff9a3c', '#ff2e7e', '#0a0608', 17),
  g('oscuro-brillo-cian', 'Brillo cian y azul', '#35e6ff', '#2554ff', '#050912', 17),
  g('oscuro-brillo-verde', 'Brillo verde y turquesa', '#5bffb0', '#0a7a8c', '#04100d', 17),
  g('oscuro-brillo-dorado', 'Brillo dorado', '#ffd24a', '#ff6a2a', '#0c0804', 17),
  g('oscuro-brillo-rojo', 'Brillo rojo', '#ff4b4b', '#8a0f2e', '#0b0507', 17),
  g('oscuro-dos-luces-naranja', 'Dos luces naranja y violeta', '#ff7a3c', '#6a3cff', '#07060d', 18),
  g('oscuro-dos-luces-cian', 'Dos luces cian y rosa', '#2de2ff', '#ff3db8', '#06060c', 18),
  g('oscuro-dos-luces-verde', 'Dos luces verde y azul', '#3dff8a', '#2a5bff', '#050a0a', 18),
  g('oscuro-dos-luces-amarillo', 'Dos luces amarillo y magenta', '#ffe94a', '#d1239b', '#0a0608', 18),
  g('oscuro-ola-cian', 'Ola cian y violeta', '#38e8ff', '#7b3cff', '#050610', 19),
  g('oscuro-ola-rosa', 'Ola rosa y naranja', '#ff6ad5', '#ff8a3c', '#09050a', 19),
  g('oscuro-ola-verde', 'Ola verde y turquesa', '#6dffb6', '#1ab7c9', '#04100e', 19),
  g('oscuro-ola-azul', 'Ola azul y blanca', '#d9ecff', '#2a5bff', '#050812', 19),
  g('oscuro-esquina-rosa', 'Esquina rosa', '#ff5ac8', '#5a1fd6', '#07060d', 20),
  g('oscuro-esquina-naranja', 'Esquina naranja', '#ffb347', '#e8412a', '#0a0605', 20),
  g('oscuro-esquina-azul', 'Esquina azul', '#6aa8ff', '#2b2fd8', '#05060f', 20),
  g('oscuro-esquina-lima', 'Esquina lima', '#d6ff4a', '#1f9a52', '#060c06', 20),
  g('oscuro-nube-fucsia', 'Nube fucsia', '#ff3df2', '#7a3cff', '#07050e', 21),
  g('oscuro-nube-ambar', 'Nube ámbar', '#ffc14a', '#ff5a2a', '#0b0704', 21),
  g('oscuro-nube-oceano', 'Nube océano', '#37d6ff', '#1b4fff', '#04080f', 21),
  g('oscuro-arriba-violeta', 'Arriba violeta, abajo naranja', '#8a4dff', '#ff8a3c', '#07060b', 22),
  g('oscuro-arriba-cian', 'Arriba cian, abajo rosa', '#35e0ff', '#ff4fa8', '#050710', 22),
  g('oscuro-arriba-verde', 'Arriba verde, abajo azul', '#4dffa0', '#2a6bff', '#040a0c', 22),

  // «Gradients of the galaxy»: de un color arriba a otro abajo, con su color del medio.
  g('galaxia-fuego', 'Galaxia fuego y púrpura', '#fd4f50', '#990ea5', '#c62f7a', 23),
  g('galaxia-rosa-violeta', 'Galaxia rosa y violeta', '#e71b7b', '#8324fb', '#b520ab', 23),
  g('galaxia-magenta', 'Galaxia magenta', '#b501aa', '#fd37c8', '#d91cb9', 23),
  g('galaxia-coral', 'Galaxia coral y rosa', '#fc4d1d', '#f1356a', '#f6423f', 23),
  g('galaxia-atardecer', 'Galaxia atardecer', '#fd8b49', '#8a0ea2', '#de2473', 23),
  g('galaxia-rubi', 'Galaxia rubí', '#4d153c', '#b30f40', '#801240', 23),
  g('galaxia-fucsia-azul', 'Galaxia fucsia y azul', '#dc26b2', '#2a41d2', '#8333c2', 23),
  g('galaxia-limon-vino', 'Galaxia limón y vino', '#fef528', '#431b3e', '#b93b41', 23),
  g('galaxia-naranja-violeta', 'Galaxia naranja y violeta', '#ff5400', '#7b43fa', '#bd4b7d', 23),
  g('galaxia-rosa-turquesa', 'Galaxia rosa y turquesa', '#ff1bb8', '#0c9b8e', '#867fa3', 23),
  g('galaxia-verde-violeta', 'Galaxia verde y violeta', '#0c8f74', '#990ea5', '#4d5090', 23),
  g('galaxia-turquesa-morado', 'Galaxia turquesa y morado', '#00ccb4', '#9900fc', '#4d66d8', 23),
  g('galaxia-cielo', 'Galaxia cielo y azul', '#2aa9e9', '#005aff', '#1580f4', 23),
  g('galaxia-menta', 'Galaxia menta y azul', '#03c8a1', '#2235f1', '#1280a1', 23),
  g('galaxia-verde-rojo', 'Galaxia verde y rojo', '#0e9b6b', '#f1322d', '#7a674c', 23),
  g('galaxia-aqua', 'Galaxia aqua', '#0d6e6a', '#00fffb', '#06b7b4', 23),
  g('galaxia-arena', 'Galaxia arena y turquesa', '#cc7d6b', '#2dccb1', '#7ba48e', 23),
  g('galaxia-lima', 'Galaxia lima y turquesa', '#25dfc4', '#e4e518', '#7ee26e', 23),
  g('galaxia-verde-neon', 'Galaxia verde neón', '#00f7db', '#00d944', '#00e88c', 23),
  g('galaxia-verde-cielo', 'Galaxia verde y cielo', '#00f032', '#00a0ea', '#00c891', 23),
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
/** El número del dibujo de un degradado (el que entiende el sombreador): el suyo, o su posición. */
export const gradientDesign = (id: string | undefined) => GRADIENTS[gradientIndex(id)].pattern ?? gradientIndex(id)
export const gradientOf = (id: string | undefined) => GRADIENTS[gradientIndex(id)]
