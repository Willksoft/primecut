/**
 * primecut_intro_logo: una intro de logo entera en una orden (la pieza del grupo «Intros de logo» con tu logo, el
 * nombre, el lema, el acabado, los colores y su golpe de sonido). Sin estilo, elige uno que no se haya usado en las
 * últimas intros, para que no salgan siempre iguales; las últimas se recuerdan en la carpeta de proyectos.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import * as core from './core.ts'
import { FINISHES, LOGO_INTRO_KIT } from '../ui/src/model/kit-logointros.ts'
import { pieceColorsFromLogo } from '../ui/src/model/logocolors.ts'
import { coloresDelLogo } from './logo-fondo.ts'
import { boolean, edit, fail, list, number, optBool, optNum, optOneOf, optStr, optStrings, project, str, string, type Tool } from './toolkit.ts'

/** Los estilos por su nombre corto (el tipo sin «li-») y lo que hacen. */
export const ESTILOS_INTRO = LOGO_INTRO_KIT.map((k) => ({ estilo: k.kind.slice(3), pieza: k.kind, que: k.name }))
const ACABADOS = FINISHES.map(([id]) => id)

const memoria = () => join(core.projectFolder(), '.intros-de-logo.json')

/** Los estilos usados últimamente, del más reciente al más antiguo. */
export function recientes(): string[] {
  try {
    const leido: unknown = JSON.parse(readFileSync(memoria(), 'utf8'))
    return Array.isArray(leido) ? leido.filter((x): x is string => typeof x === 'string') : []
  } catch {
    // Sin memoria todavía (o ilegible): se empieza de cero.
    return []
  }
}

function recordar(estilo: string): void {
  try {
    mkdirSync(core.projectFolder(), { recursive: true })
    writeFileSync(memoria(), JSON.stringify([estilo, ...recientes().filter((e) => e !== estilo)].slice(0, 8)))
  } catch {
    // No poder recordarlo solo hace que la próxima elección pueda repetirse.
  }
}

/** El estilo pedido (con o sin «li-») o, sin pedirlo, uno que no esté entre los últimos usados ni en el proyecto. */
export function elegirEstilo(pedido: string | undefined, usados: string[], semilla: number): string {
  const nombres = ESTILOS_INTRO.map((e) => e.estilo)
  if (pedido) {
    const limpio = pedido.trim().toLowerCase().replace(/^li-/, '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    return nombres.find((n) => n === limpio) ?? fail(`No existe el estilo de intro «${pedido}». Son: ${nombres.join(', ')}.`)
  }
  const libres = nombres.filter((n) => !usados.slice(0, 6).includes(n))
  const donde = libres.length ? libres : nombres
  return donde[Math.abs(Math.floor(semilla)) % donde.length]
}

export const TOOLS_INTRO: Tool[] = [
  {
    name: 'primecut_intro_logo',
    description:
      'Monta una intro de logo entera, en 2D moderno (colores planos y formas con rebote, como las «intro logo 2d» de Envato), en una orden: la pieza con tu logo al lado del nombre, el lema debajo, el acabado del logo (sus colores, blanco o del acento), los colores (acento, fondo, texto) y su sonido. Estilos: ' +
      ESTILOS_INTRO.map((e) => `${e.estilo} (${e.que.toLowerCase()})`).join(', ') +
      '. Sin «estilo» elige uno distinto de los últimos usados: no repitas siempre el mismo. Con logo y sin «colores» toma los del logo. Un logo en JPG o con fondo pásalo antes por primecut_logo_sin_fondo. Para cambiar luego el logo de las intros ya puestas, primecut_logo con «coloresDelLogo». Si no sabes el estilo que quiere la persona, propónle dos o tres.',
    properties: {
      proyecto: project,
      estilo: string('Uno de los estilos (sin él, uno que no se haya usado últimamente)'),
      logo: string('Ruta del logo (PNG transparente o SVG)'),
      nombre: string('Nombre de la marca, al lado del logo («» para solo el logo)'),
      lema: string('Lema, debajo'),
      acabado: { type: 'string', enum: ACABADOS, description: 'original (colores del logo), blanco o color (del acento)' },
      colores: list('[acento, fondo, texto] #rrggbb'),
      colorLogo: string('Pintar el logo de un color #rrggbb'),
      coloresDelLogo: boolean('Con logo y sin «colores», la intro toma los del logo (sí)'),
      en: number('Segundo en que empieza (0)'),
      segundos: number('Cuánto dura (5)'),
      sonido: boolean('Con su golpe de sonido (sí)'),
    },
    required: ['proyecto'],
    run: (a) =>
      edit(str(a.proyecto, 'proyecto'), (s) => {
        const enProyecto = s.items.map((i) => i.title?.graphic?.kind ?? '').filter((k) => k.startsWith('li-')).map((k) => k.slice(3))
        const estilo = elegirEstilo(optStr(a.estilo, 'estilo'), [...enProyecto, ...recientes()], Date.now() / 997)
        const pieza = `li-${estilo}`
        const colores = optStrings(a.colores, 'colores')
        if (colores && colores.length > 3) fail('«colores» son tres como mucho: acento, fondo y texto.')
        const nombre = optStr(a.nombre, 'nombre')
        const lema = optStr(a.lema, 'lema')
        const hecho = core.addPiece(s, pieza, {
          at: optNum(a.en, 'en') ?? 0,
          seconds: optNum(a.segundos, 'segundos') ?? 5,
          ...(nombre !== undefined ? { text: nombre } : {}),
          ...(lema !== undefined ? { second: lema } : {}),
          ...(colores ? { colors: colores } : {}),
          ...(optStr(a.logo, 'logo') ? { logo: str(a.logo, 'logo') } : {}),
          ...(optStr(a.colorLogo, 'colorLogo') ? { logoColor: str(a.colorLogo, 'colorLogo') } : {}),
          sound: optBool(a.sonido, 'sonido') !== false,
        })
        const acabado = optOneOf(a.acabado, ACABADOS, 'acabado')
        const item = core.ordered(s)[hecho.capa - 1]
        if (acabado && item.title?.graphic) item.title = { ...item.title, graphic: { ...item.title.graphic, style: acabado } }
        // Con logo y sin colores pedidos, la intro va a juego con el logo.
        const logo = optStr(a.logo, 'logo')
        const paleta = logo && !colores && optBool(a.coloresDelLogo, 'coloresDelLogo') !== false ? coloresDelLogo(logo) : undefined
        const graphic = item.title?.graphic
        if (paleta && graphic?.colors) item.title = { ...item.title!, graphic: { ...graphic, colors: pieceColorsFromLogo(pieza, graphic.colors, paleta) } }
        recordar(estilo)
        const otros = ESTILOS_INTRO.filter((e) => e.estilo !== estilo && !enProyecto.includes(e.estilo)).slice(0, 3).map((e) => e.estilo)
        return {
          capa: hecho.capa,
          pieza,
          estilo,
          acabado: acabado ?? item.title?.graphic?.style ?? 'original',
          colores: item.title?.graphic?.colors ?? [],
          ...(paleta ? { coloresDelLogo: paleta.colors } : {}),
          sonido: hecho.sonido,
          ...(existsSync(memoria()) ? {} : { aviso: 'No pude recordar el estilo usado; la próxima intro podría repetirlo.' }),
          nota: `Mira cómo queda con primecut_ver_cuadros (a 0,5, 1,2 y 3 s). Otros estilos para proponer: ${otros.join(', ')}.`,
        }
      }),
  },
]
