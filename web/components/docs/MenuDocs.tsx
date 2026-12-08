import Link from 'next/link'
import { grupos, paginas } from '@/lib/documentacion'
import type { Idioma } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { textosDocs } from '@/lib/textos/docs'

/** El menú lateral: todos los documentos por grupos. La referencia para IA (muy larga) va plegada salvo si estás en ella. */
export function MenuDocs({ lang, actual }: { lang: Idioma; actual: string }) {
  const x = textosDocs[lang]
  return (
    <nav className="docs__menu" aria-label={x.menu}>
      <Link href={ruta(lang, '/documentacion')} className="docs__menu-inicio">
        {x.titulo}
      </Link>
      {grupos.map((g) => {
        const lista = (
          <ul>
            {g.paginas.map((slug) => (
              <li key={slug}>
                <Link href={ruta(lang, `/documentacion/${slug}`)} aria-current={slug === actual ? 'page' : undefined}>
                  {paginas[slug][lang].titulo}
                </Link>
              </li>
            ))}
          </ul>
        )
        return g.id === 'referencia' ? (
          <details key={g.id} className="docs__menu-grupo" open={g.paginas.includes(actual)}>
            <summary>{x.grupos[g.id]}</summary>
            {lista}
          </details>
        ) : (
          <div key={g.id} className="docs__menu-grupo">
            <p className="docs__menu-titulo">{x.grupos[g.id]}</p>
            {lista}
          </div>
        )
      })}
    </nav>
  )
}
