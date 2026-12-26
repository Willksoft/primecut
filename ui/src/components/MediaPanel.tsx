import { ArrowDownUp, Bolt, Box, Brackets, FileJson, FolderInput, Layers, LayoutGrid, List, Music, Plus, Replace, Upload, X } from '../icons'
import { useEffect, useMemo, useRef, useState } from 'react'
import { commands } from '../commands'
import { onThumbnail, thumbnails } from '../media/shared'
import { previewAsset } from '../media/preview'
import { setPref, usePrefs } from '../preferences'
import { hosted, platform } from '../platform'
import { collectProject, connectMedia, player, relocate, useStore, type Media } from '../store'
import { clock } from './format'
import { Dropdown } from './Dropdown'
import { ModuleHeader } from './ModuleHeader'
import { Dock } from './Dock'
import { LoadMore, TILE_STEP, useScrollLoad } from './ScrollLoad'
import { ListenButton } from './ListenButton'
import { MEDIA_DRAG } from './Timeline'
import { pickSvg } from '../svgImport'
import { pickLottie } from '../lottieLazy'
import { pickModel } from '../modelLazy'
import { CrearSolo } from './CrearSolo'

const codecNames: Record<string, string> = { h264: 'H.264', avc1: 'H.264', hevc: 'HEVC', hvc1: 'HEVC', vp9: 'VP9', av1: 'AV1', mp4a: 'AAC' }

export const codecName = (codec: string): string => codecNames[codec] ?? codec.toUpperCase()

/** El video en gris que deja «Quitar fondo»: «nombre - fondo 0123456789.mp4». */
export const isMatte = (name: string): boolean => / - fondo [0-9a-f]{10}\.(mp4|png)$/i.test(name)

/** Duración corta con su decimal y coma; desde diez segundos, reloj. */
export const durationLabel = (seconds: number): string =>
  seconds < 10 ? `${seconds.toFixed(1).replace('.', ',')} s` : clock(seconds)

type MediaType = 'all' | 'video' | 'audio' | 'image'

const typeOf = (info: Media['info']): Exclude<MediaType, 'all'> => (info.image ? 'image' : info.audioOnly ? 'audio' : 'video')

const dataLine = (info: Media['info']): string => {
  if (info.missing) return 'No se encuentra'
  if (info.image) return `Foto · ${info.width}×${info.height}`
  if (info.audioOnly) return `Audio · ${durationLabel(info.duration)}`
  return `${info.width}×${info.height} · ${codecName(info.codec)}`
}

/**
 * Miniatura que se puede "ojear": al pasar el ratón por encima recorre el video
 * sin abrirlo, como el navegador de Final Cut.
 */
export function Poster({ media }: { media: Media }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [hover, setHover] = useState<number | null>(null)
  const { asset, peaks, info } = media

  useEffect(() => {
    const canvas = ref.current!
    const g = canvas.getContext('2d')!
    const draw = () => {
      if (asset && (asset.media.videoConfig || asset.image)) {
        const bitmap = thumbnails.get(asset, (hover ?? 0) * asset.media.duration)
        if (!bitmap) return
        const scale = Math.max(canvas.width / bitmap.width, canvas.height / bitmap.height)
        const w = bitmap.width * scale
        const h = bitmap.height * scale
        g.drawImage(bitmap, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h)
      } else if (info.audioOnly && peaks) {
        g.fillStyle = '#14301f'
        g.fillRect(0, 0, canvas.width, canvas.height)
        g.fillStyle = '#6fdc9a'
        for (let x = 0; x < canvas.width; x += 3) {
          const from = Math.floor((x / canvas.width) * peaks.length)
          const to = Math.floor(((x + 3) / canvas.width) * peaks.length)
          let peak = 0
          for (let i = from; i < to; i++) if (peaks[i] > peak) peak = peaks[i]
          const bar = Math.max(1, (peak / 255) * canvas.height * 0.8)
          g.fillRect(x, (canvas.height - bar) / 2, 2, bar)
        }
      }
    }
    draw()
    return onThumbnail(draw)
  }, [asset, peaks, hover, info.audioOnly])

  return (
    <div
      className="poster"
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        // En 24 pasos: suficiente para ojear sin decodificar de más.
        setHover(Math.round(((e.clientX - box.left) / box.width) * 24) / 24)
      }}
      onPointerLeave={() => setHover(null)}
    >
      <canvas ref={ref} width={256} height={144} aria-hidden />
      {info.audioOnly && <Music size={14} className="kind" />}
      {hover !== null && !info.audioOnly && !info.image && <i style={{ left: `${hover * 100}%` }} />}
      <b>{info.missing ? '?' : info.image ? 'Foto' : durationLabel(info.duration)}</b>
    </div>
  )
}

