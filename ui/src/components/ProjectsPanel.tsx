/** «Proyectos»: los listos para usar, las postales con tus fotos y los que guardes tú. */
import { Images, Plus, Trash2, Wand2 } from 'lucide-react'
import { useState } from 'react'
import { commands } from '../commands'
import type { Material } from '../model/template'
import { removeTemplate, templatePictures, templateTexts, useMyTemplates } from '../myTemplates'
import { applyMine, saveMyTemplate, useStore } from '../store'
import { isBlank } from '../model/background'
import { ProjectGallery } from './ProjectGallery'
import { ModuleHeader } from './ModuleHeader'

/** Las postales se montan con lo que haya en la biblioteca; sin nada, se pide importar. */
function postcards(): void {
  const { order, media } = useStore.getState()
  const files = order.map((id) => media[id].info).filter((info) => !info.missing && !info.name.startsWith('Base '))
  const shots = files.filter((info) => !info.audioOnly)
  if (!shots.length) return void commands.importVideos()
  const song = files.find((info) => info.audioOnly)
  const material = (id: string): Material => {
    const info = media[id].info
    return { id, duration: info.duration, width: info.width, height: info.height, image: Boolean(info.image) }
  }
  void commands.applyTemplate({
    shots: shots.map((i) => material(i.id)),
    music: song ? material(song.id) : undefined,
    left: 'moving postcards',
    right: 'from',
    title: 'SWITZERLAND',
    color: '#f0000c',
  })
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function ProjectsPanel({ filter = '', onFilter }: { filter?: string; onFilter?: (value: string) => void }) {
  const mine = useMyTemplates((s) => s.list)
  const empty = useStore((s) => isBlank(s.clips, s.items))
  const [swap, setSwap] = useState(true)
  const wanted = plain(filter.trim())
  const myProjects = mine.filter((template) => !wanted || plain(template.name).includes(wanted))

  return (
    <>
      <ModuleHeader title="Proyectos" search={filter} onSearch={(value) => onFilter?.(value)} searchPlaceholder="Buscar un proyecto" />
      <p className="note">Abre uno y quedan todas sus piezas en el timeline. Pasa el cursor para verlo.</p>
      <ProjectGallery search={filter} />
      <div className="ready-actions">
        <button className="secondary" onClick={postcards} title="13 s con tus videos y fotos: columnas, barras, título que se descifra y cortes al ritmo">
          <Images size={14} /> Postales con mis fotos
        </button>
        <button className="secondary" onClick={() => useStore.setState({ dialog: 'motion' })} title="Escenas, textos, clics, cortinas y sonidos, montados solos">
          <Wand2 size={14} /> A mi manera
        </button>
        <button className="secondary" disabled={empty} onClick={() => saveMyTemplate('')}>
          <Plus size={14} /> Guardar este montaje
        </button>
      </div>
      {myProjects.length > 0 && (
        <>
          <h3>Mis proyectos base</h3>
          <label className="row switch">
            <span>Con mis videos y fotos</span>
            <input type="checkbox" role="switch" checked={swap} onChange={() => setSwap(!swap)} />
          </label>
          {myProjects.map((t) => (
            <div key={t.name} className="scene">
              <div className="template-head">
                <button className="scene-name" onClick={() => void applyMine(t.file, templateTexts(t.file), swap)}>
                  <strong>{t.name}</strong>
                  <span>
                    {templateTexts(t.file).length} textos · {templatePictures(t.file).length} videos o fotos
                  </span>
                </button>
                <button className="icon" aria-label={`Borrar ${t.name}`} title="Borrar" onClick={() => removeTemplate(t.name)}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </>
      )}
    </>
  )
}
