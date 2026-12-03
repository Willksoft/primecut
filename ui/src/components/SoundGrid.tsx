import { Plus } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { previewBuffer } from '../media/preview'
import { RATE, SOUNDS } from '../model/sfx'
import { platform, type LibrarySound, type SoundFolderResult } from '../platform'
import { dropSound, notify, player, type SoundDrag } from '../store'
import { clock } from './format'
import { Dropdown, Dropdowns } from './Dropdown'
import { ListenButton } from './ListenButton'
import { PAGE, PER_GROUP, RemoteCategory, useRemoteSounds } from './RemoteSounds'
import { SOUND_DRAG } from './Timeline'

interface Entry {
  key: string
  name: string
  group: string
  drag: SoundDrag
  load: () => Promise<AudioBuffer>
}

// Los propios primero.
const ORDER = ['Botones e interfaz', 'Transiciones', 'Impactos', 'Brillos', 'Texturas', 'Digital y glitch', 'Por revisar', 'Premium naranja', 'Premium verde', 'SFX nocturno', 'SND Industrial', 'SND Piano', 'SND Sine', 'Mis sonidos', 'Música', 'Golpes', 'Interfaz', 'Reales', 'Ambientes', 'Cine y tecnología', 'Divertidos']
const PROJECT = 'En este proyecto'
const OWN = 'Básicos'
/** Con «Todos» no se dibujan todas las categorías de golpe. */
const GROUP_STEP = 15

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Una frase con lo que pasó al importar una carpeta de sonidos. */
function folderSummary(result: SoundFolderResult): string {
  const categories = `${result.categories} ${result.categories === 1 ? 'categoría' : 'categorías'}`
  if (result.added === 0 && result.skipped === 0 && result.failed === 0) return 'No se encontró ningún audio en esa carpeta.'
  const base = result.added > 0
    ? `Se añadieron ${result.added} ${result.added === 1 ? 'sonido' : 'sonidos'} en ${categories}`
    : `No había sonidos nuevos en ${categories}`
  const extra: string[] = []
  if (result.skipped) extra.push(`${result.skipped} ya ${result.skipped === 1 ? 'estaba' : 'estaban'}`)
  if (result.failed) extra.push(`${result.failed} no se ${result.failed === 1 ? 'pudo' : 'pudieron'} copiar`)
  return `${base}${extra.length ? `; ${extra.join(' y ')}` : ''}.`
}

const fromFile = (sound: LibrarySound): Entry => ({
  key: sound.path,
  name: sound.name,
  group: sound.group,
  drag: { path: sound.path },
  load: async () => {
    const data = atob(await platform.soundData(sound.path))
    return player.audioContext.decodeAudioData(Uint8Array.from(data, (c) => c.charCodeAt(0)).buffer)
  },
})

/** Los que fabrica la aplicación: siempre están, aunque la biblioteca esté vacía. */
const basics: Entry[] = SOUNDS.map((sound) => ({
  key: `app:${sound.id}`,
  name: sound.name,
  group: OWN,
  drag: { own: sound.id },
  load: async () => {
    const samples = sound.samples()
    const buffer = player.audioContext.createBuffer(1, samples.length, RATE)
    buffer.getChannelData(0).set(samples)
    return buffer
  },
}))

interface Wave {
  peaks: number[]
  seconds: number
}

const waves = new Map<string, Wave>()
const queue: (() => Promise<void>)[] = []
let working = 0

/** De dos en dos: dibujar cientos de ondas a la vez dejaría el equipo parado. */
function pump(): void {
  while (working < 2 && queue.length) {
    working++
    void queue.shift()!().finally(() => {
      working--
      pump()
    })
  }
}

async function measure(entry: Entry): Promise<Wave> {
  const buffer = await entry.load()
  const data = buffer.getChannelData(0)
  const bars = 85
  const peaks = Array.from({ length: bars }, (_, i) => {
    let most = 0
    for (let k = Math.floor((i / bars) * data.length); k < Math.floor(((i + 1) / bars) * data.length); k += 4) most = Math.max(most, Math.abs(data[k]))
    return most
  })
  return { peaks, seconds: buffer.duration }
}

