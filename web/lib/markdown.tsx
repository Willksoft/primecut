import Link from 'next/link'
import type { ReactNode } from 'react'

/**
 * Markdown de las guías del repositorio a React, sin dependencias: títulos, párrafos, listas (también anidadas), tablas,
 * citas, bloques de código, `código`, **negrita**, *cursiva* y enlaces. Es lo que usan README, docs/ y la skill.
 */

const anclaDe = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[`*]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** Lo de dentro de una línea. */
export function enLinea(texto: string, clave = 'l'): ReactNode[] {
  const partes: ReactNode[] = []
  const patron = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)\s]+\))|(<https?:\/\/[^>\s]+>)|(\*[^*\s][^*]*\*)/g
  let desde = 0
  let n = 0
  for (const m of texto.matchAll(patron)) {
    if (m.index > desde) partes.push(texto.slice(desde, m.index))
    const trozo = m[0]
    const k = `${clave}-${n++}`
    if (m[1]) partes.push(<code key={k}>{trozo.slice(1, -1)}</code>)
    else if (m[2]) partes.push(<strong key={k}>{enLinea(trozo.slice(2, -2), k)}</strong>)
    else if (m[3]) {
      const [, etiqueta, destino] = trozo.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/) ?? []
      partes.push(
        destino.startsWith('/') || destino.startsWith('#') ? (
          <Link key={k} href={destino}>
            {enLinea(etiqueta, k)}
          </Link>
        ) : (
          <a key={k} href={destino} rel="noopener">
            {enLinea(etiqueta, k)}
          </a>
        ),
      )
    } else if (m[4]) {
      const destino = trozo.slice(1, -1)
      partes.push(
        <a key={k} href={destino} rel="noopener">
          {destino.replace(/^https?:\/\//, '')}
        </a>,
      )
    } else partes.push(<em key={k}>{enLinea(trozo.slice(1, -1), k)}</em>)
    desde = m.index + trozo.length
  }
  if (desde < texto.length) partes.push(texto.slice(desde))
  return partes
}

interface Elemento {
  texto: string
  hijos: Elemento[]
  nivel: number
}

/** Una lista con sus sublistas, por la sangría de cada línea. */
function lista(lineas: string[], clave: string): ReactNode {
  const raiz: Elemento = { texto: '', hijos: [], nivel: -1 }
  const pila: Elemento[] = [raiz]
  let ordenada = false
  for (const linea of lineas) {
    const m = linea.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/)
    if (!m) {
      // Una línea que sigue al punto de arriba.
      const ultimo = pila[pila.length - 1]
      ultimo.texto += ` ${linea.trim()}`
      continue
    }
    const nivel = m[1].length
    if (pila.length === 1) ordenada = /\d/.test(m[2])
    while (pila.length > 1 && pila[pila.length - 1].nivel >= nivel) pila.pop()
    const nuevo: Elemento = { texto: m[3], hijos: [], nivel }
    pila[pila.length - 1].hijos.push(nuevo)
    pila.push(nuevo)
  }
  const pintar = (elementos: Elemento[], k: string, numeros: boolean): ReactNode => {
    const items = elementos.map((e, i) => (
      <li key={`${k}-${i}`}>
        {enLinea(e.texto, `${k}-${i}`)}
        {e.hijos.length > 0 && pintar(e.hijos, `${k}-${i}`, false)}
      </li>
    ))
    return numeros ? <ol key={k}>{items}</ol> : <ul key={k}>{items}</ul>
  }
  return pintar(raiz.hijos, clave, ordenada)
}

function tabla(lineas: string[], clave: string): ReactNode {
  const celdas = (l: string) =>
    l
      .trim()
      .replace(/^\||\|$/g, '')
      .split(/(?<!\\)\|/)
      .map((c) => c.trim().replace(/\\\|/g, '|'))
  const [cabeza, , ...filas] = lineas
  return (
    <div className="tabla" key={clave}>
      <table>
        <thead>
          <tr>
            {celdas(cabeza).map((c, i) => (
              <th key={i}>{enLinea(c, `${clave}-h${i}`)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f, j) => (
            <tr key={j}>
              {celdas(f).map((c, i) => (
                <td key={i}>{enLinea(c, `${clave}-${j}-${i}`)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** El índice de la guía: sus títulos de segundo nivel. */
export function indice(markdown: string): { texto: string; ancla: string }[] {
  let codigo = false
  const salida: { texto: string; ancla: string }[] = []
  for (const linea of markdown.split('\n')) {
    if (linea.startsWith('```')) codigo = !codigo
    const m = !codigo && linea.match(/^##\s+(.+)$/)
    if (m) salida.push({ texto: m[1].replace(/[`*]/g, ''), ancla: anclaDe(m[1]) })
  }
  return salida
}

export function Markdown({ texto }: { texto: string }) {
  const lineas = texto.split('\n')
  const bloques: ReactNode[] = []
  let i = 0
  const clave = () => `b${bloques.length}`
  while (i < lineas.length) {
    const linea = lineas[i]
    if (!linea.trim()) {
      i++
      continue
    }
    if (linea.startsWith('```')) {
      const codigo: string[] = []
      i++
      while (i < lineas.length && !lineas[i].startsWith('```')) codigo.push(lineas[i++])
      i++
      bloques.push(
        <pre key={clave()}>
          <code>{codigo.join('\n')}</code>
        </pre>,
      )
      continue
    }
    const titulo = linea.match(/^(#{1,4})\s+(.+)$/)
    if (titulo) {
      const nivel = Math.max(2, titulo[1].length)
      const contenido = enLinea(titulo[2], clave())
      const id = anclaDe(titulo[2])
      bloques.push(nivel === 2 ? <h2 key={clave()} id={id}>{contenido}</h2> : nivel === 3 ? <h3 key={clave()} id={id}>{contenido}</h3> : <h4 key={clave()} id={id}>{contenido}</h4>)
      i++
      continue
    }
    if (linea.startsWith('|')) {
      const filas: string[] = []
      while (i < lineas.length && lineas[i].startsWith('|')) filas.push(lineas[i++])
      bloques.push(tabla(filas, clave()))
      continue
    }
    if (linea.startsWith('>')) {
      const cita: string[] = []
      while (i < lineas.length && lineas[i].startsWith('>')) cita.push(lineas[i++].replace(/^>\s?/, ''))
      bloques.push(<blockquote key={clave()}>{enLinea(cita.join(' '), clave())}</blockquote>)
      continue
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(linea)) {
      const items: string[] = []
      while (i < lineas.length && lineas[i].trim() && (/^\s*([-*]|\d+\.)\s+/.test(lineas[i]) || /^\s+\S/.test(lineas[i]))) items.push(lineas[i++])
      bloques.push(lista(items, clave()))
      continue
    }
    const parrafo: string[] = []
    while (i < lineas.length && lineas[i].trim() && !/^(#{1,4}\s|```|\||>|\s*([-*]|\d+\.)\s)/.test(lineas[i])) parrafo.push(lineas[i++].trim())
    if (!parrafo.length) {
      // Una línea que no encaja en nada: como texto.
      parrafo.push(lineas[i++].trim())
    }
    bloques.push(<p key={clave()}>{enLinea(parrafo.join(' '), clave())}</p>)
  }
  return <>{bloques}</>
}