function Tile({ id, item, active, selected, inUse, list }: { id: string; item: Media; active: boolean; selected: boolean; inUse: boolean; list: boolean }) {
  const { info, asset, error } = item
  return (
    <li
      className={`media-item${active ? ' active' : ''}`}
      draggable={Boolean(asset)}
      tabIndex={0}
      title={
        info.missing
          ? `No se encuentra ${info.path}`
          : `${info.name}\n${info.audioOnly ? 'Audio' : `${info.width}×${info.height}`} · ${info.image ? 'Foto' : codecName(info.codec)}`
      }
      onDragStart={(e) => {
        e.dataTransfer.setData(MEDIA_DRAG, id)
        e.dataTransfer.effectAllowed = 'copy'
        player.pause()
      }}
      onPointerDown={() => useStore.setState({ activeMedia: id })}
      onFocus={() => useStore.setState({ activeMedia: id })}
      onDoubleClick={() => commands.append(id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commands.append(id)
        else if (e.key === 'Delete') commands.removeMedia(id)
        else return
        // Que Supr no borre además clips del timeline.
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      <div className="media-shot">
        <Poster media={item} />
        {info.audioOnly && asset && <ListenButton id={id} name={info.name} className="listen" listen={() => previewAsset(id, asset)} />}
        {inUse && <span className="media-use">En uso</span>}
        {info.light && <span className="media-proxy" title="El visor lee una copia ligera; al exportar se usa el original">Proxy</span>}
        <div className="tile-actions">
          {!info.image && (
            <button disabled={!asset} onClick={() => commands.review(id)} title="Revisar y marcar entrada y salida" aria-label={`Revisar ${info.name}`}>
              <Brackets size={13} />
            </button>
          )}
          {selected && (
            <button
              disabled={!asset}
              onClick={() => {
                useStore.setState({ activeMedia: id })
                commands.replace()
              }}
              title="Poner en el sitio del clip elegido (R)"
              aria-label={`Reemplazar por ${info.name}`}
            >
              <Replace size={13} />
            </button>
          )}
          <button
            disabled={!asset}
            onClick={() => commands.append(id)}
            title={info.audioOnly ? 'Conectar como música en el cursor' : 'Añadir al final (doble clic)'}
            aria-label={`Añadir ${info.name}`}
          >
            <Plus size={13} />
          </button>
          {!info.audioOnly && (
            <button disabled={!asset} onClick={() => connectMedia(id)} title="Poner en una pista, encima de la principal (C)" aria-label={`Poner ${info.name} en una pista, encima de la principal (C)`}>
              <Layers size={13} />
            </button>
          )}
          {hosted && !info.image && !info.audioOnly && Math.min(info.width, info.height) > 540 && (
            <button
              disabled={!asset || info.proxying != null}
              aria-pressed={Boolean(info.light)}
              onClick={() => platform.proxyMedia(id, !info.light)}
              title={info.light ? 'Ver el original (quitar la copia ligera)' : 'Editar con una copia ligera (proxy)'}
              aria-label={info.light ? `Quitar la copia ligera de ${info.name}` : `Crear una copia ligera de ${info.name}`}
            >
              <Bolt size={13} />
            </button>
          )}
          <button onClick={() => commands.removeMedia(id)} title="Quitar de la biblioteca" aria-label={`Quitar ${info.name}`}>
            <X size={13} />
          </button>
        </div>
      </div>
      <div className="media-lines">
        <span className="name media-name">{info.name}</span>
        <span className="media-data">{dataLine(info)}</span>
        {info.missing ? (
          <span className="media-missing">
            <span className="error">No se encuentra</span>
            <button className="locate" onClick={() => void relocate(id)}>
              Localizar…
            </button>
          </span>
        ) : error ? (
          <span className="error">{error}</span>
        ) : info.preparing !== null ? (
          <>
            <span className="detail">{asset ? 'Optimizando' : 'Preparando'} {Math.round(info.preparing * 100)} %</span>
            <progress value={info.preparing} max={1} />
          </>
        ) : info.proxying != null ? (
          <>
            <span className="detail">Copia ligera {Math.round(info.proxying * 100)} %</span>
            <progress value={info.proxying} max={1} />
          </>
        ) : item.marks ? (
          <span className="detail">
            Marcado {clock(item.marks[0])}–{clock(item.marks[1])}
          </span>
        ) : null}
      </div>
      {list && <span className="media-duration">{info.image ? '—' : durationLabel(info.duration)}</span>}
    </li>
  )
}

/** Los archivos del proyecto: se buscan, se filtran, se ordenan y se llevan al timeline. */
export function MediaPanel() {
  const order = useStore((s) => s.order)
  const media = useStore((s) => s.media)
  const active = useStore((s) => s.activeMedia)
  const selected = useStore((s) => s.selection.length === 1)
  const clips = useStore((s) => s.clips)
  const items = useStore((s) => s.items)
  const view = usePrefs((s) => s.mediaView)
  const sort = usePrefs((s) => s.mediaOrder)
  const [filter, setFilter] = useState('')
  const [type, setType] = useState<MediaType>('all')

  const all = useMemo(() => order.filter((id) => !isMatte(media[id]?.info.name ?? '')), [order, media])
  const wanted = filter.trim().toLowerCase()

  const shown = useMemo(() => {
    const found = all.filter((id) => {
      const info = media[id].info
      return (type === 'all' || typeOf(info) === type) && (!wanted || info.name.toLowerCase().includes(wanted))
    })
    if (sort === 'name') found.sort((a, b) => media[a].info.name.localeCompare(media[b].info.name, 'es', { numeric: true, sensitivity: 'base' }))
    else if (sort === 'duration') {
      const seconds = (id: string) => (media[id].info.image ? Number.POSITIVE_INFINITY : media[id].info.duration)
      found.sort((a, b) => seconds(a) - seconds(b) || media[a].info.name.localeCompare(media[b].info.name, 'es', { numeric: true }))
    }
    return found
    // `all` cambia con la biblioteca; `media` y `wanted` completan lo que se lee.
  }, [all, media, type, wanted, sort])

  const used = useMemo(() => {
    const ids = new Set<string>()
    for (const clip of clips) if (clip.mediaId) ids.add(clip.mediaId)
    for (const item of items) {
      if (item.mediaId) ids.add(item.mediaId)
      const title = item.title
      if (title?.graphic) {
        if (title.graphic.logo) ids.add(title.graphic.logo)
        for (const image of title.graphic.images ?? []) ids.add(image)
      }
      if (title?.shape?.photo) ids.add(title.shape.photo)
    }
    return ids
  }, [clips, items])

  const filtering = wanted !== '' || type !== 'all'
  const scroll = useScrollLoad(shown.length, TILE_STEP, `${filter}|${type}|${sort}`)

  return (
    <div className="media-panel">
      <ModuleHeader
        title="Medios"
        count={all.length}
        search={filter}
        onSearch={setFilter}
        searchPlaceholder="Buscar medios"
        searchLabel="Buscar medios"
        filterOptions={[
          { id: 'all', label: 'Todos' },
          { id: 'video', label: 'Videos' },
          { id: 'audio', label: 'Audios' },
          { id: 'image', label: 'Fotos' },
        ]}
        filterValue={type}
        onFilter={(id) => setType(id === 'video' || id === 'audio' || id === 'image' ? id : 'all')}
        allValue="all"
        filterTitle="Filtrar por tipo de archivo"
      />
      <Dock>
      <button className="media-import" onClick={() => pickSvg(player.time)} title="Importar un SVG de Figma como capas editables" aria-label="Importar SVG">
        <Layers size={14} aria-hidden />
        <span>SVG</span>
      </button>
      <button className="media-import" onClick={() => void pickLottie(player.time)} title="Importar un Lottie (.json o .lottie) como capas editables" aria-label="Importar Lottie">
        <FileJson size={14} aria-hidden />
        <span>Lottie</span>
      </button>
      <button className="media-import" onClick={() => void pickModel(player.time)} title="Importar un modelo 3D (.glb, .gltf, .obj o .stl)" aria-label="Importar modelo 3D">
        <Box size={14} aria-hidden />
        <span>3D</span>
      </button>
      <button className="primary media-import" onClick={commands.importVideos} title="Importar videos, audios y fotos" aria-label="Importar">
        <Upload size={14} aria-hidden />
        <span>Importar</span>
      </button>
      </Dock>

      <CrearSolo />

      <div className="media-toolbar">
        <Dropdown
          label="Orden"
          title="Ordenar los archivos"
          className="media-sort"
          icon={<ArrowDownUp size={14} aria-hidden />}
          value={sort}
          onPick={(id) => setPref('mediaOrder', id === 'name' || id === 'duration' ? id : 'added')}
          options={[
            { id: 'added', label: 'Orden de llegada' },
            { id: 'name', label: 'Nombre' },
            { id: 'duration', label: 'Duración' },
          ]}
        />
        <div className="segmented media-view" role="group" aria-label="Vista de medios">
          <button className="view-button" aria-pressed={view === 'grid'} aria-label="Cuadrícula" title="Cuadrícula" onClick={() => setPref('mediaView', 'grid')}>
            <LayoutGrid size={14} />
          </button>
          <button className="view-button" aria-pressed={view === 'list'} aria-label="Lista" title="Lista" onClick={() => setPref('mediaView', 'list')}>
            <List size={14} />
          </button>
        </div>
        <button
          className="icon media-collect"
          onClick={() => void collectProject()}
          title="Reunir video en una carpeta…"
          aria-label="Reunir video en una carpeta…"
        >
          <FolderInput size={15} />
        </button>
      </div>

      <div>
        {filtering && shown.length === 0 ? (
          <div className="media-empty">
            <p>No hay medios que coincidan con el filtro.</p>
            <button
              className="secondary"
              onClick={() => {
                setFilter('')
                setType('all')
              }}
            >
              Quitar filtros
            </button>
          </div>
        ) : (
          <>
            <ul className={view === 'list' ? 'media-list' : 'media-grid'}>
              {shown.slice(0, scroll.shown).map((id) => (
                <Tile key={id} id={id} item={media[id]} active={active === id} selected={selected} inUse={used.has(id)} list={view === 'list'} />
              ))}
              {(view === 'grid' || !all.length) && (
                <li className="media-drop">
                  <button onClick={commands.importVideos} title="Importar o arrastra aquí" aria-label="Importar o arrastra aquí">
                    <Upload size={17} aria-hidden />
                    Importar o arrastra aquí
                  </button>
                </li>
              )}
            </ul>
            <LoadMore {...scroll} />
          </>
        )}
      </div>
    </div>
  )
}
