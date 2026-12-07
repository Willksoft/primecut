/**
 * Lo común de las recreaciones de reels de Instagram (sin personas): los textos con su letra, color, fusión y entrada, las
 * escenas de fondo sacadas de los colores del video y las transiciones, descritos como capas de las herramientas de los
 * agentes. Cada reel tiene su archivo (`<código>.mjs`) y deja `ui/src/model/instagram/<código>.json` y `.ts`.
 *
 *   node tools/instagram/<código>.mjs            escribe el proyecto (videos-instagram/proyectos/<código>.primecut) y el JSON listo
 *
 * Capas «Grupo: parte»: la biblioteca de proyectos (ui/src/model/library.ts) saca de ellas los estilos de texto, los
 * movimientos y los elementos; «Transición …» sale en el grupo «Transiciones».
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const aqui = dirname(fileURLToPath(import.meta.url))
export const raiz = resolve(aqui, '..', '..')
const r = (n) => Math.round(n * 1000) / 1000
/** El ancho del cuadro en fracciones del alto (las unidades de «ancho», «alto» y «letra»). */
export const ANCHOS = { '9:16': 9 / 16, '16:9': 16 / 9, '4:5': 4 / 5, '1:1': 1 }

// Letras del catálogo libre («web:id:alfabeto:regular-negrita:Nombre»): regular se usa sin negrita; la otra, con ella.
export const letra = (id, regular, negrita, nombre) => `web:${id}:latin:${regular}-${negrita}:${nombre}`
export const OUTFIT = letra('outfit', 300, 800, 'Outfit')
export const OUTFIT_M = letra('outfit', 500, 700, 'Outfit')
export const POPPINS = letra('poppins', 400, 700, 'Poppins')
export const POPPINS_X = letra('poppins', 500, 800, 'Poppins')
export const PLAYFAIR = letra('playfair-display', 400, 700, 'Playfair Display')
export const PLAYFAIR_X = letra('playfair-display', 500, 900, 'Playfair Display')
export const MONTSERRAT = letra('montserrat', 400, 800, 'Montserrat')
export const INTER = letra('inter', 400, 800, 'Inter')
export const ANTON = letra('anton', 400, 400, 'Anton')
export const BEBAS = letra('bebas-neue', 400, 400, 'Bebas Neue')
export const DM_SERIF = letra('dm-serif-display', 400, 400, 'DM Serif Display')

/** El color medio de la parte de arriba, el medio y la de abajo del video en un segundo (para el fondo de la escena). */
export function coloresDe(video, segundo) {
  const run = spawnSync('ffmpeg', ['-v', 'error', '-ss', String(segundo), '-i', video, '-frames:v', '1', '-vf', 'scale=1:3:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 20 })
  const d = run.stdout
  if (run.status !== 0 || !d || d.length < 9) throw new Error(`No pude leer los colores de ${video} en ${segundo}`)
  const hex = (i) => `#${[0, 1, 2].map((c) => d[i * 3 + c].toString(16).padStart(2, '0')).join('')}`
  return [hex(0), hex(1), hex(2)]
}

export function duracionDe(video) {
  return Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video], { encoding: 'utf8' }).trim())
}

/** Los cortes de plano del video (segundos), por cambio brusco de imagen. */
export function cortesDe(video, umbral = 0.3) {
  const run = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-i', video, '-vf', `select='gt(scene,${umbral})',showinfo`, '-an', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 64 << 20 })
  return [...(run.stderr ?? '').matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1])).filter((t) => t > 0.2)
}

/**
 * Empieza la recreación de un reel. `formato` es el del video (9:16 si no se dice); `fps`, los fotogramas por segundo
 * con que se abre la plantilla (con él la recreación cuenta como medida cuadro a cuadro: la aplicación la abre con el
 * desenfoque de movimiento de cada capa tal cual, sin añadirlo a todo lo que se mueve); `original`, el nombre de su
 * audio en «Sonidos\Audio original» (se saca del video al terminar, nunca al repositorio).
 */
