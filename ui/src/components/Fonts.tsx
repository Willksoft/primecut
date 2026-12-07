/** Todas las letras con su muestra: las de los proyectos, las de la aplicación, las de Windows y el catálogo libre. */
import { Star } from '../icons'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toggleFavorite, useFavorites, used } from '../favorites'
import { fontCatalog, loadFont, type CatalogFont } from '../media/webfonts'
import { importOwnFont, importOwnFontFile, ownFontCatalog } from '../media/ownfonts'
import { systemFontEntries, systemFonts } from '../media/systemfonts'
import { projectLibrary } from '../model/library'
import { familyOf, fontFamilyKey, FONTS, type Title } from '../model/title'
import { notify } from '../store'
import { useReady } from '../useReady'
import { TEXT_DRAG } from './Timeline'
import { ALL, Chips, emptyNote, MARKED, RECENT } from './Catalog'
import { LoadMore, TILE_STEP, useScrollLoad } from './ScrollLoad'
import type { TextDrag } from '../store'
import { styled } from '../model/title'

const APP: CatalogFont[] = FONTS.map((f) => ({ value: f.id, name: f.name, group: 'De la aplicación' }))
const PROJECTS = 'De los proyectos'

/** El nombre al pasar por encima: en las de los proyectos, también cuáles la usan. */
const hint = (font: CatalogFont) =>
  font.projects?.length ? `${font.name} · ${font.projects.slice(0, 3).join(', ')}${font.projects.length > 3 ? ` y ${font.projects.length - 3} más` : ''}` : font.name

/** Cada proyecto listo (las recreaciones también) deja sus letras aquí. */
const lettersOfProjects = () => projectLibrary().fonts

function useFonts() {
  // Se calcula una vez, y otra cuando llegan las recreaciones.
  const ready = useReady()
  const projectFonts = useMemo(lettersOfProjects, [ready])
  const [system, setSystem] = useState<CatalogFont[]>([])
  const [own, setOwn] = useState<CatalogFont[]>([])
  const [web, setWeb] = useState<CatalogFont[]>([])
  const [problem, setProblem] = useState('')
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let gone = false
    void systemFonts().then((list) => !gone && setSystem(systemFontEntries(list)))
    void ownFontCatalog().then((list) => !gone && setOwn(list))
    setLoading(true)
    fontCatalog()
      .then((list) => !gone && (setWeb(list), setProblem('')))
      .catch((e: Error) => !gone && setProblem(e.message))
      .finally(() => !gone && setLoading(false))
    return () => {
      gone = true
    }
  }, [attempt])

  // Las de Windows que usa un proyecto solo salen si este equipo las tiene: si no, se vería otra en su lugar.
  const installed = new Set(system.map((f) => f.value.toLowerCase()))
  const fromProjects = projectFonts
    .filter((f) => !f.value.startsWith('sys:') || installed.has(f.value.toLowerCase()))
    .map((f): CatalogFont => ({ value: f.value, name: f.name, group: PROJECTS, projects: f.projects }))
  return { all: [...fromProjects, ...APP, ...own, ...system, ...web], problem, loading, retry: () => setAttempt(attempt + 1) }
}

/** En «Todas», cada familia una vez: la de los proyectos manda sobre la misma en su grupo de siempre. */
const once = (list: CatalogFont[]) => {
  const seen = new Set<string>()
  return list.filter((f) => {
    const key = fontFamilyKey(f.value)
    return seen.has(key) ? false : (seen.add(key), true)
  })
}

/** Una letra: su nombre y una muestra escritos con ella. Se baja solo cuando se asoma. */
function Card({ font, chosen, onPick, sample }: { font: CatalogFont; chosen: boolean; onPick: (value: string) => void; sample: string }) {
  const box = useRef<HTMLDivElement>(null)
  // Las del catálogo y las propias se cargan al asomar; las de Windows ya están.
  const [shown, setShown] = useState(!font.value.startsWith('web:') && !font.value.startsWith('own:'))
  const starred = useFavorites((s) => Boolean(s.marked.font?.includes(font.value)))

  useEffect(() => {
    if (shown) return
    let gone = false
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        watcher.disconnect()
        loadFont(font.value, true)
          .then(() => !gone && setShown(true))
          .catch(() => {})
      },
      { rootMargin: '80px' },
    )
    watcher.observe(box.current!)
    return () => {
      gone = true
      watcher.disconnect()
    }
  }, [font.value, shown])

  const pick = () => {
    used('font', font.value)
    onPick(font.value)
  }
  const drag: TextDrag = { shape: { ...styled('title', 'Escribe aquí'), font: font.value } }

  return (
    <div className="font-card" ref={box}>
      <button
        aria-pressed={chosen}
        title={hint(font)}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(TEXT_DRAG, JSON.stringify(drag))
          e.dataTransfer.effectAllowed = 'copy'
        }}
        onClick={pick}
      >
        <b style={{ fontFamily: shown ? familyOf({ font: font.value } as Title) : undefined, opacity: shown ? 1 : 0.35 }}>{sample}</b>
        <span style={{ fontFamily: shown ? familyOf({ font: font.value } as Title) : undefined }}>{font.name}</span>
      </button>
      <button
        className="icon star"
        aria-pressed={starred}
        aria-label={`${starred ? 'Quitar de' : 'Añadir a'} favoritos: ${font.name}`}
        onClick={() => toggleFavorite('font', font.value)}
      >
        <Star size={12} fill={starred ? 'currentColor' : 'none'} />
      </button>
    </div>
  )
}

