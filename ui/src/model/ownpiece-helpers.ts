/**
 * Las ayudas que ve el guion de una pieza propia: matemáticas, color, texto, formas, brillo,
 * sombra, desenfoque y fotos. Se construyen para cada cuadro con su lienzo.
 */
import { FalloGuion, LIMITE_TEXTO_AJUSTE, cobrar, esAnfitrion, esObjeto, finito, nuevoObjeto, requerirNumero, requerirTexto, type Anfitrion, type Contexto, type Valor, type VistaModelo } from './ownpiece-types.ts'
import { declararAjuste } from './ownpiece-adjust.ts'
import { LIMITE_DESENFOQUE, familiaDeFuente, limitar, mezclar, suave, entra, sale, rebote, hash, ruido, rgba, mezclarColor, nativa } from './ownpiece-canvas.ts'
import { CURVAS_TIEMPO, clavesDeTexto, valorEnTiempo } from './ownpiece-tiempo.ts'

// ---------- Ayudas que ve el guion ----------

export function ayudas(ctx: Contexto): [string, Valor][] {
  const lienzo = ctx.lienzo.anfitrion
  const llamarLienzo = (clave: string, args: Valor[]): Valor => lienzo.llamar(clave, args, ctx)
  const escribirConFuente = (texto_: string, x: number, y: number, tamano: number, color: string, peso: number): number => {
    ctx.lienzo.ponerFuente(`${peso} ${tamano}px ${ctx.familia}`)
    lienzo.poner('textAlign', 'center', ctx)
    lienzo.poner('textBaseline', 'middle', ctx)
    lienzo.poner('fillStyle', color, ctx)
    llamarLienzo('fillText', [texto_, x, y])
    const medida = llamarLienzo('measureText', [texto_])
    if (!esAnfitrion(medida)) return 0
    const ancho = medida.obtener('width', ctx)
    return finito(ancho) ? ancho : 0
  }
  const medir = (texto_: string, tamano: number, peso: number): number => {
    ctx.lienzo.ponerFuente(`${peso} ${tamano}px ${ctx.familia}`)
    const medida = llamarLienzo('measureText', [texto_]) as Anfitrion
    const ancho = medida.obtener('width', ctx)
    return finito(ancho) ? ancho : 0
  }
  const listaAyudas: [string, Valor][] = [
    ['ajuste', nativa('ajuste', (args) => {
      const nombre = requerirTexto(args[0], 'ajuste nombre')
      const porDefecto = requerirNumero(args[1], 'ajuste valor')
      const minimo = requerirNumero(args[2], 'ajuste mínimo')
      const maximo = requerirNumero(args[3], 'ajuste máximo')
      if (minimo > maximo) throw new FalloGuion('ajuste: el mínimo no puede ser mayor que el máximo.')
      const paso = args[4] === undefined ? (maximo > minimo ? (maximo - minimo) / 100 : 1) : requerirNumero(args[4], 'ajuste paso')
      if (!(paso > 0)) throw new FalloGuion('ajuste: el paso tiene que ser mayor que cero.')
      return declararAjuste(ctx, { nombre, tipo: 'numero', porDefecto, minimo, maximo, paso }) as Valor
    })],
    ['ajusteColor', nativa('ajusteColor', (args) => {
      const nombre = requerirTexto(args[0], 'ajusteColor nombre')
      const porDefecto = requerirTexto(args[1], 'ajusteColor valor')
      if (!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(porDefecto)) throw new FalloGuion('ajusteColor: el color va en #rrggbb.')
      return declararAjuste(ctx, { nombre, tipo: 'color', porDefecto }) as Valor
    })],
    ['ajusteTexto', nativa('ajusteTexto', (args) => {
      const nombre = requerirTexto(args[0], 'ajusteTexto nombre')
      const porDefecto = requerirTexto(args[1], 'ajusteTexto valor').slice(0, LIMITE_TEXTO_AJUSTE)
      return declararAjuste(ctx, { nombre, tipo: 'texto', porDefecto, multilinea: porDefecto.includes('\n') }) as Valor
    })],
    ['ajusteSiNo', nativa('ajusteSiNo', (args) => {
      const nombre = requerirTexto(args[0], 'ajusteSiNo nombre')
      if (typeof args[1] !== 'boolean') throw new FalloGuion('ajusteSiNo: el valor de fábrica tiene que ser sí o no.')
      return declararAjuste(ctx, { nombre, tipo: 'siNo', porDefecto: args[1] }) as Valor
    })],
    ['ajusteOpcion', nativa('ajusteOpcion', (args) => {
      const nombre = requerirTexto(args[0], 'ajusteOpcion nombre')
      const porDefecto = requerirTexto(args[1], 'ajusteOpcion valor')
      if (!Array.isArray(args[2]) || !args[2].length) throw new FalloGuion('ajusteOpcion: las opciones son una lista con al menos una.')
      const opciones = args[2].map((v) => requerirTexto(v, 'ajusteOpcion opción').slice(0, LIMITE_TEXTO_AJUSTE))
      if (!opciones.includes(porDefecto)) throw new FalloGuion('ajusteOpcion: el valor de fábrica tiene que estar entre las opciones.')
      return declararAjuste(ctx, { nombre, tipo: 'opcion', porDefecto, opciones }) as Valor
    })],
    ['ajustePunto', nativa('ajustePunto', (args) => {
      const nombre = requerirTexto(args[0], 'ajustePunto nombre')
      const x = requerirNumero(args[1], 'ajustePunto x')
      const y = requerirNumero(args[2], 'ajustePunto y')
      return declararAjuste(ctx, { nombre, tipo: 'punto', porDefecto: { x, y } }) as Valor
    })],
    ['limitar', nativa('limitar', (args) => limitar(requerirNumero(args[0], 'limitar valor'), args[1] === undefined ? 0 : requerirNumero(args[1], 'limitar mínimo'), args[2] === undefined ? 1 : requerirNumero(args[2], 'limitar máximo')))],
    ['mezclar', nativa('mezclar', (args) => mezclar(requerirNumero(args[0], 'mezclar a'), requerirNumero(args[1], 'mezclar b'), requerirNumero(args[2], 'mezclar k')))],
    ['fase', nativa('fase', (args) => {
      const t = requerirNumero(args[0], 'fase t')
      const inicio = args[1] === undefined ? 0 : requerirNumero(args[1], 'fase inicio')
      const duracion = args[2] === undefined ? 1 : requerirNumero(args[2], 'fase duración')
      if (duracion <= 0) return t >= inicio ? 1 : 0
      return limitar((t - inicio) / duracion)
    })],
    ['suave', nativa('suave', (args) => suave(requerirNumero(args[0], 'suave')))],
    ['entra', nativa('entra', (args) => entra(requerirNumero(args[0], 'entra')))],
    ['sale', nativa('sale', (args) => sale(requerirNumero(args[0], 'sale')))],
    ['rebote', nativa('rebote', (args) => rebote(requerirNumero(args[0], 'rebote')))],
    ['azar', nativa('azar', (args) => hash(requerirNumero(args[0] ?? 0, 'azar')))],
    ['ruido', nativa('ruido', (args) => ruido(requerirNumero(args[0], 'ruido')))],
    ['rgba', nativa('rgba', (args) => rgba(args[0], args[1]))],
    ['mezclarColor', nativa('mezclarColor', (args) => mezclarColor(args[0], args[1], args[2]))],
    // enTiempo(lista, t, columna = 1, siNoHay = 0, curva = 'lineal'): la lista es un texto «segundo:valor …» (lo que
    // escribe la persona en un ajusteTexto) o una lista de [segundo, valor, …].
    ['enTiempo', nativa('enTiempo', (args) => {
      const t = requerirNumero(args[1], 'enTiempo segundo')
      const columna = args[2] === undefined || args[2] === null ? 1 : Math.max(1, Math.trunc(requerirNumero(args[2], 'enTiempo columna')))
      const siNoHay = args[3] === undefined || args[3] === null ? 0 : requerirNumero(args[3], 'enTiempo valor si no hay')
      const curva = args[4] === undefined ? 'lineal' : requerirTexto(args[4], 'enTiempo curva')
      const conocida = CURVAS_TIEMPO.find((c) => c === curva)
      if (!conocida) throw new FalloGuion(`enTiempo: la curva es ${CURVAS_TIEMPO.join(', ')}.`)
      const lista = args[0]
      if (typeof lista === 'string') {
        cobrar(ctx, lista.length)
        return valorEnTiempo(clavesDeTexto(lista), t, columna, siNoHay, conocida)
      }
      if (!Array.isArray(lista)) throw new FalloGuion('enTiempo: la lista es un texto «segundo:valor …» o una lista de [segundo, valor].')
      cobrar(ctx, lista.length)
      const claves = lista.map((fila) => (Array.isArray(fila) ? fila.map((v) => (finito(v) ? v : Number.NaN)) : [])).filter((fila) => fila.length >= 2 && finito(fila[0]))
      return valorEnTiempo(claves.sort((a, b) => a[0] - b[0]), t, columna, siNoHay, conocida)
    })],
    ['fuente', nativa('fuente', (args) => {
      const tamano = requerirNumero(args[0], 'fuente tamaño')
      if (tamano <= 0 || tamano > 10000) throw new FalloGuion('fuente: el tamaño va de 0 a 10000.')
      const peso = args[1] === undefined ? 700 : requirePeso(args[1])
      const familia = args[2] === undefined ? ctx.familia : familiaDeFuente(requerirTexto(args[2], 'fuente familia'))
      ctx.familia = familia
      ctx.lienzo.ponerFuente(`${peso} ${tamano}px ${familia}`)
      return undefined
    })],
    ['escribir', nativa('escribir', (args) => {
      const value = requerirTexto(args[0], 'escribir texto')
      const x = requerirNumero(args[1], 'escribir x')
      const y = requerirNumero(args[2], 'escribir y')
      const tamano = requerirNumero(args[3], 'escribir tamaño')
      const color = requerirTexto(args[4], 'escribir color')
      const peso = args[5] === undefined ? 700 : requirePeso(args[5])
      return escribirConFuente(value, x, y, tamano, color, peso)
    })],
    ['medirTexto', nativa('medirTexto', (args) => medir(requerirTexto(args[0], 'medirTexto texto'), requerirNumero(args[1], 'medirTexto tamaño'), args[2] === undefined ? 700 : requirePeso(args[2])))],
    ['partir', nativa('partir', (args) => {
      const value = requerirTexto(args[0], 'partir texto')
      const ancho = requerirNumero(args[1], 'partir ancho')
      const tamano = requerirNumero(args[2], 'partir tamaño')
      if (ancho <= 0) return [value]
      cobrar(ctx, value.length)
      const out: string[] = []
      let linea = ''
      for (const palabra of value.split(/\s+/)) {
        const prueba = linea ? `${linea} ${palabra}` : palabra
        if (linea && medir(prueba, tamano, 700) > ancho) {
          out.push(linea)
          linea = palabra
        } else linea = prueba
      }
      if (linea) out.push(linea)
      return out
    })],
    ['circulo', nativa('circulo', (args) => {
      const x = requerirNumero(args[0], 'circulo x')
      const y = requerirNumero(args[1], 'circulo y')
      const r = requerirNumero(args[2], 'circulo radio')
      if (r < 0) throw new FalloGuion('circulo: el radio no puede ser negativo.')
      llamarLienzo('beginPath', [])
      llamarLienzo('arc', [x, y, r, 0, Math.PI * 2])
      if (args[3] !== undefined && args[3] !== null) {
        lienzo.poner('fillStyle', args[3], ctx)
        llamarLienzo('fill', [])
      }
      if (args[4] !== undefined && args[4] !== null) {
        lienzo.poner('strokeStyle', args[4], ctx)
        if (args[5] !== undefined) lienzo.poner('lineWidth', requerirNumero(args[5], 'circulo grosor'), ctx)
        llamarLienzo('stroke', [])
      }
      return undefined
    })],
    ['caja', nativa('caja', (args) => {
      const x = requerirNumero(args[0], 'caja x')
      const y = requerirNumero(args[1], 'caja y')
      const w = requerirNumero(args[2], 'caja ancho')
      const h = requerirNumero(args[3], 'caja alto')
      const radio = args[4] === undefined ? 0 : requerirNumero(args[4], 'caja radio')
      llamarLienzo('beginPath', [])
      llamarLienzo('roundRect', [x, y, w, h, radio])
      if (args[5] !== undefined && args[5] !== null) {
        lienzo.poner('fillStyle', args[5], ctx)
        llamarLienzo('fill', [])
      }
      return undefined
    })],
    // Una recta de (x1, y1) a (x2, y2) con su color (o degradado) y grosor, de puntas redondas.
    ['linea', nativa('linea', (args) => {
      const x1 = requerirNumero(args[0], 'linea x1')
      const y1 = requerirNumero(args[1], 'linea y1')
      const x2 = requerirNumero(args[2], 'linea x2')
      const y2 = requerirNumero(args[3], 'linea y2')
      const grosor = args[5] === undefined ? 2 : requerirNumero(args[5], 'linea grosor')
      if (grosor <= 0) return undefined
      // Sin dejar cambiados el grosor ni las puntas para lo que dibuje después el guion.
      llamarLienzo('save', [])
      try {
        llamarLienzo('beginPath', [])
        llamarLienzo('moveTo', [x1, y1])
        llamarLienzo('lineTo', [x2, y2])
        lienzo.poner('strokeStyle', args[4] === undefined || args[4] === null ? '#ffffff' : args[4], ctx)
        lienzo.poner('lineWidth', grosor, ctx)
        lienzo.poner('lineCap', 'round', ctx)
        llamarLienzo('stroke', [])
      } finally {
        llamarLienzo('restore', [])
      }
      return undefined
    })],
    ['brillo', nativa('brillo', (args) => {
      const x = requerirNumero(args[0], 'brillo x')
      const y = requerirNumero(args[1], 'brillo y')
      const r = requerirNumero(args[2], 'brillo radio')
      if (r <= 0) return undefined
      const color = requerirTexto(args[3], 'brillo color')
      const alfa = args[4] === undefined ? 1 : requerirNumero(args[4], 'brillo alfa')
      const grad = llamarLienzo('createRadialGradient', [x, y, 0, x, y, r])
      if (!esAnfitrion(grad)) throw new FalloGuion('No se pudo crear el brillo.')
      grad.llamar('addColorStop', [0, rgba(color, limitar(alfa))], ctx)
      grad.llamar('addColorStop', [0.55, rgba(color, limitar(alfa) * 0.5)], ctx)
      grad.llamar('addColorStop', [1, rgba(color, 0)], ctx)
      lienzo.poner('fillStyle', grad, ctx)
      llamarLienzo('fillRect', [x - r, y - r, r * 2, r * 2])
      return undefined
    })],
    ['sombra', nativa('sombra', (args) => {
      lienzo.poner('shadowColor', requerirTexto(args[0], 'sombra color'), ctx)
      lienzo.poner('shadowBlur', args[1] === undefined ? 0 : requerirNumero(args[1], 'sombra desenfoque'), ctx)
      lienzo.poner('shadowOffsetX', args[2] === undefined ? 0 : requerirNumero(args[2], 'sombra dx'), ctx)
      lienzo.poner('shadowOffsetY', args[3] === undefined ? 0 : requerirNumero(args[3], 'sombra dy'), ctx)
      return undefined
    })],
    ['desenfoque', nativa('desenfoque', (args) => {
      const px = Math.max(0, Math.min(LIMITE_DESENFOQUE, requerirNumero(args[0], 'desenfoque')))
      ctx.lienzo.ponerFiltro(`blur(${px * ctx.escala}px)`)
      return undefined
    })],
    ['foto', nativa('foto', (args) => {
      const i = Math.trunc(requerirNumero(args[0], 'foto índice'))
      const imagen = ctx.obtenerFoto(i) ?? ctx.fotos[i] ?? null
      if (!imagen) return undefined
      const x = requerirNumero(args[1], 'foto x')
      const y = requerirNumero(args[2], 'foto y')
      const w = requerirNumero(args[3], 'foto ancho')
      const h = requerirNumero(args[4], 'foto alto')
      const radio = args[5] === undefined ? 0 : requerirNumero(args[5], 'foto radio')
      if (w <= 0 || h <= 0) return undefined
      ctx.lienzo.anfitrion.llamar('save', [], ctx)
      try {
        ctx.lienzo.anfitrion.llamar('beginPath', [], ctx)
        ctx.lienzo.anfitrion.llamar('roundRect', [x, y, w, h, radio], ctx)
        ctx.lienzo.anfitrion.llamar('clip', [], ctx)
        const escala = Math.max(w / imagen.width, h / imagen.height)
        const dw = imagen.width * escala
        const dh = imagen.height * escala
        ctx.lienzo.anfitrion.llamar('drawImage', [imagen, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh], ctx)
      } finally {
        ctx.lienzo.anfitrion.llamar('restore', [], ctx)
      }
      return undefined
    })],
    ['modelo', nativa('modelo', (args) => {
      const i = Math.trunc(requerirNumero(args[0], 'modelo índice'))
      const x = requerirNumero(args[1], 'modelo x')
      const y = requerirNumero(args[2], 'modelo y')
      const alto = requerirNumero(args[3], 'modelo tamaño')
      if (alto <= 0) return undefined
      const given = args[4] === undefined ? nuevoObjeto() : args[4]
      if (!esObjeto(given)) throw new FalloGuion('Lo último de «modelo» es un objeto: { giro: 30, inclinacion: 10 }.')
      const extra = Object.keys(given).find((clave) => !(clave in VISTA))
      if (extra) throw new FalloGuion(`«modelo» no tiene «${extra}». Son: ${Object.keys(VISTA).join(', ')}.`)
      const vista: VistaModelo = { ...VISTA }
      for (const clave of ['acabado', 'color'] as const) if (given[clave] !== undefined) vista[clave] = requerirTexto(given[clave], `modelo ${clave}`)
      for (const clave of ['giro', 'inclinacion', 'ladeo', 'perspectiva', 'luz', 'lado', 'reflejos'] as const)
        if (given[clave] !== undefined) vista[clave] = requerirNumero(given[clave], `modelo ${clave}`)
      const visto = ctx.obtenerModelo(i, vista, alto * ctx.escala)
      if (!visto) return undefined
      const lado = alto * visto.margen
      llamarLienzo('drawImage', [visto.imagen, x - lado / 2, y - lado / 2, lado, lado])
      return undefined
    })],
  ]
  return listaAyudas
}

/** Cómo se ve un modelo si no se dice otra cosa. */
const VISTA: VistaModelo = { giro: 0, inclinacion: 0, ladeo: 0, perspectiva: 1, luz: 1, lado: -35, reflejos: 1, acabado: '', color: '' }

function requirePeso(v: Valor): number {
  const n = typeof v === 'string' ? Number(v) : v
  if (!finito(n)) throw new FalloGuion('El peso de la letra tiene que ser un número (100 a 900).')
  return Math.max(100, Math.min(900, Math.round(n / 100) * 100))
}

/** Las variables y ayudas que ve el guion, para la guía y las pruebas. */
export const AYUDAS_PIEZA = [
  'ajuste', 'ajusteColor', 'ajusteTexto', 'ajusteSiNo', 'ajusteOpcion', 'ajustePunto',
  'limitar', 'mezclar', 'fase', 'suave', 'entra', 'sale', 'rebote', 'azar', 'ruido', 'rgba', 'mezclarColor', 'enTiempo',
  'fuente', 'escribir', 'medirTexto', 'partir', 'circulo', 'caja', 'linea', 'brillo', 'sombra', 'desenfoque', 'foto', 'modelo',
]