/** El mismo cuadro verde que los audios importados, con la onda solo de los que se ven. */
function Tile({ entry }: { entry: Entry }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [wave, setWave] = useState(waves.get(entry.key))

  useEffect(() => {
    if (wave) return
    let gone = false
    const watcher = new IntersectionObserver((seen) => {
      if (!seen.some((s) => s.isIntersecting)) return
      watcher.disconnect()
      queue.push(async () => {
        if (gone) return
        try {
          const made = waves.get(entry.key) ?? (await measure(entry))
          waves.set(entry.key, made)
          if (!gone) setWave(made)
        } catch {
          // Un archivo dañado se queda sin onda; al oírlo se dirá el motivo.
        }
      })
      pump()
    })
    watcher.observe(canvas.current!)
    return () => {
      gone = true
      watcher.disconnect()
    }
  }, [entry, wave])

  useEffect(() => {
    if (!wave) return
    const el = canvas.current!
    const g = el.getContext('2d')!
    g.fillStyle = '#14301f'
    g.fillRect(0, 0, el.width, el.height)
    g.fillStyle = '#6fdc9a'
    const top = Math.max(0.01, ...wave.peaks)
    wave.peaks.forEach((peak, i) => {
      const bar = Math.max(1, (peak / top) * el.height * 0.8)
      g.fillRect(i * 3, (el.height - bar) / 2, 2, bar)
    })
  }, [wave])

  const listen = () => void previewBuffer(entry.key, player.audioContext, entry.load).catch((e) => notify((e as Error).message, { kind: 'error' }))
  const add = () => void dropSound(entry.drag)

  return (
    <li
      className="sound-tile"
      draggable
      tabIndex={0}
      title={`${entry.name} · ${entry.group}`}
      onDragStart={(e) => {
        e.dataTransfer.setData(SOUND_DRAG, JSON.stringify(entry.drag))
        e.dataTransfer.effectAllowed = 'copy'
        player.pause()
      }}
      onDoubleClick={add}
      onKeyDown={(e) => {
        if (e.key !== 'Enter') return
        e.preventDefault()
        e.stopPropagation()
        add()
      }}
    >
      <div className="poster">
        <canvas ref={canvas} width={256} height={144} aria-hidden />
        {wave && <b>{wave.seconds < 10 ? `${wave.seconds.toFixed(1)} s` : clock(wave.seconds)}</b>}
      </div>
      <ListenButton id={entry.key} name={entry.name} className="listen" listen={listen} />
      <span className="name">{entry.name}</span>
      <div className="tile-actions">
        <button onClick={add} aria-label={`Añadir ${entry.name}`} title="Añadir en el cursor (o arrástralo)">
          <Plus size={13} />
        </button>
      </div>
    </li>
  )
}

