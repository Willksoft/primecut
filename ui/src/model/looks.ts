/** Acabados y letras de los textos de motion: se combinan con cualquier animación. */
export const LOOKS: [id: string, name: string][] = [
  ['', 'Limpio'], ['contorno', 'Contorno'], ['sombra3d', 'Sombra 3D'], ['neon', 'Neón'], ['degradado', 'Degradado'], ['caja', 'Con caja'], ['hueco', 'Solo borde'],
]

export const FACES: [id: string, name: string, family: string][] = [
  ['', 'DM Sans', '"DM Sans Variable", "DM Sans", "Segoe UI", sans-serif'],
  ['impact', 'Impact', 'Impact, "Arial Narrow", sans-serif'],
  ['condensed', 'Condensada', 'Bahnschrift, "Arial Narrow", sans-serif'],
  ['black', 'Arial Black', '"Arial Black", Arial, sans-serif'],
  ['georgia', 'Georgia', 'Georgia, serif'],
  ['franklin', 'Franklin', '"Franklin Gothic Medium", Arial, sans-serif'],
  ['trebuchet', 'Trebuchet', '"Trebuchet MS", "Segoe UI", sans-serif'],
  ['consolas', 'Consolas', 'Consolas, "Courier New", monospace'],
  ['script', 'Manuscrita', '"Segoe Print", "Ink Free", cursive'],
]

export const familyOf = (face: string | undefined) => (FACES.find(([id]) => id === (face ?? '')) ?? FACES[0])[2]
