/**
 * «Atención» (DgiCZtVyj1s): ensayo visual sobre la economía de la atención. Palabras que se enfocan, un índice editorial
 * que se monta, una subasta de la atención con fotos de producto, una web de anuncios sobre una aurora, un coche visto
 * desde arriba, un contador del día y la cita final. 16:9 a 60 cuadros, recreado cuadro a cuadro (ver atencion/).
 */
import { reel } from './lib.mjs'
import { escenas1a3 } from './atencion/escenas1a3.mjs'
import { escena4, bordeOscuro } from './atencion/escena4.mjs'
import { fondoSubasta, subasta } from './atencion/escena5y6.mjs'
import { anuncios } from './atencion/escena7.mjs'
import { cocheEscena } from './atencion/escena8.mjs'
import { contador } from './atencion/escena10.mjs'
import { intencion } from './atencion/escena11.mjs'
import { cita12 } from './atencion/escena12.mjs'

const R = reel({
  codigo: 'DgiCZtVyj1s',
  nombre: 'Atención',
  nota: 'Ensayo de motion editorial: palabras que se enfocan, índice que se monta, subasta de la atención, web de anuncios, contador y cita final.',
  poster: 3.6,
  formato: '16:9',
  fps: 60,
  original: 'Atención',
})

// El negro de debajo de todo.
R.capa({ tipo: 'forma', nombre: 'Fondo: negro', forma: 'rect', ancho: 2, alto: 1.2, x: 0.5, y: 0.5, color: '#000000', en: 0, hasta: Math.round(R.total * 100) / 100 })
escenas1a3(R)
// El fondo de la subasta va antes que el índice: el índice todavía se ve encima al cambiar de escena.
fondoSubasta(R)
escena4(R)
subasta(R)
anuncios(R)
cocheEscena(R)
contador(R)
intencion(R)
cita12(R)
// Encima de todo.
bordeOscuro(R)

R.listo()
