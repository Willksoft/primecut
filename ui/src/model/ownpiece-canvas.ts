/**
 * El lienzo envuelto que ve el guion de una pieza propia: solo los métodos y propiedades de la
 * lista, con sus valores comprobados; y un lienzo falso para probar sin navegador.
 */
import { FONTS } from './title.ts'
import {
  FalloGuion, LIMITE_DIBUJOS, esAnfitrion, esArreglo, finito,
  requerirNumero, requerirTexto, type Anfitrion, type Contexto, type ContextoLienzo, type DegradadoLienzo,
  type ImagenFuente, type LienzoEnvoltorio, type Nativa, type Valor,
} from './ownpiece-types.ts'

export const LIMITE_LETRAS = 200_000
/** Desenfoques y sombras más anchos que esto solo frenan el visor. */
export const LIMITE_DESENFOQUE = 200

export const COMPOSICIONES = new Set([
  'source-over', 'source-in', 'source-out', 'source-atop', 'destination-over', 'destination-in', 'destination-out', 'destination-atop',
  'lighter', 'copy', 'xor', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'color-burn', 'hard-light',
  'soft-light', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity',
])
export const ALINEACIONES = new Set(['start', 'end', 'left', 'right', 'center'])
export const BASES = new Set(['top', 'hanging', 'middle', 'alphabetic', 'ideographic', 'bottom'])
export const EXTREMOS = new Set(['butt', 'round', 'square'])
export const UNIONES = new Set(['miter', 'round', 'bevel'])

