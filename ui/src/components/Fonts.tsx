/** Todas las letras con su muestra: las de la aplicación, las de Windows y el catálogo libre. */
import { Star } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toggleFavorite, useFavorites, used } from '../favorites'
import { fontCatalog, loadFont, type CatalogFont } from '../media/webfonts'
import { familyOf, FONTS, SYSTEM_FONT, type Title } from '../model/title'
import { platform } from '../platform'
import { TEXT_DRAG } from './Timeline'
import { ALL, Chips, emptyNote, MARKED, RECENT } from './Catalog'
import { Pager, TILE_PAGE, usePager } from './Pager'
import type { TextDrag } from '../store'
import { styled } from '../model/title'

/** Se piden una vez: las instaladas no cambian mientras se edita. */
let installed: Promise<string[]> | null = null
const systemFonts = () => (installed ??= platform.fonts().catch(() => []))

const APP: CatalogFont[] = FONTS.map((f) => ({ value: f.id, name: f.name, group: 'De la aplicación' }))

function useFonts() {
  const [system, setSystem] = useState<CatalogFont[]>([])
  const [web, setWeb] = useState<CatalogFont[]>([])
  const [problem, setProblem] = useState('')
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let gone = false
    void systemFonts().then((names) => !gone && setSystem(names.map((name) => ({ value: SYSTEM_FONT + name, name, group: 'De Windows' }))))
    setLoading(true)
    fontCatalog()
      .then((list) => !gone && (setWeb(list), setProblem('')))
      .catch((e: Error) => !gone && setProblem(e.message))
      .finally(() => !gone && setLoading(false))
    return () => {
      gone = true
    }
  }, [attempt])

  return { all: [...APP, ...system, ...web], problem, loading, retry: () => setAttempt(attempt + 1) }
}

/** Una letra: su nombre y una muestra escritos con ella. Se baja solo cuando se asoma. */
function Card({ font, chosen, onPick, sample }: { font: CatalogFont; chosen: boolean; onPick: (value: string) => void; sample: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(!font.value.startsWith('web:'))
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
        title={font.name}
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
  const top = useRef<HTMLDivElement>(null)
  const marked = useFavorites((s) => s.marked.font)
  const recent = useFavorites((s) => s.recent.font)

  const wanted = search.trim().toLowerCase()
  const groups = [...new Set(all.map((f) => f.group))]
  const byValue = new Map(all.map((f) => [f.value, f]))
  const list = (
    group === MARKED || group === RECENT
      ? ((group === MARKED ? marked : recent) ?? []).flatMap((v) => byValue.get(v) ?? [])
      : group === ALL
        ? all
        : all.filter((f) => f.group === group)
  ).filter((f) => f.name.toLowerCase().includes(wanted))
  const pager = usePager(list.length, TILE_PAGE, `${search}|${group}`, top)

  return (
    <div className="fontgrid">
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={`Buscar entre ${all.length} letras`}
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
      <div ref={top}>
        <div className="font-cards">
          {list.slice(pager.from, pager.to).map((font) => (
            <Card key={font.value} font={font} chosen={(value ?? 'inter') === font.value} onPick={onPick} sample={sample} />
          ))}
        </div>
        <Pager page={pager.page} pages={pager.pages} onPage={pager.go} />
      </div>
    </div>
  )
}
