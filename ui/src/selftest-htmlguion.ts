/**
 * «htmlguion»: una capa HTML con guion, pintada por el mismo camino que el visor y la exportación. Comprueba, por los
 * píxeles, que el guion va con el reloj del video (requestAnimationFrame, setTimeout), que las transiciones CSS, las
 * @keyframes y los lienzos salen en su instante, que volver atrás da el mismo cuadro y que el guion no ve la aplicación.
 * Sin internet: el guion va dentro del HTML.
 */
import { addGraphic } from './additions'
import { completo, dibujarHtml } from './media/htmllayer'
import { graphicTitle } from './model/graphics'
import { CAPA_HTML } from './model/htmllayer'
import type { Title } from './model/title'
import { platform } from './platform'
import { createProject, player } from './store'
import { markStep, sleep } from './selftest-shared'

const ANCHO = 1920
const ALTO = 1080

const CODIGO = `<style>
#a{position:absolute;left:0;top:0;width:100px;height:100px;background:#ff0000}
#b{position:absolute;left:0;top:200px;width:100px;height:100px;background:#0000ff;transition:width 1s linear}
#b.ancho{width:500px}
#d{position:absolute;left:0;top:400px;width:100px;height:100px;background:#000000;animation:mov 2s linear 1s both}
@keyframes mov{to{transform:translateX(800px)}}
#s{position:absolute;left:1700px;top:0;width:100px;height:100px;background:#888888}
#k{position:absolute;left:0;top:600px}
</style>
<div id="a"></div><div id="b"></div><div id="d"></div><div id="s"></div><canvas id="k" width="1000" height="100"></canvas>
<script>
const a = document.getElementById('a')
const k = document.getElementById('k').getContext('2d')
function cuadro(t) {
  a.style.left = t * 0.4 + 'px'
  k.clearRect(0, 0, 1000, 100)
  k.fillStyle = '#ff00ff'
  k.fillRect(0, 0, t * 0.25, 100)
  requestAnimationFrame(cuadro)
}
requestAnimationFrame(cuadro)
setTimeout(() => document.getElementById('b').classList.add('ancho'), 500)
let fuera = '#00ff00'
try { parent.document.title; fuera = '#ff0000' } catch {}
try { localStorage.length; fuera = '#ff0000' } catch {}
document.getElementById('s').style.background = fuera
</script>`

function capa(): Title {
  const base = graphicTitle(CAPA_HTML)
  return { ...base, x: 0.5, y: 0.5, graphic: { ...base.graphic!, kind: CAPA_HTML, code: CODIGO } }
}

/** El cuadro de la capa en el segundo `t`, ya completo. */
async function pintar(t: number): Promise<Uint8ClampedArray> {
  const lienzo = new OffscreenCanvas(ANCHO, ALTO)
  const g = lienzo.getContext('2d')!
  const titulo = capa()
  await completo(() => {
    g.clearRect(0, 0, ANCHO, ALTO)
    dibujarHtml(g, titulo, { width: ANCHO, height: ALTO }, t)
  })
  return g.getImageData(0, 0, ANCHO, ALTO).data
}

const color = (datos: Uint8ClampedArray, x: number, y: number) => {
  const i = (y * ANCHO + x) * 4
  return [datos[i], datos[i + 1], datos[i + 2], datos[i + 3]] as const
}
/** ¿Ese punto es de ese color (#rrggbb, opaco)? */
const es = (datos: Uint8ClampedArray, x: number, y: number, hex: string): boolean | string => {
  const [r, g, b, a] = color(datos, x, y)
  const quiero = [1, 3, 5].map((n) => Number.parseInt(hex.slice(n, n + 2), 16))
  const bien = a > 240 && Math.abs(r - quiero[0]) < 10 && Math.abs(g - quiero[1]) < 10 && Math.abs(b - quiero[2]) < 10
  return bien || `rgba(${r},${g},${b},${a}) en ${x},${y}`
}
const vacio = (datos: Uint8ClampedArray, x: number, y: number): boolean | string => color(datos, x, y)[3] < 10 || `${color(datos, x, y).join(',')} en ${x},${y}`

export async function scriptedHtml(): Promise<object> {
  const checks: Record<string, boolean | string> = {}

  markStep('el segundo 1')
  const uno = await pintar(1)
  checks['requestAnimationFrame va con el reloj del video'] = es(uno, 450, 50, '#ff0000') === true && vacio(uno, 50, 50) === true ? true : `${es(uno, 450, 50, '#ff0000')} · ${vacio(uno, 50, 50)}`
  checks['la transición CSS va a medias'] = es(uno, 250, 250, '#0000ff') === true && vacio(uno, 350, 250) === true ? true : `${es(uno, 250, 250, '#0000ff')} · ${vacio(uno, 350, 250)}`
  checks['@keyframes aún en su retraso'] = es(uno, 50, 450, '#000000')
  checks['el lienzo pintado por el guion sale'] = es(uno, 200, 650, '#ff00ff')
  checks['el guion no ve la aplicación ni sus datos'] = es(uno, 1750, 50, '#00ff00')

  markStep('el segundo 2')
  const dos = await pintar(2)
  checks['y sigue en el segundo 2'] = es(dos, 850, 50, '#ff0000')
  checks['la transición CSS terminó'] = es(dos, 450, 250, '#0000ff')
  checks['@keyframes a la mitad'] = es(dos, 450, 450, '#000000') === true && vacio(dos, 50, 450) === true ? true : `${es(dos, 450, 450, '#000000')} · ${vacio(dos, 50, 450)}`
  checks['el lienzo, más largo'] = es(dos, 450, 650, '#ff00ff') === true && vacio(dos, 550, 650) === true ? true : `${es(dos, 450, 650, '#ff00ff')} · ${vacio(dos, 550, 650)}`

  markStep('volver al segundo 1')
  const otraVez = await pintar(1)
  let distintos = 0
  for (let i = 0; i < uno.length; i += 4) if (uno[i] !== otraVez[i] || uno[i + 1] !== otraVez[i + 1] || uno[i + 2] !== otraVez[i + 2] || uno[i + 3] !== otraVez[i + 3]) distintos++
  checks['hacia atrás sale el mismo cuadro'] = distintos === 0 || `${distintos} píxeles distintos`

  markStep('dos segundos a 30 por segundo')
  const antes = performance.now()
  for (let n = 0; n <= 60; n++) await pintar(n / 30)
  const porCuadro = (performance.now() - antes) / 61
  checks['cuadros seguidos a buen paso'] = porCuadro < 250 || `${Math.round(porCuadro)} ms por cuadro`

  markStep('en el visor')
  await createProject('HTML con guion')
  await addGraphic(capa(), 0)
  player.seek(1.5)
  await sleep(1500)
  await platform.snap('htmlguion')
  return { checks, msPorCuadro: Math.round(porCuadro) }
}
