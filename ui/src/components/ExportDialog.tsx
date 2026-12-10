import { AudioLines, FolderOpen, Video } from '../icons'
import { useState, useMemo } from 'react'
import { CHAPTER_FORMATS, chapterList, chaptersFor } from '../model/chapters'
import { exportName } from '../model/export-name'
import {
  CODEC_NAMES,
  estimateBytes,
  FORMATS,
  isAudioOnly,
  LOUDNESS_TARGETS, canSurround,
  HDR_FORMATS, keepsAlpha,
  PRESETS,
  SIZES,
  withFormat,
  type ExportMode,
  type ExportSettings,
  type Quality,
} from '../model/export'
import { duration, length } from '../model/timeline'
import { platform } from '../platform'
import { usePrefs } from '../preferences'
import { exportProblem, exportVideo, hdrProblem, hdrReach, projectCanvas, queueExport, runQueue, transparencyProblem, unqueue, useStore, wholeTimeline } from '../store'
import { clock } from './format'
import { saveLottie } from '../lottieSave'
import { Sheet } from './Sheet'
import { Slider } from './Slider'

const bytes = (value: number) =>
  value > 1e9 ? `${(value / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(value / 1e6))} MB`

/** Lo que define un preajuste (el nombre y la carpeta no cuentan). */
const shape = (s: ExportSettings) => JSON.stringify({ ...s, name: '', folder: '' })

const folderOf = (path: string) => path.replace(/[\\/][^\\/]*$/, '')

