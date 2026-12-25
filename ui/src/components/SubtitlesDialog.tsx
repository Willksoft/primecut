import { Download, FileDown, FileUp, Mic } from '../icons'
import { useEffect, useRef, useState } from 'react'
import { allCaptionLooks, CAPTION_GROUPS, captionKind } from '../model/captionlooks'
import { parseSrt } from '../model/srt'
import { hosted, platform } from '../platform'
import { notify, saveSubtitles, setSubtitles, subtitles, transcribe, useStore } from '../store'
import { Sheet } from './Sheet'
import { TranslateRow } from './TranslateRow'

/** Subtítulos: escribirlos solos, traerlos de un .srt o guardarlos. */
export function SubtitlesDialog() {
  const [language, setLanguage] = useState('es')
  const [style, setStyle] = useState('sub-karaoke')
  const [color, setColor] = useState('#c6f432')
  const [model, setModel] = useState<{ ready: boolean; name: string; megabytes: number } | null>(null)
  const [downloading, setDownloading] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const count = useStore((s) => s.items.filter((i) => i.title?.subtitle).length)
  const close = () => useStore.setState({ dialog: null })

  useEffect(() => {
    void platform.speechModel().then(setModel)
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
    close()
    if (!cues.length) return notify('Ese archivo no tiene subtítulos que se puedan leer.', { kind: 'error' })
    const added = setSubtitles(cues)
    notify(`${added} subtítulos añadidos.`, { kind: 'success' })
  }

  return (
    <Sheet
      title="Subtítulos"
      action="Escribir solos"
      disabled={!model?.ready}
      aside={count ? `${count} en el timeline` : undefined}
      onSubmit={() => void transcribe(language, style, color)}
    >
      <div className="fields">
        <label htmlFor="language">Idioma de la voz</label>
        <div>
          <select id="language" value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="es">Español</option>
            <option value="en">Inglés</option>
            <option value="pt">Portugués</option>
            <option value="fr">Francés</option>
            <option value="auto">Detectar</option>
          </select>
        </div>
        <label htmlFor="caption-style">Estilo</label>
        <div>
          <select id="caption-style" value={style} onChange={(e) => setStyle(e.target.value)}>
            <option value="">Frases normales</option>
            {CAPTION_GROUPS.map((group) => (
              <optgroup key={group} label={group}>
                {allCaptionLooks()
                  .filter((l) => l.group === group)
                  .map((l) => (
                    <option key={l.id} value={captionKind(l.id)}>
                      {l.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
        {style && (
          <>
            <label htmlFor="caption-color">Color de realce</label>
            <div>
              <input id="caption-color" type="color" value={color} onChange={(e) => setColor(e.target.value)} />
            </div>
          </>
        )}
        {count > 0 && <TranslateRow />}
      </div>
      {!hosted && <p className="summary">Escribirlos solos usa el reconocimiento de voz de la aplicación de Windows. Aquí, en el navegador, puedes traerlos de un .srt.</p>}
      {hosted && model && !model.ready && (
        <>
          <p className="summary">
            Para escribirlos solos, sin internet después, hace falta descargar una vez el modelo de voz «{model.name}» (
            {model.megabytes} MB, de huggingface.co).
          </p>
          <div className="choices">
            <button type="button" className="secondary" disabled={downloading} onClick={() => void download()}>
              <Download size={14} /> {downloading ? 'Descargando…' : 'Descargar modelo'}
            </button>
          </div>
        </>
      )}
      {model?.ready && (
        <p className="summary">
          <Mic size={13} /> La transcripción se hace en tu equipo y puede tener errores. Sustituye a los subtítulos que haya.
        </p>
      )}
      <div className="choices">
        <button type="button" className="secondary" disabled={!model?.ready} onClick={() => useStore.setState({ dialog: 'wordcut' })}>
          Cortar por el texto…
        </button>
        <button type="button" className="secondary" disabled={!model?.ready} onClick={() => useStore.setState({ dialog: 'takes' })}>
          Elegir la mejor toma…
        </button>
        <button type="button" className="secondary" onClick={() => file.current?.click()}>
          <FileUp size={14} /> Importar .srt
        </button>
        <button type="button" className="secondary" disabled={!subtitles().length} onClick={() => void saveSubtitles()}>
          <FileDown size={14} /> Guardar .srt
        </button>
        <button
          type="button"
          className="secondary"
          disabled={!count}
          onClick={() => {
            setSubtitles([])
            close()
          }}
        >
          Quitar todos
        </button>
      </div>
      <input
        ref={file}
        type="file"
        accept=".srt"
        hidden
        onChange={(e) => {
          const chosen = e.target.files?.[0]
          if (chosen) void load(chosen)
        }}
      />
    </Sheet>
  )
}
