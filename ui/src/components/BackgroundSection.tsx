/** «Quitar fondo»: recortar a la persona o quitar el verde, y elegir lo que se ve detrás. */
import { ImagePlus } from '../icons'
import { putBehind } from '../backdropTools'
import { commands } from '../commands'
import { isGap } from '../model/gaps'
import type { Clip } from '../model/timeline'
import { useStore } from '../store'
import { ChromaSection } from './ChromaSection'
import { CutoutSection } from './CutoutSection'
import { CardTabs } from './InspectorParts'

/** Lo que se ve detrás: con el clip en la principal se elige aquí; en una pista, es lo que haya debajo. */
function Behind({ clip }: { clip: Clip }) {
  const main = useStore((s) => s.clips.some((c) => c.id === clip.id && !isGap(c)))
  const order = useStore((s) => s.order)
  const media = useStore((s) => s.media)
  if (!main) return <p className="note">Detrás se ve lo que haya debajo. Para cambiarlo, clic derecho sobre el fondo y «Reemplazar con…».</p>
  const others = order.filter((id) => id !== clip.mediaId && media[id]?.asset && !media[id].info.audioOnly)
  if (!others.length)
    return (
      <button className="secondary" onClick={commands.importVideos} title="Trae la foto o el video que quieres ver detrás">
        <ImagePlus size={13} aria-hidden /> Importar un fondo
      </button>
    )
  return (
    <label className="row switch">
      <span>Poner detrás</span>
      <select value="" onChange={(e) => putBehind(clip.id, e.target.value)}>
        <option value="" disabled>
          Elegir…
        </option>
        {others.map((id) => (
          <option key={id} value={id}>
            {media[id].info.name}
          </option>
        ))}
      </select>
    </label>
  )
}

export function BackgroundSection({ clip }: { clip: Clip }) {
  return (
    <>
      <CardTabs
        id="background"
        label="Cómo quitar el fondo"
        pages={[
          ['person', 'Persona', () => <CutoutSection key={`${clip.id}-${clip.mediaId}`} clip={clip} />, Boolean(clip.cutout?.on)],
          ['color', 'Croma', () => <ChromaSection key={clip.id} clip={clip} />, Boolean(clip.chroma)],
        ]}
      />
      <div className="section-body">
        <Behind clip={clip} />
      </div>
    </>
  )
}
