/**
 * Markdown → HTML para la documentación de la web. Cubre lo que usan los documentos del repositorio: títulos, párrafos,
 * listas (también anidadas), tablas, bloques de código, citas, enlaces, imágenes, código en línea, negrita y cursiva.
 * Todo el texto se escapa: el HTML que trae un documento se muestra como texto, no se ejecuta.
 */

const escapar = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Id de un título como los pone GitHub, para que las anclas de los documentos (#texto-y-subtítulos) sigan valiendo. */
export function idDeTitulo(texto) {
  return texto
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-')
}

/** Texto sin marcas de Markdown (para ids, descripciones y la búsqueda). */
export function textoPlano(md) {
  return md
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<(https?:[^>]+)>/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|[^\w*])\*([^*]+)\*/g, '$1$2')
    .replace(/\\([\\`*_{}[\]()#+\-.!|<>])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

const VALLA = /^(\s*)(`{3,}|~{3,})(.*)$/
const TITULO = /^(#{1,6})\s+(.*?)\s*#*\s*$/
const ITEM = /^(\s*)([-*+]|\d{1,9}[.)])(\s+|$)/
const SEPARADOR_TABLA = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/
const RAYA = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/

const sangria = (linea) => linea.match(/^\s*/)[0].replace(/\t/g, '    ').length
const vacia = (linea) => linea.trim() === ''

/**
 * Los títulos de un documento, en orden y con sus ids (sin contar los que hay dentro de bloques de código).
 * Sirve para pasar las anclas de un idioma a otro: el documento traducido tiene los mismos títulos en el mismo orden.
 */
export function titulosDe(md) {
  const salida = []
  const usados = new Map()
  let valla = null
  for (const linea of md.split(/\r?\n/)) {
    const v = linea.match(VALLA)
    if (v) {
      if (!valla) valla = v[2][0]
      else if (v[2][0] === valla && v[3].trim() === '') valla = null
      continue
    }
    if (valla) continue
    const t = linea.match(TITULO)
    if (!t) continue
    const texto = textoPlano(t[2])
    let id = idDeTitulo(texto)
    const veces = usados.get(id) ?? 0
    usados.set(id, veces + 1)
    if (veces) id = `${id}-${veces}`
    salida.push({ id, texto, nivel: t[1].length })
  }
  return salida
}

/**
 * Convierte un documento. `enlace(href)` decide adónde lleva cada enlace (otra página de la documentación, GitHub o
 * una web) y devuelve `{ href, externo }`. Los títulos reciben los ids de `titulosDe`.
 */
export function aHtml(md, { enlace }) {
  const titulos = titulosDe(md)
  let siguienteTitulo = 0

  function enLinea(texto) {
    const guardado = []
    const guardar = (html) => `\u0000${guardado.push(html) - 1}\u0000`
    let s = texto
    // Lo escapado con \ se queda tal cual.
    s = s.replace(/\\([\\`*_{}[\]()#+\-.!|<>])/g, (_, c) => guardar(escapar(c)))
    // Código en línea.
    s = s.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, __, codigo) => guardar(`<code>${escapar(codigo.trim())}</code>`))
    const a = (href, contenido) => {
      const destino = enlace(href)
      const fuera = destino.externo ? ' rel="noopener"' : ''
      return `<a href="${escapar(destino.href)}"${fuera}>${contenido}</a>`
    }
    // <https://…>
    s = s.replace(/<((?:https?|mailto):[^\s>]+)>/g, (_, url) => guardar(a(url, escapar(url))))
    // ![texto](imagen)
    s = s.replace(/!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g, (_, alt, src) => guardar(`<img src="${escapar(enlace(src).href)}" alt="${escapar(alt)}" loading="lazy" />`))
    // [texto](destino "título")
    s = s.replace(/\[([^\]]+)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g, (_, txt, href) => guardar(a(href, enLinea(txt))))
    // Direcciones sueltas.
    s = s.replace(/https?:\/\/[^\s<>()]*[^\s<>().,;:!?'"»\]]/g, (url) => guardar(a(url, escapar(url))))
    s = escapar(s)
    s = s.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>')
    s = s.replace(/(^|[^\w*])\*(?=[^\s*])([^*]*?[^\s*])\*(?![\w*])/g, '$1<em>$2</em>')
    s = s.replace(/(^|[^\p{L}\p{N}_])_(?=\S)([^_]*?\S)_(?![\p{L}\p{N}_])/gu, '$1<em>$2</em>')
    // Lo guardado puede llevar a su vez cosas guardadas (un enlace con código dentro).
    for (let i = 0; i < 3 && s.includes('\u0000'); i++) s = s.replace(/\u0000(\d+)\u0000/g, (_, n) => guardado[Number(n)])
    return s
  }

  function celdas(linea) {
    let s = linea.trim()
    if (s.startsWith('|')) s = s.slice(1)
    if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1)
    const salida = []
    let actual = ''
    let enCodigo = false
    for (let i = 0; i < s.length; i++) {
      const c = s[i]
      if (c === '\\' && s[i + 1] === '|') {
        actual += enCodigo ? '|' : '\\|'
        i++
      } else if (c === '`') {
        enCodigo = !enCodigo
        actual += c
      } else if (c === '|' && !enCodigo) {
        salida.push(actual.trim())
        actual = ''
      } else actual += c
    }
    salida.push(actual.trim())
    return salida
  }

  /** Si una línea empieza otro bloque y corta el párrafo que va antes. */
  function cortaParrafo(linea, siguiente) {
    if (TITULO.test(linea) || VALLA.test(linea) || /^\s*>/.test(linea) || RAYA.test(linea)) return true
    const item = linea.match(ITEM)
    if (item && !vacia(linea.slice(item[0].length)) && (/[-*+]/.test(item[2]) || /^1[.)]$/.test(item[2]))) return true
    return /^\s*\|/.test(linea) && siguiente !== undefined && SEPARADOR_TABLA.test(siguiente)
  }

  function lista(lineas, inicio) {
    const primera = lineas[inicio].match(ITEM)
    const base = sangria(lineas[inicio])
    const ordenada = /\d/.test(primera[2])
    const items = []
    let suelta = false
    let i = inicio
    while (i < lineas.length) {
      const m = lineas[i].match(ITEM)
      if (!m || sangria(lineas[i]) !== base || /\d/.test(m[2]) !== ordenada) break
      const ancho = m[0].length
      const contenido = [lineas[i].slice(ancho)]
      i++
      while (i < lineas.length) {
        const linea = lineas[i]
        if (vacia(linea)) {
          let j = i
          while (j < lineas.length && vacia(lineas[j])) j++
          if (j < lineas.length && sangria(lineas[j]) > base) {
            contenido.push(...lineas.slice(i, j).map(() => ''))
            i = j
            continue
          }
          const otro = j < lineas.length ? lineas[j].match(ITEM) : null
          if (otro && sangria(lineas[j]) === base && /\d/.test(otro[2]) === ordenada) suelta = true
          i = j
          break
        }
        const otro = linea.match(ITEM)
        if (otro && sangria(linea) <= base) break
        if (sangria(linea) > base) {
          contenido.push(linea.slice(Math.min(sangria(linea), ancho)))
          i++
          continue
        }
        // Continuación perezosa de un párrafo del elemento.
        if (!vacia(contenido.at(-1)) && !cortaParrafo(linea, lineas[i + 1])) {
          contenido.push(linea.trim())
          i++
          continue
        }
        break
      }
      items.push(contenido)
      if (i < lineas.length && vacia(lineas[i - 1] ?? '') && !(lineas[i].match(ITEM) && sangria(lineas[i]) === base)) break
    }
    const numero = ordenada ? Number.parseInt(primera[2], 10) : 1
    const etiqueta = ordenada ? 'ol' : 'ul'
    const empieza = ordenada && numero !== 1 ? ` start="${numero}"` : ''
    const html = items
      .map((contenido) => {
        let dentro = bloques(contenido)
        if (!suelta && !contenido.some(vacia)) dentro = dentro.replace(/^<p>([\s\S]*?)<\/p>/, '$1')
        return `<li>${dentro}</li>`
      })
      .join('')
    return [`<${etiqueta}${empieza}>${html}</${etiqueta}>`, i]
  }

  function bloques(lineas) {
    const salida = []
    let i = 0
    while (i < lineas.length) {
      const linea = lineas[i]
      if (vacia(linea)) {
        i++
        continue
      }
      const v = linea.match(VALLA)
      if (v) {
        const quitar = v[1].length
        const marca = v[2]
        const lenguaje = v[3].trim().split(/\s/)[0]
        const codigo = []
        i++
        while (i < lineas.length && !(lineas[i].trim().startsWith(marca) && lineas[i].trim().replace(/[`~]/g, '') === '')) {
          codigo.push(lineas[i].slice(Math.min(quitar, sangria(lineas[i]))))
          i++
        }
        i++
        const clase = lenguaje ? ` class="language-${escapar(lenguaje)}"` : ''
        salida.push(`<pre><code${clase}>${escapar(codigo.join('\n'))}</code></pre>`)
        continue
      }
      const t = linea.match(TITULO)
      if (t) {
        const nivel = t[1].length
        const info = titulos[siguienteTitulo++]
        salida.push(`<h${nivel} id="${escapar(info.id)}">${enLinea(t[2])}</h${nivel}>`)
        i++
        continue
      }
      if (RAYA.test(linea)) {
        salida.push('<hr>')
        i++
        continue
      }
      if (/^\s*>/.test(linea)) {
        const cita = []
        while (i < lineas.length && /^\s*>/.test(lineas[i])) cita.push(lineas[i++].replace(/^\s*> ?/, ''))
        salida.push(`<blockquote>${bloques(cita)}</blockquote>`)
        continue
      }
      if (/^\s*\|/.test(linea) && i + 1 < lineas.length && SEPARADOR_TABLA.test(lineas[i + 1])) {
        const cabecera = celdas(linea)
        i += 2
        const filas = []
        while (i < lineas.length && /^\s*\|/.test(lineas[i])) filas.push(celdas(lineas[i++]))
        const th = cabecera.map((c) => `<th>${enLinea(c)}</th>`).join('')
        const tr = filas.map((f) => `<tr>${cabecera.map((_, n) => `<td>${enLinea(f[n] ?? '')}</td>`).join('')}</tr>`).join('')
        salida.push(`<div class="tabla"><table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`)
        continue
      }
      if (ITEM.test(linea)) {
        const [html, fin] = lista(lineas, i)
        salida.push(html)
        i = fin
        continue
      }
      const parrafo = [linea.trim()]
      i++
      while (i < lineas.length && !vacia(lineas[i]) && !cortaParrafo(lineas[i], lineas[i + 1])) parrafo.push(lineas[i++].trim())
      salida.push(`<p>${enLinea(parrafo.join('\n'))}</p>`)
    }
    return salida.join('\n')
  }

  return { html: bloques(md.split(/\r?\n/)), titulos }
}