/** Lo que se escribe en cada muestra: el texto de verdad si lo hay (su primera línea), y si no, uno de ejemplo. */
export const sampleOf = (text: string | undefined): string => text?.split(/\r?\n/).find((line) => line.trim())?.trim().slice(0, 48) || 'Aa ¡Hola! 123'

export function FontGrid({ value, onPick, text }: { value?: string; onPick: (value: string) => void; text?: string }) {
  const sample = sampleOf(text)
  const { all, problem, loading, retry } = useFonts()
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState(ALL)
  const [importing, setImporting] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const addFont = async (work: () => Promise<unknown>) => {
    setImporting(true)
    try {
      const made = await work()
      if (made) {
        notify(`Letra «${(made as { name?: string }).name ?? ''}» importada.`, { kind: 'success' })
        retry()
      }
    } catch (e) {
      notify((e as Error).message, { kind: 'error' })
    } finally {
      setImporting(false)
    }
  }
  const choose = () => void addFont(importOwnFont)
  const dropFiles = (files: FileList | null) => {
    const file = files?.[0]
    if (file) void addFont(() => importOwnFontFile(file))
  }
  // Si se instaló una letra con la aplicación abierta, aparece sin reiniciar.
  const refresh = async () => {
    setRefreshing(true)
    try {
      await systemFonts(true)
      retry()
    } finally {
      setRefreshing(false)
    }
  }
  const marked = useFavorites((s) => s.marked.font)
  const recent = useFavorites((s) => s.recent.font)

  const wanted = search.trim().toLowerCase()
  const groups = [...new Set(all.map((f) => f.group))]
  const everyOnce = once(all)
  const byValue = new Map(all.map((f) => [f.value, f]))
  const list = (
    group === MARKED || group === RECENT
      ? ((group === MARKED ? marked : recent) ?? []).flatMap((v) => byValue.get(v) ?? [])
      : group === ALL
        ? everyOnce
        : all.filter((f) => f.group === group)
  ).filter((f) => f.name.toLowerCase().includes(wanted))
  const scroll = useScrollLoad(list.length, TILE_STEP, `${search}|${group}`)

  return (
    <div
      className="fontgrid"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) e.preventDefault()
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return
        e.preventDefault()
        dropFiles(e.dataTransfer.files)
      }}
    >
      <div className="font-import">
        <button type="button" className="secondary" disabled={importing} onClick={choose} title="Archivos .ttf, .otf, .woff o .woff2 (hasta 20 MB)">
          {importing ? 'Importando…' : 'Importar letra…'}
        </button>
        <button type="button" className="secondary" disabled={refreshing} onClick={() => void refresh()} title="Vuelve a mirar las letras instaladas en Windows, sin reiniciar">
          {refreshing ? 'Actualizando…' : 'Actualizar letras'}
        </button>
        <span className="note">o arrastra un archivo de letra aquí</span>
      </div>
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={`Buscar entre ${everyOnce.length} letras`}
        aria-label="Buscar letra"
      />
      <Chips groups={groups} value={group} onPick={setGroup} />
      {loading && <p className="note">Cargando el catálogo de letras…</p>}
      {problem && (
        <p className="note">
          {problem}{' '}
          <button className="link" onClick={retry}>
            Reintentar
          </button>
        </p>
      )}
      {!list.length && !loading && <p className="note">{emptyNote(group)}</p>}
      <div>
        <div className="font-cards">
          {list.slice(0, scroll.shown).map((font) => (
            <Card key={font.value} font={font} chosen={(value ?? 'inter') === font.value} onPick={onPick} sample={sample} />
          ))}
        </div>
        <LoadMore {...scroll} />
      </div>
    </div>
  )
}
