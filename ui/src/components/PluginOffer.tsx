/**
 * «¿Instalar este plugin?»: sale al abrir un .pcp con doble clic (con la aplicación cerrada o ya abierta). Enseña lo
 * que trae (nombre, autor, versión, qué hace y su vista previa), si actualiza uno que ya tenías y lo que no vale, y
 * solo lo instala si se acepta. Un plugin no ejecuta código: solo combina lo que ya trae la aplicación.
 */
import { useEffect, useRef, useState } from 'react'
import { useFarewell } from '../farewell'
import { Plug } from '../icons'
import { valuesOf, type PluginDef } from '../model/plugins'
import { checkPlugins, readPluginText, reportInstalled, installPlugins, type Installed } from '../plugin-files'
import type { PluginFileText } from '../platform'
import { useStore } from '../store'
import { Preview, usePhotos } from './PluginControls'

let counter = 0

interface Offer {
  key: number
  file: string
  raws: unknown[]
  check: Installed
}

function offerOf(opened: PluginFileText): Offer {
  const name = opened.file.split(/[\\/]/).pop() || opened.file
  const key = ++counter
  if (opened.problem) return { key, file: name, raws: [], check: { plugins: [], rejected: [`${name} ${opened.problem}`], updates: [] } }
  const { raws, problem } = readPluginText(opened.text, name)
  return { key, file: name, raws, check: problem ? { plugins: [], rejected: [problem], updates: [] } : checkPlugins(raws) }
}

function Card({ plugin }: { plugin: PluginDef }) {
  const photos = usePhotos()
  const by = [plugin.autor && `de ${plugin.autor}`, plugin.version && `versión ${plugin.version}`].filter(Boolean).join(' · ')
  return (
    <div className="plugin-offer-card">
      <Preview plugin={plugin} values={valuesOf(plugin)} photos={photos} />
      <div>
        <strong>{plugin.nombre}</strong>
        <span>{by || plugin.grupo}</span>
        {plugin.descripcion && <p>{plugin.descripcion}</p>}
      </div>
    </div>
  )
}

function Question({ offer, onDone }: { offer: Offer; onDone: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const yes = useRef<HTMLButtonElement>(null)
  useFarewell(dialog)
  useEffect(() => {
    dialog.current!.showModal()
    yes.current?.focus()
  }, [offer])
  const { plugins, rejected, updates } = offer.check
  const install = () => {
    const done = installPlugins(offer.raws)
    reportInstalled(done)
    // Se abre el módulo «Plugins» para verlos (los recién instalados salen los primeros).
    if (done.plugins.length) useStore.setState({ section: 'plugins' })
    onDone()
  }
  const title = !plugins.length ? 'No se puede instalar' : updates.length === plugins.length ? (plugins.length === 1 ? '¿Actualizar este plugin?' : '¿Actualizar estos plugins?') : plugins.length === 1 ? '¿Instalar este plugin?' : `¿Instalar estos ${plugins.length} plugins?`
  return (
    <dialog ref={dialog} className="glass sheet plugin-offer" aria-labelledby="plugin-offer-title" onClose={onDone}>
      <div className="plugin-offer-head">
        <span className="plugin-offer-icon">
          <Plug size={20} />
        </span>
        <div>
          <h2 id="plugin-offer-title">{title}</h2>
          <span>{offer.file}</span>
        </div>
      </div>
      <div className="sheet-body">
        {plugins.slice(0, 6).map((p) => (
          <Card key={p.id} plugin={p} />
        ))}
        {plugins.length > 6 && <p className="plugin-about">Y {plugins.length - 6} más.</p>}
        {updates.length > 0 && (
          <ul className="plugin-offer-notes">
            {updates.slice(0, 4).map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        )}
        {rejected.length > 0 && (
          <ul className="plugin-problems">
            {rejected.slice(0, 4).map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        )}
        <p className="plugin-offer-safe">Los plugins no ejecutan código: solo combinan animaciones, piezas y transiciones de Prime Cut Pro, y se revisan antes de entrar.</p>
      </div>
      <footer>
        <button className="secondary" onClick={onDone}>
          {plugins.length ? 'Cancelar' : 'Cerrar'}
        </button>
        {plugins.length > 0 && (
          <button ref={yes} className="primary" onClick={install}>
            {updates.length === plugins.length ? 'Actualizar' : 'Instalar'}
          </button>
        )}
      </footer>
    </dialog>
  )
}

/** La pregunta por un .pcp abierto (llega al abrirse uno: ver PluginOpened.tsx). */
export default function PluginOffer({ opened, onDone }: { opened: PluginFileText; onDone: () => void }) {
  const [offer] = useState(() => offerOf(opened))
  return <Question key={offer.key} offer={offer} onDone={onDone} />
}
