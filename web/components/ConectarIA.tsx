'use client'

import { useId, useRef, useState } from 'react'
import { Agent } from '@/components/glifos'
import { Copiar } from '@/components/Copiar'
import { agentes } from '@/components/LogosAgentes'
import type { Idioma } from '@/lib/i18n'
import { conectar, orden, PROGRAMAS } from '@/lib/textos/conectar'
import './conectar.css'

/** Se elige el programa de IA y sale el texto que hay que pegarle, con los pasos que siguen. */
export function ConectarIA({ lang }: { lang: Idioma }) {
  const x = conectar[lang]
  const [activo, setActivo] = useState(0)
  const id = useId()
  const botones = useRef<(HTMLButtonElement | null)[]>([])
  const programa = PROGRAMAS[activo]
  const nombre = programa.nombre || x.tuIa
  const laOrden = orden(programa.orden)
  const encargo = x.encargo(nombre, laOrden)

  const ir = (i: number) => {
    const n = (i + PROGRAMAS.length) % PROGRAMAS.length
    setActivo(n)
    botones.current[n]?.focus()
  }

  return (
    <div className="conectar">
      <div className="conectar__programas" role="tablist" aria-label={x.elige}>
        {PROGRAMAS.map((p, i) => {
          const Logo = agentes.find((a) => a.nombre === p.logo)?.Logo
          return (
            <button
              key={p.id}
              ref={(el) => {
                botones.current[i] = el
              }}
              role="tab"
              id={`${id}-pestana-${i}`}
              aria-selected={i === activo}
              aria-controls={`${id}-panel`}
              tabIndex={i === activo ? 0 : -1}
              onClick={() => setActivo(i)}
              onKeyDown={(e) => {
                const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
                if (!paso) return
                e.preventDefault()
                ir(activo + paso)
              }}
            >
              {Logo ? <Logo className="logo-agente" aria-hidden="true" /> : <Agent className="logo-agente" aria-hidden="true" />}
              {p.nombre || x.otra}
            </button>
          )
        })}
      </div>

      <ol className="conectar__pasos" id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-pestana-${activo}`}>
        <li>
          <div className="conectar__titulo">
            <h2>{x.paso1(nombre)}</h2>
            <Copiar texto={encargo} etiquetas={x} que={x.paso1(nombre)} clase="boton boton--holo boton--chico" />
          </div>
          <pre className="conectar__texto" tabIndex={0}>
            {encargo}
          </pre>
          <p className="conectar__nota">{x.notas[programa.id]}</p>
          <details className="conectar__mano">
            <summary>{x.aMano}</summary>
            <p>{x.aManoTexto}</p>
            <div className="conectar__linea">
              <code>{laOrden}</code>
              <Copiar texto={laOrden} etiquetas={x} que={x.aMano} />
            </div>
          </details>
        </li>
        <li>
          <h2>{x.paso2(nombre)}</h2>
          <p>{x.paso2Texto}</p>
        </li>
        <li>
          <h2>{x.paso3}</h2>
          <div className="conectar__linea">
            <span>{x.paso3Ejemplo}</span>
            <Copiar texto={x.paso3Ejemplo} etiquetas={x} que={x.paso3} />
          </div>
        </li>
      </ol>
    </div>
  )
}
