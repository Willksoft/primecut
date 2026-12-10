/** La configuración del proyecto abierto (dentro de Configuración): nombre, formato, resolución, fotogramas, logo y archivos. */
import { Copy, Download, FolderInput, ImagePlus, PackageOpen, Upload } from '../icons'
import { useEffect, useState } from 'react'
import { commands } from '../commands'
import { RATIOS } from '../model/compose'
import { MOST_PROJECT_BLUR } from '../model/blur'
import { TAKES_LOGO } from '../model/graphics'
import { duration } from '../model/timeline'
import { collectProject, importProjectLogo, packProject, projectCanvas, renameOpenProject, saveCopy, setPieceLogo, useStore } from '../store'
import { exportInterchange, pickInterchange } from '../interchangeFiles'
import { clock } from './format'
import { Slider } from './Slider'
import { ThemePanel } from './ThemePanel'

export function ProjectSettings() {
  const projectId = useStore((s) => s.projectId)
  const project = useStore((s) => s.project)
  const format = useStore((s) => s.format)
  const clips = useStore((s) => s.clips)
  const items = useStore((s) => s.items)
  const order = useStore((s) => s.order)
  const media = useStore((s) => s.media)
  const [name, setName] = useState(project ?? '')
  useEffect(() => setName(project ?? ''), [project])

  const fps = useStore((s) => s.fps)
  const resolution = useStore((s) => s.resolution)
  const blur = useStore((s) => s.blur)
  const total = duration(clips)
  const size = projectCanvas()
  /** Los del primer video, que es lo que vale mientras no se elija otra cosa. */
  const video = clips.map((c) => media[c.mediaId]?.info).find((i) => i && !i.image && !i.audioOnly)

  const branded = items.filter((i) => i.title?.graphic && TAKES_LOGO.has(i.title.graphic.kind))
  const logo = branded.find((i) => i.title!.graphic!.logo)?.title!.graphic!.logo
  const pictures = order.filter((m) => media[m]?.info.image && !media[m].info.name.startsWith('Base '))
  const missing = order.filter((m) => media[m]?.info.missing).length

  if (!projectId)
    return <p className="note">Abre o crea un proyecto para cambiar su nombre, formato, resolución y fotogramas.</p>

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void renameOpenProject(name)
      }}
    >
      <p className="note project-summary">
        {clock(total)} · {items.length} {items.length === 1 ? 'capa' : 'capas'}
      </p>
      <div className="fields">
        <label htmlFor="project-title">Nombre</label>
        <input id="project-title" type="text" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} onBlur={() => void renameOpenProject(name)} />

        <label htmlFor="project-format">Formato</label>
        <select id="project-format" value={format} onChange={(e) => commands.setFormat(e.target.value as typeof format)}>
          {RATIOS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.id === 'auto' ? 'Como el primer video' : r.label}
            </option>
          ))}
        </select>

        <label htmlFor="project-resolution">Resolución</label>
        <select id="project-resolution" value={resolution} onChange={(e) => useStore.setState({ resolution: Number(e.target.value) })}>
          <option value={0}>Automática{video ? ' (la del video)' : ''}</option>
          <option value={720}>720p (HD)</option>
          <option value={1080}>1080p (Full HD)</option>
          <option value={1440}>1440p (2K)</option>
          <option value={2160}>2160p (4K)</option>
        </select>

        <label htmlFor="project-fps">Fotogramas por segundo</label>
        <select id="project-fps" value={fps} onChange={(e) => useStore.setState({ fps: Number(e.target.value) })}>
          <option value={0}>Automáticos{video ? ` (${Math.round(video.fps * 100) / 100} del video)` : ''}</option>
          {[24, 25, 30, 50, 60].map((v) => (
            <option key={v} value={v}>
              {v} fps
            </option>
          ))}
        </select>
        <p className="note">
          El cuadro mide {size.width}×{size.height}. Resolución y fotogramas se aplican al exportar recodificando.
        </p>

        <label>Tema de la interfaz</label>
        <div className="theme-settings"><ThemePanel /></div>

        <label htmlFor="project-blur">Desenfoque de movimiento</label>
        <div className="value">
          <Slider
            id="project-blur"
            min={0}
            max={Math.round(MOST_PROJECT_BLUR * 100)}
            step={10}
            value={Math.round(blur * 100)}
            onChange={(e) => useStore.setState({ blur: Number(e.target.value) / 100 })}
          />
          <output htmlFor="project-blur">{Math.round(blur * 100)} %</output>
        </div>
        <p className="note">
          Multiplica la estela de todas las capas. 100 % es como siempre; por encima, más desenfoque; 0 %, ninguno.
        </p>

        <label htmlFor="project-logo">Logo</label>
        <select id="project-logo" value={logo && media[logo] ? logo : ''} disabled={!branded.length} onChange={(e) => setPieceLogo(0, { logo: e.target.value || undefined }, true)}>
          <option value="">El de cada pieza</option>
          {pictures.map((m) => (
            <option key={m} value={m}>
              {media[m].info.name}
            </option>
          ))}
        </select>
        <span />
        <button type="button" className="secondary" disabled={!branded.length} onClick={() => void importProjectLogo()}>
          <ImagePlus size={14} /> Importar logo…
        </button>
        <p className="note">
          {branded.length ? `Se pone en las ${branded.length} piezas del proyecto que enseñan una marca.` : 'Este proyecto no tiene piezas con marca.'}
        </p>

        <label>Archivos</label>
        <span>
          {order.length} en el proyecto{missing ? ` · ${missing} sin encontrar` : ''}
        </span>
        <span />
        <button type="button" className="secondary" disabled={!clips.length} onClick={() => void collectProject()}>
          <FolderInput size={14} /> Reunir en una carpeta…
        </button>
        <span />
        <button type="button" className="secondary" disabled={!clips.length} onClick={() => void packProject()} title="Un solo archivo con el proyecto y sus videos, fotos y sonidos: se abre en cualquier equipo">
          <PackageOpen size={14} /> Exportar empaquetado…
        </button>
        <span />
        <button type="button" className="secondary" disabled={!clips.length} onClick={() => void saveCopy()}>
          <Copy size={14} /> Guardar una copia…
        </button>

        <label>Otros editores</label>
        <span>Premiere, DaVinci y Final Cut</span>
        <span />
        <button type="button" className="secondary" disabled={!clips.length} onClick={() => void exportInterchange('xml')} title="XML de Final Cut 7: cortes, pistas, velocidad, volumen y marcadores. Los textos, piezas y efectos no viajan">
          <Upload size={14} /> Guardar XML…
        </button>
        <span />
        <button type="button" className="secondary" disabled={!clips.length} onClick={() => void exportInterchange('edl')} title="Lista de cortes: una pista de video y dos de sonido">
          <Upload size={14} /> Guardar EDL…
        </button>
        <span />
        <button type="button" className="secondary" onClick={pickInterchange} title="Abre un XML o una EDL de otro editor en un proyecto nuevo">
          <Download size={14} /> Traer XML o EDL…
        </button>
      </div>
    </form>
  )
}
