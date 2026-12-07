/**
 * «Having an idea» (DgkliPZBSxq): una frase que sube palabra a palabra, una flor negra que se abre en el túnel de una
 * flor de luz, «is ✿ easy», un signo de interrogación de cristal, una frase que se escribe, un logotipo con su nombre y
 * una caja de instrucciones. 9:16 a 60 cuadros, recreado cuadro a cuadro (ver idea/).
 */
import { reel } from './lib.mjs'
import { escenas1y2 } from './idea/escenas1y2.mjs'
import { escena3 } from './idea/escena3.mjs'

const R = reel({
  codigo: 'DgkliPZBSxq',
  nombre: 'Having an idea',
  nota: 'Frase que sube palabra a palabra, flor negra que se abre en un túnel de flores de luz, signo de cristal, texto que se escribe y logotipo.',
  poster: 1,
  fps: 60,
  original: 'Having an idea',
})

escenas1y2(R)
escena3(R)

R.listo()
