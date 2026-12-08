'use client'

import Link from 'next/link'
import { useDeferredValue, useId, useMemo, useState } from 'react'
import type { Resultado } from '@/lib/documentacion'
import type { Idioma } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { textosDocs } from '@/lib/textos/docs'

/** Sin tildes ni mayúsculas, para que «subtitulos» encuentre «Subtítulos». */
const normal = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

const MAXIMO = 40

/** Busca entre las páginas, los temas de la ayuda y los apartados del manual, en el idioma de la página. */
export function BuscadorDocs({ lang, entradas }: { lang: Idioma; entradas: Resultado[] }) {
  const x = textosDocs[lang]
  const id = useId()
  const [consulta, setConsulta] = useState('')
  const buscada = useDeferredValue(consulta)
  const indice = useMemo(() => entradas.map((e) => ({ e, titulo: normal(e.titulo), resto: normal(`${e.texto} ${e.donde}`) })), [entradas])

  const resultados = useMemo(() => {
    const palabras = normal(buscada).split(/\s+/).filter(Boolean)
    if (!palabras.length) return []
    return indice
      .filter(({ titulo, resto }) => palabras.every((p) => titulo.includes(p) || resto.includes(p)))
      .map(({ e, titulo }) => ({ e, puntos: palabras.filter((p) => titulo.includes(p)).length * 2 + (titulo.startsWith(palabras[0]) ? 1 : 0) }))
      .sort((a, b) => b.puntos - a.puntos)
      .map(({ e }) => e)
  }, [buscada, indice])

  const hayConsulta = buscada.trim() !== ''

  return (
    <div className="docs-buscador">
      <label htmlFor={id} className="docs-buscador__etiqueta">
        {x.buscar}
      </label>
      <input
        id={id}
        type="search"
        className="docs-buscador__campo"
        placeholder={x.buscarEjemplo}
        value={consulta}
        onChange={(e) => setConsulta(e.target.value)}
        autoComplete="off"
        spellCheck={false}
      />
      {hayConsulta && (
        <div className="docs-buscador__resultados" role="region" aria-live="polite" aria-label={x.resultados(resultados.length)}>
          {resultados.length === 0 ? (
            <p className="docs-buscador__vacio">{x.sinResultados(buscada.trim())}</p>
          ) : (
            <>
              <p className="docs-buscador__cuenta">{x.resultados(resultados.length)}</p>
              <ul>
                {resultados.slice(0, MAXIMO).map((r) => (
                  <li key={r.ruta}>
                    <Link href={ruta(lang, r.ruta)}>
                      <span className="docs-buscador__titulo">{r.titulo}</span>
                      {r.donde && <span className="docs-buscador__donde">{r.donde}</span>}
                      {r.texto && <span className="docs-buscador__texto">{r.texto}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}