/** Todos los sonidos en un sitio: por categorías, con el buscador de arriba. */
export function SoundGrid({ filter, project, projectCount }: { filter: string; project: ReactNode; projectCount: number }) {
  const [kind, setKind] = useState('Todos')
  const [library, setLibrary] = useState<Entry[]>([])
  const [folder, setFolder] = useState('')
  /** Cuántos locales enseña cada categoría al paginar (solo cuando hay una elegida). */
  const [localPages, setLocalPages] = useState<Record<string, number>>({})
  /** Cuántos remotos enseña cada categoría al paginar (solo cuando hay una elegida). */
  const [remotePages, setRemotePages] = useState<Record<string, number>>({})
  /** Cuántas categorías se dibujan con «Todos» (de 15 en 15). */
  const [groupLimit, setGroupLimit] = useState(GROUP_STEP)
  /** Mientras se copia una carpeta entera. */
  const [importingFolder, setImportingFolder] = useState(false)

  const refresh = useCallback(
    () =>
      platform.soundLibrary().then((found) => {
        setLibrary(found.sounds.map(fromFile))
        setFolder(found.folder)
      }),
    [],
  )
  useEffect(() => void refresh(), [refresh])

  const remote = useRemoteSounds(refresh)

  // Al cambiar el texto o la categoría se vuelve a la primera tanda.
  useEffect(() => {
    setGroupLimit(GROUP_STEP)
    setLocalPages({})
    setRemotePages({})
  }, [filter, kind])

  const all = [...library, ...basics]
  const place = (group: string) => (ORDER.includes(group) ? ORDER.indexOf(group) : group === OWN ? ORDER.length + 1 : ORDER.length)
  const remoteGroups = [...new Set(remote.sounds.map((sound) => sound.group))]
  const groups = [...new Set([...all.map((e) => e.group), ...remoteGroups])].sort((a, b) => place(a) - place(b))
  const wanted = plain(filter.trim())
  const found = all.filter((e) => plain(`${e.name} ${e.group}`).includes(wanted))
  const remoteFound = remote.sounds.filter((sound) => plain(`${sound.name} ${sound.group}`).includes(wanted))
  const shown = groups.filter(
    (group) => (kind === 'Todos' || kind === group) && (found.some((e) => e.group === group) || remoteFound.some((sound) => sound.group === group)),
  )
  // Con «Todos» se enseñan las primeras categorías con resultados; en una, solo esa.
  const visibleGroups = kind === 'Todos' ? shown.slice(0, groupLimit) : shown
  const mine = (kind === 'Todos' || kind === PROJECT) && projectCount > 0

  return (
    <>
      <div className="fx-actions">
        <button
          className="secondary"
          onClick={() => void platform
              .soundAdd()
              .then((n) => {
                if (n) void refresh()
              })
              .catch((e) => notify((e as Error).message, { kind: 'error' }))}
        >
          Añadir a mi biblioteca…
        </button>
        <button
          className="secondary"
          disabled={importingFolder}
          onClick={() => {
            setImportingFolder(true)
            void platform
              .soundAddFolder()
              .then((result) => {
                if (!result) return
                void refresh()
                notify(folderSummary(result))
              })
              .catch((e) => notify((e as Error).message, { kind: 'error' }))
              .finally(() => setImportingFolder(false))
          }}
        >
          {importingFolder ? 'Importando…' : 'Importar carpeta…'}
        </button>
        <button className="secondary" onClick={() => platform.openSounds()}>
          Abrir carpeta
        </button>
        <button className="secondary" onClick={() => void refresh()}>
          Actualizar
        </button>
      </div>
      <Dropdowns>
        <Dropdown
          label="Categoría"
          value={kind}
          onPick={setKind}
          options={[{ id: 'Todos', label: 'Todos' }, ...(projectCount ? [{ id: PROJECT, label: PROJECT, section: 'Tuyos' }] : []), ...groups.map((name) => ({ id: name, label: name, section: 'Categorías' }))]}
        />
      </Dropdowns>
      {remote.error && <p className="note">{remote.error}</p>}
      {mine && <h3 className="panel-title">{PROJECT}</h3>}
      {/* Siempre montada: así sus miniaturas no se vuelven a dibujar al cambiar de categoría. */}
      <div hidden={!mine}>{project}</div>
      {visibleGroups.map((group) => {
        const local = found.filter((e) => e.group === group)
        const remoteHere = remoteFound.filter((sound) => sound.group === group)
        const bytes = remoteHere.reduce((total, sound) => total + sound.bytes, 0)
        // «Básicos» sigue como siempre (son de la aplicación); el resto, con «Todos» enseña un aperitivo
        // por categoría y, en una categoría, se pagina de 100 en 100.
        const localLimit = group === OWN ? local.length : kind === 'Todos' ? PER_GROUP : (localPages[group] ?? PAGE)
        const visibleLocal = local.slice(0, localLimit)
        const remoteLimit = kind === 'Todos' ? PER_GROUP : (remotePages[group] ?? PAGE)
        const visibleRemote = remoteHere.slice(0, remoteLimit)
        const moreLocal = () => {
          if (kind === 'Todos') {
            setKind(group)
            return
          }
          setLocalPages((previous) => ({ ...previous, [group]: (previous[group] ?? PAGE) + PAGE }))
        }
        return (
          <section key={group} aria-label={group}>
            <h3 className="panel-title">{group}</h3>
            {visibleLocal.length > 0 && (
              <>
                <ul>
                  {visibleLocal.map((e) => (
                    <Tile key={e.key} entry={e} />
                  ))}
                </ul>
                {local.length > visibleLocal.length && (
                  <button className="secondary remote-more" onClick={moreLocal}>
                    {kind === 'Todos' ? `Ver los ${local.length}` : 'Ver más'}
                  </button>
                )}
              </>
            )}
            {visibleRemote.length > 0 && (
              <RemoteCategory
                group={group}
                sounds={visibleRemote}
                total={remoteHere.length}
                bytes={bytes}
                all={kind === 'Todos'}
                pending={remote.pending}
                operation={remote.operation}
                onDownload={remote.download}
                onDownloadAll={() => remote.downloadAll(remoteHere.map((sound) => sound.id), group)}
                onStop={remote.stop}
                onSeeAll={setKind}
                onMore={(name) => setRemotePages((previous) => ({ ...previous, [name]: (previous[name] ?? PAGE) + PAGE }))}
              />
            )}
          </section>
        )
      })}
      {kind === 'Todos' && shown.length > visibleGroups.length && (
        <button className="secondary" onClick={() => setGroupLimit((previous) => previous + GROUP_STEP)}>
          Ver más categorías
        </button>
      )}
      {!shown.length && !mine && <p className="note">No hay ningún sonido que se llame así.</p>}
      {folder && (
        <p className="path">
          Tus sonidos están en {folder}; cada carpeta es una categoría. De Pixabay se bajan a mano (sus términos no permiten
          hacerlo en masa) y se añaden aquí. Los SND son de snd.dev.
        </p>
      )}
    </>
  )
}