export function reel({ codigo, nombre, nota, poster = 5, estilos = {}, tf = 1, formato = '9:16', fps, original }) {
  const video = join(raiz, 'videos-instagram', `${codigo}.mp4`)
  const total = duracionDe(video)
  const W = ANCHOS[formato]
  if (!W) throw new Error(`Formato desconocido: ${formato}`)
  const L = []
  let escenas = 0

  /** Un texto. `estilo` es una clave de `estilos` (letra, color, entrada…); lo que se pase en `extra` manda. */
  function txt(nombreCapa, texto, en, hasta, x, y, tam, estilo, extra = {}) {
    const base = typeof estilo === 'string' ? estilos[estilo] : estilo
    if (!base) throw new Error(`No hay estilo «${estilo}»`)
    const capa = { tipo: 'texto', nombre: nombreCapa, texto, en: r(en), hasta: r(hasta), x, y, letra: r(tam * tf), alineacion: 'centro', ...base, ...extra }
    for (const k of ['entrada', 'salida']) if (typeof capa[k] === 'string' && !capa[k].includes('|')) capa[k] += '|all|forward'
    L.push(capa)
    return capa
  }

  /** El fondo de una escena: un degradado vertical con los colores del video en ese momento. */
  function escena(nombreEscena, en, hasta, muestra = (en + hasta) / 2) {
    const [arriba, medio, abajo] = coloresDe(video, muestra)
    escenas++
    L.push({ tipo: 'forma', nombre: `Guía: ${nombreEscena} ${escenas}`, forma: 'rect', ancho: r(W * 1.1), alto: 1.1, x: 0.5, y: 0.5, color: arriba, color2: abajo, relleno: 'degradado', angulo: 90, en: r(en), hasta: r(hasta), pista: 1 })
    return [arriba, medio, abajo]
  }

  /** Un fondo por cada plano del video, con sus colores: los cortes se detectan solos (o se pasan a mano). */
  function escenasAutomaticas(umbral = 0.3, cortes = cortesDe(video, umbral)) {
    const marcas = [0, ...cortes, total]
    const hechas = []
    for (let i = 0; i < marcas.length - 1; i++) {
      if (marcas[i + 1] - marcas[i] < 0.25) continue
      hechas.push([marcas[i], marcas[i + 1]])
      escena('plano', marcas[i], marcas[i + 1], Math.min(marcas[i + 1] - 0.05, marcas[i] + (marcas[i + 1] - marcas[i]) * 0.6))
    }
    return hechas
  }

  /**
   * Una capa cualquiera (formas, piezas, capas de ajuste…). La aplicación nunca deja que la entrada dure más de la
   * mitad de la capa: si es más corta, las letras de un texto que se escribe salen antes de tiempo. Se avisa.
   */
  const capa = (spec) => {
    if (spec.tiempoAnim && spec.hasta - spec.en < 2 * spec.tiempoAnim - 0.001)
      console.warn(`Aviso: «${spec.nombre}» dura ${r(spec.hasta - spec.en)} s y su entrada ${spec.tiempoAnim} s; la aplicación la acorta a la mitad de la capa.`)
    L.push(spec)
    return spec
  }

  /**
   * Las capas que pone `hacer` van juntas en un clip compuesto con nombre: lo de dentro tiene sus propias pistas, y así
   * una tarjeta dibujada con muchas formas no se come las 64 del proyecto. Devuelve lo que devuelva `hacer`.
   */
  /** Lo que añada `hacer` va dentro de un clip compuesto; `extra`: lo del compuesto entero (claves, opacidad…). */
  const compuesto = (nombreC, hacer, extra = {}) => {
    const desde = L.length
    const hecho = hacer()
    const capas = L.splice(desde)
    if (capas.length) L.push({ tipo: 'compuesto', nombre: nombreC, capas, ...extra })
    return hecho
  }

  /**
   * Una transición: una capa de ajuste con efectos de cámara que suben hasta `pico` y vuelven (zoom de impacto, desenfoque
   * de movimiento, giro…), con brillo si se quema hacia el blanco y un velo blanco si se pide. Dura `dur` en total y sirve
   * sobre cualquier imagen: es lo que cambia entre un plano y el siguiente.
   * @param {string} nombreT  nombre de la transición (la biblioteca la ofrece con él)
   * @param {number} pico     instante de mayor fuerza
   * @param {{dur?: number, efectos?: string[], fuerza?: number, brillo?: number, velo?: number}} como
   */
  function transicion(nombreT, pico, como = {}) {
    const { dur = 0.5, efectos = ['a-dolly'], fuerza = 1, brillo = 0, velo = 0 } = como
    const en = r(Math.max(0, pico - dur * 0.55))
    const hasta = r(pico + dur * 0.45)
    const cima = r(pico)
    const animar = Object.fromEntries(efectos.map((e) => [`fuerza:${e}`, [[en, 0], [cima, fuerza], [hasta, 0]]]))
    L.push({
      tipo: 'ajuste',
      nombre: `Transición ${nombreT}: efecto`,
      en,
      hasta,
      efectos: efectos.map((efecto) => ({ efecto, fuerza: 0 })),
      animar,
      ...(brillo ? { propiedades: { brillo: 0 }, propiedadClaves: { brillo: [[en, 0], [cima, brillo], [hasta, 0]] } } : {}),
    })
    if (velo) {
      L.push({
        tipo: 'forma',
        nombre: `Transición ${nombreT}: velo`,
        forma: 'rect',
        ancho: r(W * 1.1),
        alto: 1.1,
        x: 0.5,
        y: 0.5,
        color: '#ffffff',
        en: r(pico - dur * 0.25),
        hasta: r(pico + dur * 0.3),
        claves: [{ en: r(pico - dur * 0.25), opacidad: 0 }, { en: cima, opacidad: velo }, { en: r(pico + dur * 0.3), opacidad: 0 }],
      })
    }
  }

  /** Escribe el proyecto, saca el JSON listo para la aplicación y lo registra. */
  function listo() {
    const carpeta = join(raiz, 'videos-instagram', 'proyectos')
    mkdirSync(carpeta, { recursive: true })
    const archivoCapas = join(carpeta, `${codigo}.capas.json`)
    const proyecto = join(carpeta, `${codigo}.primecut`)
    writeFileSync(archivoCapas, JSON.stringify(L, null, 1))
    const cli = join(raiz, 'agent', 'cli.ts')
    // Los reels de antes se redondeaban al segundo; los que dicen su formato duran lo mismo que el video.
    const segundos = formato === '9:16' && !fps ? Math.ceil(total) : Math.round(total * 100) / 100
    execFileSync('node', [cli, 'nuevo', proyecto, '--nombre', nombre, '--formato', formato, '--segundos', String(segundos), '--sobrescribir'], { cwd: raiz, encoding: 'utf8' })
    const salida = execFileSync('node', [cli, 'capas', proyecto, archivoCapas, '--reemplazar'], { cwd: raiz, encoding: 'utf8', maxBuffer: 64 << 20 })
    if (fps) execFileSync('node', [cli, 'ajustes', proyecto, '--fps', String(fps)], { cwd: raiz, encoding: 'utf8' })
    const datos = JSON.parse(readFileSync(proyecto, 'utf8'))
    const items = datos.items.filter((i) => typeof i.media === 'number' && i.media < 0)
    const lista = { ...datos, media: [], items, name: nombre }
    const texto = JSON.stringify(lista)
    if (/[A-Za-z]:[\\/]|Users[\\/]/.test(texto)) throw new Error('Quedó una ruta del equipo en el proyecto listo.')
    const destino = join(raiz, 'ui', 'src', 'model', 'instagram')
    writeFileSync(join(destino, `${codigo}.json`), texto)
    // El audio del video va a la biblioteca de sonidos de este equipo (es de terceros: nunca al repositorio).
    if (original) {
      const carpetaAudio = join(process.env.PRIMECUT_SOUNDS ?? join(homedir(), 'Documents', 'Prime Cut Pro', 'Sonidos'), 'Audio original')
      const audio = join(carpetaAudio, `${original}.m4a`)
      if (!existsSync(audio)) {
        mkdirSync(carpetaAudio, { recursive: true })
        const hecho = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vn', '-c:a', 'copy', audio])
        if (hecho.status !== 0) throw new Error(`No pude sacar el audio de ${video}`)
      }
    }
    const ts = join(destino, `${codigo}.ts`)
    // Se rehace si lo hizo esta herramienta; uno escrito a mano no se toca.
    if (!existsSync(ts) || readFileSync(ts, 'utf8').includes(`Se genera con tools/instagram/${codigo}.mjs`)) {
      writeFileSync(
        ts,
        `/**\n * Recreación en capas del reel ${codigo} (videos-instagram/${codigo}.mp4): textos con su letra y su entrada, tarjetas,\n * fondos, cámara y transiciones, todo editable. Se genera con tools/instagram/${codigo}.mjs.\n */\nimport data from './${codigo}.json' with { type: 'json' }\nimport { fromPrimecut } from './index.ts'\n\nexport const recreation = fromPrimecut(data, {\n  id: 'ig-${codigo}',\n  name: ${JSON.stringify(nombre)},\n  note: ${JSON.stringify(nota)},\n  poster: ${poster},${original ? `\n  original: ${JSON.stringify(original)},` : ''}${fps ? '\n  measured: true,' : ''}\n})\n`,
      )
    }
    console.log(`${items.length} capas en ${destino}\\${codigo}.json`)
    console.log(salida.split('\n').slice(0, 6).join('\n'))
    return { items: items.length }
  }

  return { txt, escena, escenasAutomaticas, capa, compuesto, transicion, listo, total, video, L, W }
}
