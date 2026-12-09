import { useEffect, useRef, useState } from 'react'
import { createProject, renameProject, useStore } from '../store'
import { Sheet } from './Sheet'
import { locale, tr } from '../i18n/lang'

const today = () =>
  `${tr('Proyecto')} ${new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(Date.now())}`

/** Pide el nombre de un proyecto nuevo o el nuevo nombre de uno. */
export function NameDialog({ mode }: { mode: 'newProject' | 'renameProject' }) {
  const renaming = useStore((s) => s.renaming)
  const current = useStore((s) => s.projects.find((p) => p.id === s.renaming)?.name ?? s.project)
  const [name, setName] = useState(() => (mode === 'renameProject' ? (current ?? '') : today()))
  const input = useRef<HTMLInputElement>(null)

  // Escribir directamente: el texto queda seleccionado.
  useEffect(() => input.current!.select(), [])

  return (
    <Sheet
      title={mode === 'newProject' ? 'Proyecto nuevo' : 'Cambiar nombre'}
      action={mode === 'newProject' ? 'Crear' : 'Guardar'}
      disabled={!name.trim()}
      onSubmit={() => {
        if (mode === 'newProject') void createProject(name.trim())
        else if (renaming) void renameProject(renaming, name.trim())
      }}
    >
      <div className="fields">
        <label htmlFor="project-name">Nombre</label>
        <input id="project-name" ref={input} type="text" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
    </Sheet>
  )
}
