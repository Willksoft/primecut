import type { Metadata } from 'next'
import Link from 'next/link'
import { PaginaTexto } from '@/components/PaginaTexto'
import { ayuda, GRUPOS, paginas } from '@/lib/documentacion'
import { sitio } from '@/lib/sitio'

export const metadata: Metadata = {
  title: 'Documentación',
  description: `Toda la documentación de ${sitio.nombre}: la ayuda de la aplicación paso a paso, el manual, cómo crear e instalar packs de textos, efectos, transiciones, animaciones y sonidos, plugins, LUTs y cómo usarla con una IA.`,
  alternates: { canonical: '/docs' },
}

export default function Documentacion() {
  const temas = ayuda.reduce((n, s) => n + s.temas.length, 0)
  return (
    <PaginaTexto
      titulo="Documentación"
      miga="Documentación"
      ruta="/docs"
      entrada={
        <>
          La ayuda de la aplicación ({temas} temas), el manual, cómo crear y compartir packs y plugins, y las guías para usarla con
          una IA. Es la misma que viaja con la aplicación y con el <a href={sitio.repositorio}>código abierto</a>.
        </>
      }
    >
      <p>
        <strong>¿Empiezas?</strong> <Link href={`/docs/${ayuda[0].slug}`}>Primeros pasos</Link>. <strong>¿Quieres crear
        packs o plugins?</strong> <Link href="/docs/biblioteca">Biblioteca, packs y plugins</Link>. <strong>¿Con una IA?</strong>{' '}
        <Link href="/docs/ia">Por dónde entra cada IA</Link>.
      </p>
      {GRUPOS.map((grupo) => (
        <section key={grupo.id} aria-labelledby={`grupo-${grupo.id}`}>
          <h2 id={`grupo-${grupo.id}`}>{grupo.nombre}</h2>
          <p>{grupo.texto}</p>
          <ul className="docs-lista">
            {grupo.id === 'ayuda'
              ? ayuda.map((s) => (
                  <li key={s.slug}>
                    <Link href={`/docs/${s.slug}`}>{s.nombre}</Link>
                    <span>{s.temas.map((t) => t.title).slice(0, 4).join(' · ')}{s.temas.length > 4 ? ` y ${s.temas.length - 4} más` : ''}</span>
                  </li>
                ))
              : paginas
                  .filter((p) => p.grupo === grupo.id)
                  .map((p) => (
                    <li key={p.slug}>
                      <Link href={`/docs/${p.slug}`}>{p.titulo}</Link>
                      {p.resumen ? <span>{p.resumen}</span> : null}
                    </li>
                  ))}
          </ul>
        </section>
      ))}
    </PaginaTexto>
  )
}
