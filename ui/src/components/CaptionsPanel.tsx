/** El módulo «Subtítulos»: escribirlos solos, traerlos de un .srt, guardarlos y elegir entre decenas de plantillas. */
import { Download, FileDown, FileUp, Mic } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { captionLook, setCaptions, useCaptions } from '../captionsUi'
import { drawGraphic } from '../media/graphics'
import { SIDE } from '../media/sample'
import { allCaptionLooks, CAPTION_POSITIONS, captionKind } from '../model/captionlooks'
import { captionTitle, evenTimes } from '../model/captions'
import { parseSrt } from '../model/srt'
import { hosted, platform } from '../platform'
import { notify, restyleSubtitles, saveSubtitles, setSubtitles, transcribe, useStore } from '../store'
import { ALL, Catalog, filterChoices, groupNames } from './Catalog'
import { ModuleHeader } from './ModuleHeader'
import { Tile } from './Tile'

const LANGUAGES: [string, string][] = [
  ['es', 'Español'],
  ['en', 'Inglés'],
  ['pt', 'Portugués'],
  ['fr', 'Francés'],
  ['auto', 'Detectar'],
]

const SAMPLE = 'Cada palabra a su tiempo'

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function CaptionsPanel({ filter = '', onFilter }: { filter?: string; onFilter?: (value: string) => void }) {
  const choice = useCaptions()
  const count = useStore((s) => s.items.filter((i) => i.title?.subtitle).length)
  const hasVideo = useStore((s) => s.clips.length > 0)
  const [group, setGroup] = useState(ALL)
  const [model, setModel] = useState<{ ready: boolean; name: string; megabytes: number } | null>(null)
  const [downloading, setDownloading] = useState(false)
  const file = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void platform.speechModel().then(setModel, () => setModel(null))
  }, [])

  const download = async () => {
    setDownloading(true)
    try {
      await platform.downloadSpeechModel()
      setModel(await platform.speechModel())
    } catch (e) {
      notify((e as Error).message, { kind: 'error' })
    } finally {
      setDownloading(false)
    }
  }

  const load = async (chosen: File) => {
    const cues = parseSrt(await chosen.text())
    if (!cues.length) return notify('Ese archivo no tiene subtítulos que se puedan leer.', { kind: 'error' })
    const added = setSubtitles(cues)
    // Un .srt trae frases, no palabras: con la plantilla elegida se reparten por igual.
    if (choice.kind) restyleSubtitles(choice.kind, captionLook(choice))
    notify(`${added} subtítulos añadidos con la plantilla elegida.`, { kind: 'success' })
  }

  const pick = (kind: string) => {
    setCaptions({ kind })
    if (count) {
      const changed = restyleSubtitles(kind, captionLook({ ...choice, kind }))
      notify(`Plantilla cambiada en ${changed} subtítulos. Ctrl+Z la deshace.`, { kind: 'success' })
    }
  }

  const all = allCaptionLooks()
  const wanted = plain(filter.trim())
  const looks = all.filter((look) => !wanted || plain(`${look.name} ${look.group} ${look.hint ?? ''}`).includes(wanted))

  return (
    <>
      <ModuleHeader
        title="Subtítulos"
        count={count || all.length}
        search={filter}
        onSearch={(value) => onFilter?.(value)}
        searchPlaceholder={`Buscar entre ${all.length} plantillas`}
        filterOptions={filterChoices(groupNames(all))}
        filterValue={group}
        onFilter={setGroup}
        action={
          <button className="primary" disabled={!hasVideo || !model?.ready} onClick={() => void transcribe(choice.language, choice.kind, choice.accent, captionLook(choice))} title={model?.ready ? 'Escucha el video y pone los subtítulos con la plantilla elegida' : 'Falta el modelo de voz'}>
            <Mic size={14} aria-hidden /> Escribir
          </button>
        }
      />
      <p className="note">
        {count ? `${count} subtítulos en el timeline: elige una plantilla y se cambian todos.` : 'Elige una plantilla y pulsa «Escribir»: se escucha la voz del video y salen palabra por palabra.'}
      </p>
      <div className="fx-actions">
        <button className="secondary" onClick={() => file.current?.click()}>
          <FileUp size={14} aria-hidden /> Importar .srt
        </button>
        <button className="secondary" disabled={!count} onClick={() => void saveSubtitles()}>
          <FileDown size={14} aria-hidden /> Guardar .srt
        </button>
        <input
          ref={file}
          type="file"
          accept=".srt,text/plain"
          hidden
          onChange={(e) => {
            const chosen = e.target.files?.[0]
            if (chosen) void load(chosen)
            e.target.value = ''
          }}
        />
      </div>
      {hosted && model && !model.ready && (
        <p className="note">
          Para escribirlos solos hace falta el modelo de voz ({model.megabytes} MB, se baja una vez y funciona sin conexión).{' '}
          <button className="secondary" disabled={downloading} onClick={() => void download()}>
            <Download size={13} aria-hidden /> {downloading ? 'Descargando…' : `Descargar (${model.megabytes} MB)`}
          </button>
        </p>
      )}

      <div className="fields caption-fields">
        <label htmlFor="caption-language">Idioma de la voz</label>
        <select id="caption-language" value={choice.language} onChange={(e) => setCaptions({ language: e.target.value })}>
          {LANGUAGES.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <label htmlFor="caption-accent">Color de realce</label>
        <input id="caption-accent" type="color" value={choice.accent} onChange={(e) => setCaptions({ accent: e.target.value })} onBlur={() => count && restyleSubtitles(choice.kind, captionLook(choice))} />
        <label htmlFor="caption-text">Color del texto</label>
        <input id="caption-text" type="color" value={choice.text} onChange={(e) => setCaptions({ text: e.target.value })} onBlur={() => count && restyleSubtitles(choice.kind, captionLook(choice))} />
        <label>Altura</label>
        <div className="segmented" role="group" aria-label="Altura de los subtítulos">
          {([['auto', 'Auto'], ...CAPTION_POSITIONS.map(([id, name]) => [id, name])] as [string, string][]).map(([id, name]) => (
            <button
              key={id}
              type="button"
              aria-pressed={choice.place === id}
              onClick={() => {
                setCaptions({ place: id as typeof choice.place })
                if (count) restyleSubtitles(choice.kind, captionLook({ ...choice, place: id as typeof choice.place }))
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <Catalog
        kind="caption"
        entries={looks}
        chosen={group}
        onChosen={setGroup}
        resetKey={filter}
        render={(look) => {
          const kind = captionKind(look.id)
          const title = captionTitle(kind, SAMPLE, evenTimes(SAMPLE, 2.6), { accent: choice.accent, text: choice.text, y: 0.5 }, false)
          const small = { ...title, graphic: { ...title.graphic!, size: 1.1 } }
          return (
            <Tile
              key={look.id}
              name={look.name}
              hint={look.hint}
              fav={['caption', look.id]}
              pressed={choice.kind === kind}
              loop
              rest={1}
              onClick={() => pick(kind)}
              paint={(g, time) => {
                g.fillStyle = '#16161a'
                g.fillRect(0, 0, SIDE, SIDE)
                drawGraphic(g, small, { width: SIDE, height: SIDE }, (time % 3.6) + 0.1)
              }}
            />
          )
        }}
      />
    </>
  )
}