/** Envuelve el lienzo real: solo los métodos y propiedades de la lista, con sus valores comprobados. */
export function envolverLienzo(base: ContextoLienzo, W: number, H: number, escala: number): LienzoEnvoltorio {
  let profundidad = 0
  let dibujos = 0
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  const valores: Record<string, Valor> = { fillStyle: '#ffffff', strokeStyle: '#ffffff', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', globalAlpha: 1, globalCompositeOperation: 'source-over', shadowColor: 'rgba(0,0,0,0)', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, textAlign: 'start', textBaseline: 'alphabetic' }

  const paso = (): void => {
    dibujos++
    if (dibujos > LIMITE_DIBUJOS) throw new FalloGuion(`El guion hace más de ${LIMITE_DIBUJOS} dibujos en un cuadro: simplifícalo.`)
  }
  // Dónde queda cada cosa en el cuadro: la transformación del guion, seguida aparte del lienzo.
  let matriz: [number, number, number, number, number, number] = [1, 0, 0, 1, 0, 0]
  const guardadas: (typeof matriz)[] = []
  const transformar = (a: number, b: number, c: number, d: number, e: number, f: number): void => {
    const [A, B, C, D, E, F] = matriz
    matriz = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F]
  }
  const marcar = (x1: number, y1: number, x2: number, y2: number): void => {
    const [a, b, c, d, e, f] = matriz
    for (const [x, y] of [[x1, y1], [x2, y1], [x1, y2], [x2, y2]]) {
      const px = a * x + c * y + e
      const py = b * x + d * y + f
      minX = Math.min(minX, px)
      minY = Math.min(minY, py)
      maxX = Math.max(maxX, px)
      maxY = Math.max(maxY, py)
    }
  }
  const num = (v: Valor, que: string): number => {
    if (!finito(v)) throw new FalloGuion(`${que} tiene que ser un número finito.`)
    return v
  }
  // Pocas llamadas con textos enormes bastarían para colgar el visor: las letras también tienen tope.
  let letras = 0
  const txt = (v: Valor, que: string): string => {
    const value = requerirTexto(v, que)
    if (que.endsWith('Text')) {
      letras += value.length
      if (letras > LIMITE_LETRAS) throw new FalloGuion(`El guion escribe o mide más de ${LIMITE_LETRAS} letras en un cuadro: simplifícalo.`)
    }
    return value
  }
  const color = (v: Valor, que: string): string | DegradadoLienzo => {
    if (typeof v === 'string') {
      if (v.length > 128 || v.includes('\n')) throw new FalloGuion(`${que} no es un color válido.`)
      return v
    }
    if (esAnfitrion(v) && v.nombre === 'degradado') return (v as Anfitrion & { real: DegradadoLienzo }).real
    throw new FalloGuion(`${que} tiene que ser un color o un degradado.`)
  }
  const comprobarNumero = (v: Valor, que: string, min = -1e9, max = 1e9): number => {
    const n = num(v, que)
    if (n < min || n > max) throw new FalloGuion(`${que} se sale de lo razonable.`)
    return n
  }
  const arregloNumeros = (v: Valor, que: string): number[] => {
    if (!esArreglo(v)) throw new FalloGuion(`${que} tiene que ser una lista de números.`)
    if (v.length > 100) throw new FalloGuion(`${que} tiene demasiados números.`)
    return v.map((x, i) => num(x, `${que}[${i}]`))
  }

  const guardar = (): void => {
    base.save()
    profundidad++
    guardadas.push(matriz)
  }
  const restaurar = (): void => {
    if (profundidad > 0) {
      base.restore()
      profundidad--
      matriz = guardadas.pop() ?? matriz
    }
  }

  const dibuja = (nombre: string) => (args: Valor[]): Valor => {
    switch (nombre) {
      case 'save':
        guardar()
        return undefined
      case 'restore':
        restaurar()
        return undefined
      case 'translate': {
        const x = num(args[0], 'translate x')
        const y = num(args[1], 'translate y')
        transformar(1, 0, 0, 1, x, y)
        base.translate(x, y)
        return undefined
      }
      case 'rotate': {
        const angle = num(args[0], 'rotate')
        transformar(Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0)
        base.rotate(angle)
        return undefined
      }
      case 'scale': {
        const x = num(args[0], 'scale x')
        const y = num(args[1], 'scale y')
        transformar(x, 0, 0, y, 0, 0)
        base.scale(x, y)
        return undefined
      }
      case 'beginPath':
        base.beginPath()
        return undefined
      case 'moveTo':
        base.moveTo(num(args[0], 'moveTo x'), num(args[1], 'moveTo y'))
        return undefined
      case 'lineTo':
        base.lineTo(num(args[0], 'lineTo x'), num(args[1], 'lineTo y'))
        return undefined
      case 'arc': {
        const x = num(args[0], 'arc x')
        const y = num(args[1], 'arc y')
        const r = comprobarNumero(args[2], 'arc radio', 0, 1e6)
        base.arc(x, y, r, num(args[3], 'arc inicio'), num(args[4], 'arc fin'), args[5] === true)
        marcar(x - r, y - r, x + r, y + r)
        return undefined
      }
      case 'arcTo': {
        const x1 = num(args[0], 'arcTo x1')
        const y1 = num(args[1], 'arcTo y1')
        const x2 = num(args[2], 'arcTo x2')
        const y2 = num(args[3], 'arcTo y2')
        base.arcTo(x1, y1, x2, y2, comprobarNumero(args[4], 'arcTo radio', 0, 1e6))
        marcar(x1, y1, x2, y2)
        return undefined
      }
      case 'ellipse': {
        const x = num(args[0], 'ellipse x')
        const y = num(args[1], 'ellipse y')
        const rx = comprobarNumero(args[2], 'ellipse rx', 0, 1e6)
        const ry = comprobarNumero(args[3], 'ellipse ry', 0, 1e6)
        base.ellipse(x, y, rx, ry, num(args[4], 'ellipse giro'), num(args[5], 'ellipse inicio'), num(args[6], 'ellipse fin'), args[7] === true)
        marcar(x - rx, y - ry, x + rx, y + ry)
        return undefined
      }
      case 'rect': {
        const x = num(args[0], 'rect x')
        const y = num(args[1], 'rect y')
        const w = num(args[2], 'rect ancho')
        const h = num(args[3], 'rect alto')
        base.rect(x, y, w, h)
        marcar(x, y, x + w, y + h)
        return undefined
      }
      case 'roundRect': {
        const x = num(args[0], 'roundRect x')
        const y = num(args[1], 'roundRect y')
        const w = num(args[2], 'roundRect ancho')
        const h = num(args[3], 'roundRect alto')
        const radio = args[4] === undefined ? 0 : esArreglo(args[4]) ? arregloNumeros(args[4], 'roundRect radio') : num(args[4], 'roundRect radio')
        base.roundRect(x, y, w, h, radio)
        marcar(x, y, x + w, y + h)
        return undefined
      }
      case 'bezierCurveTo':
        base.bezierCurveTo(num(args[0], 'bezier x1'), num(args[1], 'bezier y1'), num(args[2], 'bezier x2'), num(args[3], 'bezier y2'), num(args[4], 'bezier x3'), num(args[5], 'bezier y3'))
        return undefined
      case 'quadraticCurveTo':
        base.quadraticCurveTo(num(args[0], 'quadratic x1'), num(args[1], 'quadratic y1'), num(args[2], 'quadratic x2'), num(args[3], 'quadratic y2'))
        return undefined
      case 'closePath':
        base.closePath()
        return undefined
      case 'fill':
        paso()
        base.fill()
        return undefined
      case 'stroke':
        paso()
        base.stroke()
        return undefined
      case 'clip':
        base.clip()
        return undefined
      case 'fillRect': {
        const x = num(args[0], 'fillRect x')
        const y = num(args[1], 'fillRect y')
        const w = num(args[2], 'fillRect ancho')
        const h = num(args[3], 'fillRect alto')
        paso()
        base.fillRect(x, y, w, h)
        marcar(x, y, x + w, y + h)
        return undefined
      }
      case 'strokeRect': {
        const x = num(args[0], 'strokeRect x')
        const y = num(args[1], 'strokeRect y')
        const w = num(args[2], 'strokeRect ancho')
        const h = num(args[3], 'strokeRect alto')
        paso()
        base.strokeRect(x, y, w, h)
        marcar(x, y, x + w, y + h)
        return undefined
      }
      case 'fillText': {
        const value = txt(args[0], 'fillText')
        const x = num(args[1], 'fillText x')
        const y = num(args[2], 'fillText y')
        paso()
        base.fillText(value, x, y)
        marcar(x, y, x + Math.max(1, value.length * 8), y + 12)
        return undefined
      }
      case 'strokeText': {
        const value = txt(args[0], 'strokeText')
        const x = num(args[1], 'strokeText x')
        const y = num(args[2], 'strokeText y')
        paso()
        base.strokeText(value, x, y)
        marcar(x, y, x + Math.max(1, value.length * 8), y + 12)
        return undefined
      }
      case 'measureText': {
        const value = txt(args[0], 'measureText')
        const ancho = base.measureText(value).width
        const medida: Anfitrion = {
          tipo: 'anfitrion',
          nombre: 'medida',
          obtener: (clave) => (clave === 'width' ? (finito(ancho) ? ancho : 0) : undefined),
          poner: () => {
            throw new FalloGuion('El resultado de measureText solo se lee.')
          },
          llamar: () => {
            throw new FalloGuion('El resultado de measureText no tiene métodos.')
          },
        }
        return medida
      }
      case 'createLinearGradient': {
        const real = base.createLinearGradient(num(args[0], 'gradiente x0'), num(args[1], 'gradiente y0'), num(args[2], 'gradiente x1'), num(args[3], 'gradiente y1'))
        return degradado(real)
      }
      case 'createRadialGradient': {
        const real = base.createRadialGradient(num(args[0], 'gradiente x0'), num(args[1], 'gradiente y0'), comprobarNumero(args[2], 'gradiente r0', 0), num(args[3], 'gradiente x1'), num(args[4], 'gradiente y1'), comprobarNumero(args[5], 'gradiente r1', 0))
        return degradado(real)
      }
      case 'createConicGradient': {
        const real = base.createConicGradient(num(args[0], 'gradiente inicio'), num(args[1], 'gradiente x'), num(args[2], 'gradiente y'))
        return degradado(real)
      }
      case 'setLineDash':
        base.setLineDash(arregloNumeros(args[0], 'setLineDash'))
        return undefined
      case 'drawImage': {
        const imagen = args[0]
        if (typeof imagen !== 'object' || imagen === null || !finito((imagen as { width?: unknown }).width) || !finito((imagen as { height?: unknown }).height))
          throw new FalloGuion('drawImage necesita una foto.')
        const x = num(args[1], 'drawImage x')
        const y = num(args[2], 'drawImage y')
        const w = comprobarNumero(args[3], 'drawImage ancho', 0)
        const h = comprobarNumero(args[4], 'drawImage alto', 0)
        paso()
        base.drawImage(imagen as ImagenFuente, x, y, w, h)
        marcar(x, y, x + w, y + h)
        return undefined
      }
      default:
        throw new FalloGuion(`El lienzo no tiene «${nombre}».`)
    }
  }

  const degradado = (real: DegradadoLienzo): Valor => {
    let usos = 0
    const anfitrion: Anfitrion & { real: DegradadoLienzo } = {
      tipo: 'anfitrion',
      nombre: 'degradado',
      real,
      obtener: (clave) => (clave === 'addColorStop' ? nativa('addColorStop', (args) => {
        if (++usos > 100) throw new FalloGuion('Un degradado no puede tener tantos colores.')
        const posicion = num(args[0], 'addColorStop posición')
        if (posicion < 0 || posicion > 1) throw new FalloGuion('addColorStop va de 0 a 1.')
        real.addColorStop(posicion, txt(args[1], 'addColorStop color'))
        return undefined
      }) : undefined),
      poner: () => {
        throw new FalloGuion('Un degradado solo tiene addColorStop.')
      },
      llamar: (clave, args) => {
        if (clave !== 'addColorStop') throw new FalloGuion('Un degradado solo tiene addColorStop.')
        if (++usos > 100) throw new FalloGuion('Un degradado no puede tener tantos colores.')
        const posicion = num(args[0], 'addColorStop posición')
        if (posicion < 0 || posicion > 1) throw new FalloGuion('addColorStop va de 0 a 1.')
        real.addColorStop(posicion, txt(args[1], 'addColorStop color'))
        return undefined
      },
    }
    return anfitrion
  }

  const ponerPropiedad = (clave: string, valor: Valor): void => {
    switch (clave) {
      case 'fillStyle':
      case 'strokeStyle':
        base[clave] = color(valor, clave)
        valores[clave] = valor
        return
      case 'lineWidth': {
        const n = comprobarNumero(valor, 'lineWidth', 0, 10000)
        base.lineWidth = n
        valores[clave] = n
        return
      }
      case 'lineCap':
        if (typeof valor !== 'string' || !EXTREMOS.has(valor)) throw new FalloGuion('lineCap es butt, round o square.')
        base.lineCap = valor
        valores[clave] = valor
        return
      case 'lineJoin':
        if (typeof valor !== 'string' || !UNIONES.has(valor)) throw new FalloGuion('lineJoin es miter, round o bevel.')
        base.lineJoin = valor
        valores[clave] = valor
        return
      case 'globalAlpha': {
        const n = comprobarNumero(valor, 'globalAlpha', 0, 1)
        base.globalAlpha = n
        valores[clave] = n
        return
      }
      case 'globalCompositeOperation':
        if (typeof valor !== 'string' || !COMPOSICIONES.has(valor)) throw new FalloGuion('Esa forma de mezclar no está permitida.')
        base.globalCompositeOperation = valor
        valores[clave] = valor
        return
      case 'shadowColor':
        base.shadowColor = txt(valor, 'shadowColor')
        valores[clave] = valor
        return
      case 'shadowBlur':
        base.shadowBlur = Math.min(LIMITE_DESENFOQUE, comprobarNumero(valor, 'shadowBlur', 0, 10000)) * escala
        valores[clave] = valor
        return
      case 'shadowOffsetX':
        base.shadowOffsetX = comprobarNumero(valor, 'shadowOffsetX') * escala
        valores[clave] = valor
        return
      case 'shadowOffsetY':
        base.shadowOffsetY = comprobarNumero(valor, 'shadowOffsetY') * escala
        valores[clave] = valor
        return
      case 'textAlign':
        if (typeof valor !== 'string' || !ALINEACIONES.has(valor)) throw new FalloGuion('textAlign no vale.')
        base.textAlign = valor
        valores[clave] = valor
        return
      case 'textBaseline':
        if (typeof valor !== 'string' || !BASES.has(valor)) throw new FalloGuion('textBaseline no vale.')
        base.textBaseline = valor
        valores[clave] = valor
        return
      case 'font':
        throw new FalloGuion('Para la letra usa fuente(tamaño, peso, familia), no g.font.')
      case 'filter':
        throw new FalloGuion('Para desenfocar usa desenfoque(px), no g.filter.')
      default:
        throw new FalloGuion(`El lienzo no tiene la propiedad «${clave}».`)
    }
  }

  const anfitrion: Anfitrion = {
    tipo: 'anfitrion',
    nombre: 'lienzo',
    obtener: (clave) => {
      if (clave in valores) return valores[clave]
      if (clave === 'font' || clave === 'filter') throw new FalloGuion(clave === 'font' ? 'Para la letra usa fuente(tamaño, peso, familia).' : 'Para desenfocar usa desenfoque(px).')
      // Los métodos se pueden llamar directamente: g.save().
      const conocido = METODOS_LIENZO.has(clave)
      if (!conocido) throw new FalloGuion(`El lienzo no tiene «${clave}».`)
      return nativa(clave, (args) => dibuja(clave)(args))
    },
    poner: ponerPropiedad,
    llamar: (clave, args) => {
      const method = dibuja(clave)
      return method(args)
    },
  }

  const avisos = (): string[] => {
    const out: string[] = []
    if (dibujos === 0) out.push('El guion no dibujó nada.')
    else {
      const dentro = maxX >= 0 && minX <= W && maxY >= 0 && minY <= H
      if (!dentro) out.push('Todo lo que dibuja queda fuera del cuadro.')
      else if (minX < -0.5 || minY < -0.5 || maxX > W + 0.5 || maxY > H + 0.5) out.push('Parte del dibujo se sale del cuadro: revisa las coordenadas (W y H son el ancho y el alto).')
    }
    return out
  }

  return {
    anfitrion,
    avisos,
    ponerFuente: (fuente) => {
      base.font = fuente
      valores.font = fuente
    },
    ponerFiltro: (filtro) => {
      base.filter = filtro
      valores.filter = filtro
    },
    get dibujos() {
      return dibujos
    },
    cerrar: () => {
      while (profundidad > 0) restaurar()
      base.globalAlpha = 1
      base.shadowBlur = 0
      base.shadowOffsetX = 0
      base.shadowOffsetY = 0
      base.filter = 'none'
    },
  }
}

