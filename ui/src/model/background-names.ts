import { GRADIENTS } from './gradients.ts'

/** Los fondos de media/backgrounds2.ts y backgrounds3.ts: [fondo, nombre, colores con los que entra]. */
export const BACKGROUND2_NAMES: [kind: string, name: string, colors: string[]][] = [
  // Degradados de luz: quietos con la velocidad a 0, o moviéndose despacio.
  ...GRADIENTS.map((x): [string, string, string[]] => [`bg-g-${x.id}`, x.name, [x.colors[2], x.colors[0], x.colors[1]]]),
  // Los de «Luz y cristal».
  ['bg-liquidblue', 'Líquido azul', ['#05044a', '#1a2ae0', '#3a4fe8', '#8a5cf0']],
  ['bg-tealglow', 'Focos verde azulado', ['#020c12', '#00678a', '#00c4ff', '#033a4c']],
  ['bg-beams', 'Haces en diagonal', ['#060606', '#0a0acc', '#000000', '#000000']],
  ['bg-horizon', 'Amanecer de luz', ['#010104', '#0a2a78', '#9ab8f0', '#000000']],
  ['bg-dotgrid', 'Claro con puntos', ['#f3f3f4', '#5a8cff', '#ff9a8a', '#ff7a6a']],
  ['bg-navyglow', 'Franja azul noche', ['#000002', '#07023a', '#12086a', '#000000']],
  ['bg-warmcool', 'Cálido y frío', ['#f6f1ec', '#ff6a2a', '#3f9a95', '#ffffff']],
  ['bg-flames', 'Llamas', ['#0a0606', '#b81404', '#ff6a00', '#ffe2a8']],
  ['bg-watercolor', 'Acuarela', ['#9aa0f4', '#6a68f0', '#d8dcff', '#8ec8ff']],
  ['bg-gridlines', 'Retícula que se desliza', ['#111214', '#8a8f98', '#8a8f98', '#8a8f98']],
  ['bg-bloom', 'Resplandor en los bordes', ['#f4efe9', '#ff6aa8', '#8f9cff', '#8f9cff']],
  ['bg-squircles', 'Trama redondeada', ['#f3f0ef', '#6a6870', '#6a6870', '#6a6870']],
  ['bg-silk', 'Seda desenfocada', ['#c9c3cd', '#8f2553', '#3b1030', '#8ea6c4']],
  ['bg-grainshadow', 'Grano con sombras', ['#4a4a4a', '#8a8a8a', '#111111', '#111111']],
  ['bg-mountains', 'Cordilleras', ['#1b1e4a', '#e8825f', '#2a1c3f', '#ffd9a0']],
  ['bg-city', 'Ciudad de noche', ['#05060f', '#2b1a4d', '#101225', '#ffcf6b']],
  ['bg-memphis', 'Figuras ochenteras', ['#fdf3e7', '#ff5d8f', '#2ec4b6', '#5b4bd6']],
  ['bg-ribbonflow', 'Cintas que ondean', ['#12092b', '#ff4d8d', '#ffb03a', '#3ad1ff']],
  ['bg-galaxy', 'Galaxia', ['#02020a', '#4b2cff', '#7fd0ff', '#ff9ad5']],
  ['bg-embers', 'Brasas', ['#0a0303', '#2a0a04', '#ff5a14', '#ffd36b']],
  ['bg-lava', 'Lámpara de lava', ['#1a0530', '#ff3d81', '#ff8a3d', '#b44bff']],
  ['bg-isocubes', 'Cubos isométricos', ['#0f1226', '#8fa2ff', '#3f4fb8', '#252d6e']],
  ['bg-caustics', 'Fondo de piscina', ['#02243a', '#0f8fb0', '#8ff0ff', '#d6fff4']],
  ['bg-speedlines', 'Velocidad', ['#04040c', '#3b3bff', '#6ee7ff', '#ff6ad5']],
  ['bg-theater', 'Telón de teatro', ['#120204', '#a3121f', '#3d0309', '#ffd9a0']],
  ['bg-clouds', 'Nubes', ['#4aa3ff', '#bfe3ff', '#ffffff', '#fff3b8']],
  ['bg-circuit', 'Circuito', ['#041014', '#2ee6b8', '#7dffe0', '#38b6ff']],
  ['bg-papercut', 'Papel en capas', ['#fbe3c8', '#f4a259', '#bc4b51', '#5b2a4e']],
]
