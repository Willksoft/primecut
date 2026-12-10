import { useState } from 'react'
import { commands } from '../commands'
import { renameSequence } from '../sequences'
import { renameTrack, useStore } from '../store'
import { Sheet } from './Sheet'

type Naming = { kind: 'clip'; id: number } | { kind: 'sequence'; id: number } | { kind: 'track'; lane: number }

/** Cambia el nombre de un elemento del timeline o de una pista. Vacío = el de siempre. */
export function RenameDialog() {
  const naming = useStore((s) => s.naming)
  const clips = useStore((s) => s.clips)
  const items = useStore((s) => s.items)
  const tracks = useStore((s) => s.tracks)
  const sequences = useStore((s) => s.sequences)
  if (!naming) return null
  const clip = naming.kind === 'clip' ? [...clips, ...items].find((c) => c.id === naming.id) : undefined
  const current =
    naming.kind === 'clip' ? (clip?.name ?? '') : naming.kind === 'sequence' ? (sequences.find((s) => s.id === naming.id)?.name ?? '') : (tracks[naming.lane]?.name ?? '')
  return <RenameForm naming={naming} current={current} />
}

function RenameForm({ naming, current }: { naming: Naming; current: string }) {
  const [name, setName] = useState(current)
  return (
    <Sheet
      title="Cambiar nombre"
      action="Guardar"
      onSubmit={() => {
        if (naming.kind === 'clip') commands.renameClip(naming.id, name)
        else if (naming.kind === 'sequence') renameSequence(naming.id, name)
        else renameTrack(naming.lane, name)
        useStore.setState({ dialog: null, naming: null })
      }}
    >
      <div className="fields">
        <label htmlFor="rename-name">Nombre</label>
        <input
          id="rename-name"
          type="text"
          maxLength={60}
          value={name}
          placeholder="El de siempre"
          autoFocus
          onChange={(e) => setName(e.target.value)}
        />
        {naming.kind !== 'sequence' && <p className="note">Si lo dejas vacío, vuelve el nombre automático.</p>}
      </div>
    </Sheet>
  )
}
