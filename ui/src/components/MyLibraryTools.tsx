/** Mi biblioteca: exportarla a un archivo, importar la de otra persona (o la que dejó una IA) y quitar lo propio. */
import { Download, Trash2, Upload } from 'lucide-react'
import { useRef } from 'react'
import { addToLibrary, currentLibrary, removeMine, useMyLibrary } from '../myLibrary'
import { platform } from '../platform'
import { notify } from '../store'

export function MyLibraryTools() {
  const input = useRef<HTMLInputElement>(null)
  const { materiales, packs } = useMyLibrary()
  const total = materiales.length + packs.length

  const load = async (file: File | undefined) => {
    if (!file) return
    try {
      const added = addToLibrary(JSON.parse(await file.text()))
      const count = added.materiales + added.packs + added.estilos
      notify(count ? `Biblioteca importada: ${added.materiales} materiales, ${added.packs} estilos de varios textos y ${added.estilos} estilos de texto.` : 'El archivo no traía nada que se pudiera usar.', { kind: count ? 'success' : 'error' })
    } catch {
      notify('Ese archivo no es una biblioteca de Prime Cut Pro.', { kind: 'error' })
    }
  }

  return (
    <details className="my-library">
      <summary>Mi biblioteca{total ? ` · ${total}` : ''}</summary>
      <p className="note">
        Lo que guardas o te deja una IA: materiales, degradados y estilos de varios textos. Para guardar uno, elige dos o más textos en el timeline y usa clic derecho → «Guardar como mi estilo de textos».
      </p>
      <div className="fx-actions">
        <button
          className="secondary"
          onClick={async () => {
            const name = await platform.saveText('mi-biblioteca.json', JSON.stringify(currentLibrary(), null, 2))
            if (name) notify(`Biblioteca guardada en ${name}.`, { kind: 'success' })
          }}
        >
          <Download size={13} aria-hidden /> Exportar
        </button>
        <button className="secondary" onClick={() => input.current?.click()}>
          <Upload size={13} aria-hidden /> Importar
        </button>
        <input ref={input} type="file" accept="application/json,.json" hidden onChange={(e) => void load(e.target.files?.[0]).then(() => (e.target.value = ''))} />
      </div>
      {[...packs.map((p) => ({ kind: 'packs' as const, id: p.id, name: p.name })), ...materiales.map((m) => ({ kind: 'materiales' as const, id: m.id, name: m.name }))].map((x) => (
        <div key={`${x.kind}-${x.id}`} className="my-library-row">
          <span>{x.name}</span>
          <button className="icon" aria-label={`Quitar ${x.name}`} title="Quitar de mi biblioteca" onClick={() => removeMine(x.kind, x.id)}>
            <Trash2 size={13} aria-hidden />
          </button>
        </div>
      ))}
    </details>
  )
}