export function ExportDialog() {
  const problem = useStore(exportProblem)
  // Dentro de un compuesto se exporta el proyecto entero: se miden sus clips, no los de dentro.
  const inside = useStore((s) => s.nest.length)
  const open = useStore((s) => s.clips)
  const clips = useMemo(() => (inside ? wholeTimeline().clips : open), [inside, open])
  const media = useStore((s) => s.media)
  const project = useStore((s) => s.project)
  const connected = useStore((s) => s.items.length > 0)
  const last = useStore((s) => s.settings)

  const first = media[clips.find((c) => c.mediaId)?.mediaId ?? '']?.info
  const blocked = (mode: ExportMode) => (mode !== 'full' && Boolean(problem)) || (mode === 'instant' && connected)

  const [settings, setSettings] = useState<ExportSettings>(() => ({
    ...(blocked(last.mode) ? PRESETS[2].settings : last),
    name: exportName(project, clips.flatMap((c) => (media[c.mediaId] ? [media[c.mediaId].info] : []))),
    // La base negra vive en una carpeta interna: ahí no se proponen los videos.
    folder: last.folder || usePrefs.getState().exportFolder || (first?.path && !/[\\/]Generados[\\/]/.test(first.path) ? folderOf(first.path) : ''),
  }))
  // Lo que no puede conservar el alfa se avisa aquí, antes de pulsar Exportar.
  const alphaProblem = useStore((s) => (settings.transparent ? transparencyProblem(s) : null))
  // La opción de HDR solo sale con videos HDR en el montaje.
  const hasHdr = useStore((s) => [...s.clips, ...s.items].some((c) => s.media[c.mediaId]?.info.hdr))
  const hdrWhy = useStore((s) => (hasHdr ? hdrProblem(s) : null))
  const hdrPart = useStore((s) => hasHdr && hdrReach(s) === 'parte')
  // La imagen que hay ahora en el visor sirve de portada.
  const [copied, setCopied] = useState(false)
  const [poster] = useState(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('.stage canvas')
    return canvas?.width ? canvas.toDataURL('image/jpeg', 0.7) : ''
  })

  const change = (next: Partial<ExportSettings>) => setSettings((s) => ({ ...s, ...next }))
  /** Cambiar cualquier ajuste de video obliga a recodificar. */
  const video = (next: Partial<ExportSettings>) => change({ ...next, mode: 'full' })
  /** El fondo transparente necesita un formato con alfa: si no, se cambia a ProRes 4444. */
  const transparency = (on: boolean) =>
    video(on && !keepsAlpha(settings) ? { transparent: true, format: 'mov', codec: 'prores' } : { transparent: on })
  /** Al cambiar de formato, se conserva la transparencia solo si el nuevo la admite. */
  const formatChange = (value: string) => {
    const next = withFormat(settings, value)
    setSettings({ ...next, mode: 'full', transparent: Boolean(next.transparent && keepsAlpha(next)), hdr: Boolean(next.hdr && next.codec === 'hevc' && HDR_FORMATS.includes(next.format)) })
  }
  const full = settings.mode === 'full'
  const audioOnly = full && isAudioOnly(settings.format)
  const gif = full && settings.format === 'gif'
  const format = FORMATS.find((f) => f.id === settings.format)!
  const size = SIZES.find((s) => s.width === settings.width && s.height === settings.height)?.id ?? 'original'
  const fixedByProfile = settings.codec === 'prores' || settings.codec === 'dnxhr'
  const lossless = settings.format === 'wav' || settings.format === 'flac' || settings.format === 'mxf' || fixedByProfile

  const markIn = useStore((s) => s.markIn)
  const markOut = useStore((s) => s.markOut)
  const queue = useStore((s) => s.queue)
  const markers = useStore((s) => s.markers)
  const marked = markIn !== null || markOut !== null
  const whole = duration(clips)
  const total = marked && settings.range ? (markOut ?? whole) - (markIn ?? 0) : whole
  const chapters = chaptersFor(
    markers,
    marked && settings.range ? (markIn ?? 0) : 0,
    marked && settings.range ? (markOut ?? whole) : whole,
  )
  const keepsChapters = CHAPTER_FORMATS.includes(full ? settings.format : 'mp4')
  // Sin recodificar, el tamaño sale de los originales.
  const original = clips.reduce((sum, c) => {
    const info = media[c.mediaId]?.info
    return sum + (info?.duration ? (info.size * length(c)) / info.duration : 0)
  }, 0)
  // "Original" es el cuadro del proyecto.
  const source = { ...projectCanvas(), fps: useStore.getState().fps || first?.fps || 30 }
  const estimate = estimateBytes(settings, total, { ...source, bytesPerSecond: total ? original / total : 0 })

  const width = full && settings.width ? settings.width : source.width
  const height = full && settings.height ? settings.height : source.height

  const mode = (next: ExportMode) => {
    // Sin recodificar solo se escribe MP4 con el tamaño original.
    if (next === 'full') change({ mode: next })
    else change({ mode: next, format: 'mp4', codec: 'h264', width: 0, height: 0, fps: 0, transparent: false })
  }

  return (
    <Sheet
      title="Exportar"
      action="Exportar"
      wide
      disabled={!settings.name.trim()}
      onSubmit={() => void exportVideo(settings)}
      aside={
        <p className="totals">
          {clock(total)}
          {audioOnly ? ' · solo audio' : ` · ${width}×${height}`}
          {estimate ? ` · aprox. ${bytes(estimate)}` : ''}
        </p>
      }
    >
      <div className="export">
        <div className="export-preview">
          <div className="poster-large">{poster && !audioOnly ? <img src={poster} alt="" /> : <AudioLines size={34} />}</div>
          <div className="presets" role="group" aria-label="Preajustes">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={shape(p.settings) === shape(settings)}
                disabled={blocked(p.settings.mode)}
                title={p.hint}
                onClick={() => change({ ...p.settings, name: settings.name, folder: settings.folder })}
              >
                {p.name}
              </button>
            ))}
          </div>
          {problem && <p className="warning">{problem}</p>}
          {alphaProblem && <p className="warning">{alphaProblem}</p>}
          <button type="button" className="secondary lottie-save" onClick={() => void saveLottie()}>
            Guardar como Lottie…
          </button>
        </div>

        <div className="export-options">
          <div className="fields">
            <label htmlFor="name">Nombre</label>
            <input id="name" type="text" value={settings.name} onChange={(e) => change({ name: e.target.value })} />

            <label htmlFor="folder">Exportar a</label>
            <div className="folder">
              <input id="folder" type="text" readOnly value={settings.folder || 'Elegir al exportar'} title={settings.folder} />
              <button
                type="button"
                className="icon"
                aria-label="Elegir carpeta"
                title="Elegir carpeta"
                onClick={() => void platform.chooseFolder(settings.folder).then((folder) => folder && change({ folder }))}
              >
                <FolderOpen size={15} />
              </button>
            </div>

            <label htmlFor="mode">Método</label>
            <select id="mode" value={settings.mode} onChange={(e) => mode(e.target.value as ExportMode)}>
              <option value="smart" disabled={blocked('smart')}>
                Sin recodificar (rápido, al cuadro)
              </option>
              <option value="instant" disabled={blocked('instant')}>
                Instantáneo (corta en keyframes)
              </option>
              <option value="full">Recodificar (cualquier formato)</option>
            </select>
          </div>

          <h3>
            <Video size={13} /> Video
          </h3>
          <div className="fields">
            <label htmlFor="format">Formato</label>
            <select id="format" value={settings.format} onChange={(e) => formatChange(e.target.value)}>
              {FORMATS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>

            <label htmlFor="codec">Códec</label>
            <select
              id="codec"
              value={settings.codec}
              disabled={!format.codecs.length}
              onChange={(e) => {
                const next = { ...settings, codec: e.target.value }
                video({ codec: e.target.value, ...(next.transparent && !keepsAlpha(next) ? { transparent: false } : {}), ...(e.target.value !== 'hevc' ? { hdr: false } : {}) })
              }}
            >
              {(format.codecs.length ? format.codecs : [settings.codec]).map((c) => (
                <option key={c} value={c}>
                  {format.codecs.length ? CODEC_NAMES[c] : '—'}
                </option>
              ))}
            </select>

            <label htmlFor="size">Resolución</label>
            <select
              id="size"
              value={size}
              disabled={audioOnly}
              onChange={(e) => {
                const chosen = SIZES.find((s) => s.id === e.target.value)!
                video({ width: chosen.width, height: chosen.height })
              }}
            >
              {SIZES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>

            <label htmlFor="fps">Cuadros por segundo</label>
            <select id="fps" value={settings.fps} disabled={audioOnly} onChange={(e) => video({ fps: Number(e.target.value) })}>
              <option value={0}>{gif ? 'Automático (máx. 15)' : useStore.getState().items.some((i) => i.title?.graphic) ? 'Automático (60)' : 'Original'}</option>
              {(gif ? [10, 15, 25] : [24, 25, 30, 50, 60]).map((f) => (
                <option key={f} value={f}>
                  {f} fps
                </option>
              ))}
            </select>

            <label htmlFor="bitrate">Tasa de bits</label>
            <select
              id="bitrate"
              value={settings.videoBitrate ? 'custom' : settings.quality}
              disabled={audioOnly || gif || fixedByProfile}
              onChange={(e) =>
                e.target.value === 'custom'
                  ? video({ videoBitrate: 8 })
                  : video({ quality: e.target.value as Quality, videoBitrate: 0 })
              }
            >
              <option value="high">Más alta (recomendada)</option>
              <option value="medium">Media</option>
              <option value="light">Ligera</option>
              <option value="custom">Personalizada…</option>
            </select>

            {settings.videoBitrate > 0 && (
              <>
                <label htmlFor="mbps">Mbit/s</label>
                <div className="value">
                  <Slider
                    id="mbps"
                    min={1}
                    max={60}
                    value={settings.videoBitrate}
                    onChange={(e) => video({ videoBitrate: Number(e.target.value) })}
                  />
                  <span>{settings.videoBitrate}</span>
                </div>
              </>
            )}

            <label className="check">
              <input type="checkbox" role="switch" checked={settings.fill} disabled={audioOnly} onChange={(e) => video({ fill: e.target.checked })} />
              Recortar para llenar (sin franjas negras)
            </label>
            <label className="check">
              <input
                type="checkbox"
                role="switch"
                checked={Boolean(settings.transparent)}
                disabled={audioOnly || gif}
                onChange={(e) => transparency(e.target.checked)}
              />
              Fondo transparente
            </label>
            {hasHdr && (
              <label className="check">
                <input
                  type="checkbox"
                  role="switch"
                  checked={Boolean(settings.hdr)}
                  disabled={audioOnly || gif || Boolean(hdrWhy)}
                  onChange={(e) =>
                    video(
                      e.target.checked
                        ? { hdr: true, codec: 'hevc', format: HDR_FORMATS.includes(settings.format) ? settings.format : 'mp4', transparent: false }
                        : { hdr: false },
                    )
                  }
                />
                Conservar HDR
              </label>
            )}
            {hasHdr && (hdrWhy || settings.hdr) && (
              <p className="note">{hdrWhy ?? 'Sale en HEVC de 10 bits. El visor lo enseña en color normal; el archivo conserva el HDR.'}{!hdrWhy && hdrPart && ' Los tramos con filtros, efectos, movimiento, fusiones o cristal sobre el video salen en color normal.'}</p>
            )}
            {settings.transparent && (
              <p className="note">
                El fondo del proyecto no se pinta. En el visor, «Transparencia (cuadrícula)» enseña dónde no hay imagen. Las
                transiciones, las fusiones y las capas de efectos pueden no conservarla.
              </p>
            )}
            {!full && <p className="note">Al cambiar cualquiera de estos ajustes se recodifica el video.</p>}
          </div>

          <h3>
            <AudioLines size={13} /> Audio
          </h3>
          <div className="fields">
            <label className="check">
              <input
                type="checkbox"
                role="switch"
                checked={settings.audio || audioOnly}
                disabled={audioOnly || gif}
                onChange={(e) => change({ audio: e.target.checked })}
              />
              Incluir sonido
            </label>
            <label htmlFor="akbps">Calidad</label>
            <select
              id="akbps"
              value={settings.audioBitrate}
              disabled={gif || (!settings.audio && !audioOnly) || (full && lossless)}
              onChange={(e) => change({ audioBitrate: Number(e.target.value) })}
            >
              <option value={0}>{full && lossless ? 'Sin pérdida' : 'Automática'}</option>
              {[128, 192, 256, 320].map((k) => (
                <option key={k} value={k}>
                  {k} kbit/s
                </option>
              ))}
            </select>
            <label htmlFor="aloud" title="Sube o baja todo el sonido hasta esa sonoridad, con un limitador que evita saturar. No vale en «Instantáneo».">
              Sonoridad
            </label>
            <select
              id="aloud"
              value={settings.loudness ?? 0}
              disabled={gif || (!settings.audio && !audioOnly) || settings.mode === 'instant'}
              onChange={(e) => change({ loudness: Number(e.target.value) })}
            >
              <option value={0}>Sin cambiar</option>
              {LOUDNESS_TARGETS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <label htmlFor="achannels" title="En 5.1 cada pista suena por el altavoz que tenga en el mezclador: delante, centro, detrás, alrededor o subgrave.">
              Canales
            </label>
            <select
              id="achannels"
              value={settings.surround && canSurround(settings) ? '5.1' : '2'}
              disabled={gif || (!settings.audio && !audioOnly) || !canSurround(settings)}
              onChange={(e) => change({ surround: e.target.value === '5.1' })}
            >
              <option value="2">Estéreo</option>
              <option value="5.1">5.1</option>
            </select>
          </div>
        </div>
      </div>
      <div className="export-extra">
        <label>
          <input
            type="checkbox"
            role="switch"
            checked={marked && Boolean(settings.range)}
            disabled={!marked}
            onChange={(e) => change({ range: e.target.checked })}
          />
          Solo el tramo marcado {marked ? '' : '(marca con I y O)'}
        </label>
        {chapters.length > 0 && (
          <>
            <label>
              <input
                type="checkbox"
                role="switch"
                checked={keepsChapters && settings.chapters !== false}
                disabled={!keepsChapters}
                onChange={(e) => change({ chapters: e.target.checked })}
              />
              Marcadores como capítulos
            </label>
            <button
              type="button"
              className="secondary"
              title="Para pegarla en la descripción de YouTube"
              onClick={() => void navigator.clipboard.writeText(chapterList(chapters)).then(() => setCopied(true))}
            >
              {copied ? 'Lista copiada' : 'Copiar capítulos'}
            </button>
          </>
        )}
        <button type="button" className="secondary" disabled={!settings.name.trim()} onClick={() => void queueExport(settings)}>
          Añadir a la cola
        </button>
      </div>
      {queue.length > 0 && (
        <div className="queue">
          <ul>
            {queue.map((q) => (
              <li key={q.id}>
                <span>{q.name}</span>
                <button type="button" className="icon" onClick={() => unqueue(q.id)} aria-label={`Quitar ${q.name} de la cola`}>
                  ×
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="secondary" onClick={() => void runQueue()}>
            Exportar la cola ({queue.length})
          </button>
        </div>
      )}
    </Sheet>
  )
}