export const METODOS_LIENZO = new Set([
  'save', 'restore', 'translate', 'rotate', 'scale', 'beginPath', 'moveTo', 'lineTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect',
  'bezierCurveTo', 'quadraticCurveTo', 'closePath', 'fill', 'stroke', 'clip', 'fillRect', 'strokeRect', 'fillText', 'strokeText',
  'measureText', 'createLinearGradient', 'createRadialGradient', 'createConicGradient', 'setLineDash',
])

export const nativa = (nombre: string, llamar: (args: Valor[], ctx: Contexto) => Valor): Nativa => ({ tipo: 'nativa', nombre, llamar })

export const anfitrionMath: Anfitrion = {
  tipo: 'anfitrion',
  nombre: 'Math',
  obtener: (clave) => {
    const constantes: Record<string, number> = { PI: Math.PI, E: Math.E, LN2: Math.LN2, LN10: Math.LN10, LOG2E: Math.LOG2E, LOG10E: Math.LOG10E, SQRT2: Math.SQRT2, SQRT1_2: Math.SQRT1_2 }
    if (clave in constantes) return constantes[clave]
    const funciones: Record<string, (...args: number[]) => number> = {
      abs: Math.abs, acos: Math.acos, asin: Math.asin, atan: Math.atan, atan2: Math.atan2, ceil: Math.ceil, cos: Math.cos, exp: Math.exp,
      floor: Math.floor, hypot: Math.hypot, log: Math.log, log2: Math.log2, log10: Math.log10, max: Math.max, min: Math.min, pow: Math.pow,
      round: Math.round, sign: Math.sign, sin: Math.sin, sqrt: Math.sqrt, tan: Math.tan, trunc: Math.trunc,
    }
    const fn = funciones[clave]
    if (!fn) throw new FalloGuion(`Math no tiene «${clave}».`)
    return nativa(clave, (args) => {
      const nums = args.map((v, i) => requerirNumero(v, `Math.${clave} argumento ${i + 1}`))
      const out = fn(...nums)
      return Number.isFinite(out) ? out : 0
    })
  },
  poner: () => {
    throw new FalloGuion('Math no se puede cambiar.')
  },
  llamar: () => {
    throw new FalloGuion('Math no se llama.')
  },
}

