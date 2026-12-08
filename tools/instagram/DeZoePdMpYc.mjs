/**
 * «ElevenAgents Architect» (DeZoePdMpYc): el anuncio de ElevenLabs, 16:9 a 30 cuadros. Las barras del logotipo, «Your
 * agents», ventanas de tinta fluida, el logotipo sobre una rejilla redondeada, la caja de chat, paneles de interfaz y el
 * cierre con la marca. Recreado escena a escena (ver eleven/).
 */
import { reel } from './lib.mjs'
import { interfaz } from './ui.mjs'
import { escena1 } from './eleven/escena1.mjs'
import { escena2 } from './eleven/escena2.mjs'
import { escena4, escena5 } from './eleven/escena4.mjs'
import { escenas6a9 } from './eleven/escena6.mjs'
import { escenas10a13 } from './eleven/escena10.mjs'
import { escenas14y15 } from './eleven/escena14.mjs'
import { escenas16a19 } from './eleven/escena16.mjs'
import { escenas20a24 } from './eleven/escena20.mjs'

const R = reel({
  codigo: 'DeZoePdMpYc',
  nombre: 'ElevenAgents Architect',
  nota: 'Anuncio de producto con tinta fluida, logotipo que se escribe, caja de chat con zoom, paneles de interfaz y cierre con la marca.',
  poster: 6,
  formato: '16:9',
  fps: 30,
  original: 'ElevenAgents Architect',
})
const ui = interfaz(R, { estela: false })

escena1(R, ui)
escena2(R, ui)
escena4(R, ui)
escena5(R, ui)
escenas6a9(R, ui)
escenas10a13(R, ui)
escenas14y15(R, ui)
escenas16a19(R, ui)
escenas20a24(R, ui)

R.listo()