export const hash = (n: number): number => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}
export const suave = (v: number): number => {
  const k = Math.max(0, Math.min(1, v))
  return k * k * (3 - 2 * k)
}
export const limitar = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v))
export const mezclar = (a: number, b: number, k: number): number => a + (b - a) * k
export const entra = (v: number): number => 1 - (1 - limitar(v)) ** 3
export const sale = (v: number): number => limitar(v) ** 3
export const rebote = (v: number): number => {
  const k = limitar(v)
  const n = 7.5625
  const d = 2.75
  if (k < 1 / d) return n * k * k
  if (k < 2 / d) {
    const x = k - 1.5 / d
    return n * x * x + 0.75
  }
  if (k < 2.5 / d) {
    const x = k - 2.25 / d
    return n * x * x + 0.9375
  }
  const x = k - 2.625 / d
  return n * x * x + 0.984375
}
export const ruido = (x: number): number => {
  const base = Math.floor(x)
  const resto = x - base
  return mezclar(hash(base), hash(base + 1), suave(resto))
}
/** Rojo, verde y azul (0 a 255) y la opacidad (0 a 1) de un color «#rgb», «#rrggbb», «#rgba» o «#rrggbbaa». */
export const colorPartes = (hex: string): [number, number, number, number] => {
  const clean = hex.trim().replace('#', '')
  if (!/^(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(clean)) throw new FalloGuion(`«${hex}» no es un color #rrggbb.`)
  const full = clean.length < 6 ? clean.split('').map((c) => c + c).join('') : clean
  const parte = (desde: number) => parseInt(full.slice(desde, desde + 2), 16)
  return [parte(0), parte(2), parte(4), full.length === 8 ? parte(6) / 255 : 1]
}
export const rgba = (hex: Valor, alfa: Valor): string => {
  const color = requerirTexto(hex, 'rgba color')
  const [r, g, b, propia] = colorPartes(color)
  // La opacidad que ya trae el color cuenta: «#00000000» sigue siendo invisible.
  const a = limitar(requerirNumero(alfa, 'rgba alfa')) * propia
  return `rgba(${r}, ${g}, ${b}, ${a})`
}
export const mezclarColor = (a: Valor, b: Valor, k: Valor): string => {
  const [r1, g1, b1, a1] = colorPartes(requerirTexto(a, 'mezclarColor a'))
  const [r2, g2, b2, a2] = colorPartes(requerirTexto(b, 'mezclarColor b'))
  const p = limitar(requerirNumero(k, 'mezclarColor k'))
  const hex = (v: number) => Math.round(v).toString(16).padStart(2, '0')
  const opacidad = mezclar(a1, a2, p)
  return `#${hex(mezclar(r1, r2, p))}${hex(mezclar(g1, g2, p))}${hex(mezclar(b1, b2, p))}${opacidad < 1 ? hex(opacidad * 255) : ''}`
}

/** La familia de una fuente del catálogo o una de sistema; por defecto, Inter. */
export function familiaDeFuente(familia: string): string {
  const found = FONTS.find((f) => f.id === familia || f.name.toLowerCase() === familia.toLowerCase())
  if (found) return found.family
  if (/^[\w\s,."'-]{1,80}$/.test(familia)) return familia
  throw new FalloGuion('El nombre de la familia de la letra no vale.')
}

/** Un lienzo falso para probar el guion sin navegador: cuenta lo que se dibuja y no pinta nada. */
export class LienzoFalso implements ContextoLienzo {
  fillStyle: string | DegradadoLienzo = '#ffffff'
  strokeStyle: string | DegradadoLienzo = '#ffffff'
  lineWidth = 1
  lineCap = 'butt'
  lineJoin = 'miter'
  globalAlpha = 1
  globalCompositeOperation = 'source-over'
  shadowColor = 'rgba(0,0,0,0)'
  shadowBlur = 0
  shadowOffsetX = 0
  shadowOffsetY = 0
  textAlign = 'start'
  textBaseline = 'alphabetic'
  font = '10px sans-serif'
  filter = 'none'
  save(): void {}
  restore(): void {}
  translate(): void {}
  rotate(): void {}
  scale(): void {}
  beginPath(): void {}
  moveTo(): void {}
  lineTo(): void {}
  arc(): void {}
  arcTo(): void {}
  ellipse(): void {}
  rect(): void {}
  roundRect(): void {}
  bezierCurveTo(): void {}
  quadraticCurveTo(): void {}
  closePath(): void {}
  fill(): void {}
  stroke(): void {}
  clip(): void {}
  fillRect(): void {}
  strokeRect(): void {}
  fillText(): void {}
  strokeText(): void {}
  measureText(value: string): { width: number } {
    return { width: value.length * 8 }
  }
  createLinearGradient(): DegradadoLienzo {
    return { addColorStop: () => undefined }
  }
  createRadialGradient(): DegradadoLienzo {
    return { addColorStop: () => undefined }
  }
  createConicGradient(): DegradadoLienzo {
    return { addColorStop: () => undefined }
  }
  setLineDash(): void {}
  drawImage(): void {}
}
