import { useState } from 'react'
import { useFavorites } from '../favorites'
import { drawGraphic } from '../media/graphics'
import { SIDE } from '../media/sample'
import { ACCENTS, CATEGORIES, palette as mix, THEMES } from '../model/elements'
import { CAROUSEL_PRESETS, CLICK_PRESETS, familiesOf, GLASS_PRESETS } from '../model/glass-presets'
import { KIT_GROUPS, kitKind } from '../model/kit'
import { AGENT_BACKDROP } from '../model/kit-agents'
import { SPEECH_DARK } from '../model/kit-speech'
import { ARCHITECT_DARK } from '../model/kit-architect'
import { LAUNCH_DARK } from '../model/kit-launches'
import { SKINS } from '../model/apps'
import { EMOJI_COUNT, ICON_NAMES } from '../model/icons'
import { graphicClock, graphicKind, graphicTitle, GRAPHICS, hasGlass, presetTitle, TAKES_PHOTOS, type Kind, type UseGroup } from '../model/graphics'
import { DESIGNS, PIECES, PRESETS, type Preset } from '../model/presets'
import { MOTION_PRESET_GROUPS, motionPresets } from '../model/motion-presets'
import { matches as searchMatches, search as searchCatalog } from '../model/search'
import { addGraphic, setPreference, useStore, type TextDrag } from '../store'
import { ALL, emptyNote, MARKED, RECENT, sections } from './Catalog'
import { Dropdown, Dropdowns } from './Dropdown'
import { ModuleHeader } from './ModuleHeader'
import { Dock } from './Dock'
import { firstOfGroups, LoadMore, TILE_STEP, useScrollLoad } from './ScrollLoad'
import { Stickers } from './Stickers'
import { MyElementsPanel } from './MyElementsPanel'
import { ProjectLibraryPanel } from './ProjectLibraryPanel'
import { Tile } from './Tile'
import { TEXT_DRAG } from './Timeline'
import { ThemePanel } from './ThemePanel'
import { locale, searchable } from '../i18n/lang'

type Group = Kind['group'] | UseGroup
/** Los grupos que salieron de repartir «Nuevos» por uso: van primero. */
const USE_GROUPS: Group[] = ['Promo', 'Agentes', 'Aplicaciones', 'Escaparate']
const GROUPS: Group[] = [...USE_GROUPS, ...KIT_GROUPS.filter((g) => g !== 'Nuevos'), 'Fondos', 'Elementos', 'Escenas', 'Iconos', 'Emojis']
/** La marca de lo último: un filtro que sale primero y no cambia el grupo de cada pieza. */
const NUEVO = 'Nuevo'
/** Los fondos que llegaron con el último video: salen también en «Nuevos». */
const NEW_BACKGROUNDS = ['bg-warmcool', 'bg-flames', 'bg-watercolor', 'bg-gridlines', 'bg-bloom', 'bg-squircles', 'bg-silk', 'bg-grainshadow', 'bg-nube', 'bg-nubeclara', 'bg-papel']
const ANIMATED = 'Animados'
/** Lo que arma cada uno. */
const OWN_ONES = 'Mis elementos'
const FROM_PROJECTS = 'De plantillas'
/** Las animadas y todas las listas juntas. */
const EVERYTHING = 'Todas'

/** Una de cada familia por turno: así la primera tanda ya enseña variedad. */
const shuffled = new WeakMap<Preset[], Preset[]>()
function taking(list: Preset[]): Preset[] {
  let made = shuffled.get(list)
  if (!made) {
    const by = new Map<string, Preset[]>()
    for (const preset of list) {
      const own = by.get(preset.family)
      if (own) own.push(preset)
      else by.set(preset.family, [preset])
    }
    // Cada familia empieza por un sitio distinto: así la primera tanda no es toda del mismo diseño.
    const queues = [...by.values()].map((own, n) => [...own.slice((n * 7) % own.length), ...own.slice(0, (n * 7) % own.length)])
    made = []
    for (let turn = 0; made.length < list.length; turn++) for (const queue of queues) if (turn < queue.length) made.push(queue[turn])
    shuffled.set(list, made)
  }
  return made
}
const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const NOTES: Partial<Record<Group | typeof NUEVO, string>> = {
  Nuevo: 'Lo último que llegó, repartido por uso pero reunido aquí para encontrarlo antes. Se queda como marca: cada pieza vive en su grupo.',
  Promo: 'Piezas de anuncios y promociones: aperturas, recorridos por la aplicación y cierres con marca.',
  Agentes: 'Escenas de agentes, asistentes y motores de voz: órbitas, esferas, flujos y cierres.',
  Aplicaciones: 'Pantallas de aplicaciones: inicio, formularios, avisos, ajustes y páginas que se publican.',
  Escaparate: 'Trabajos y muestras: muros, palabras gigantes y presentaciones de estudio.',
  Pantallas: 'Escenas completas como las de un anuncio: escribe tus textos y elige tus fotos a la derecha.',
  Textos: 'Textos que entran, salen, empujan y rebotan. Cada línea que escribas es un paso.',
  Clics: 'Cursores que viajan, hacen clic, arrastran y seleccionan. Ponlos encima de lo que quieras señalar.',
  Transforman: 'Formas que cambian de tamaño, de forma y de sitio: de punto a botón, de botón a tarjeta…',
  Cortinas: 'Se ponen sobre un corte: tapan una escena y descubren la siguiente. Clic: en el corte más cercano.',
  Fondos: 'Clic: un fondo animado debajo de todo, desde el cursor.',
  Elementos: 'Clic: en el cursor, encima de todo. Muévelo arrastrándolo sobre el video.',
  Escenas: 'Interfaces animadas completas. Sus textos se cambian a la derecha.',
  Iconos: `${ICON_NAMES.length} iconos animados. Elige estilo y movimiento, y haz clic.`,
  Emojis: `${EMOJI_COUNT} emojis animados.`,
  Carruseles: 'Toman las fotos de tu biblioteca. A la derecha: añadir, ordenar y encuadrar cada una.',
  Productos: 'Tarjetas de producto: cambia nombre, precio, botón y fotos a la derecha.',
  Mapas: 'Países, globo, rutas, cifras y planos de calles. A la derecha: lugares y dibujo (digital, holográfico, tramas). Los mapas del mundo necesitan internet la primera vez.',
  'Efectos de texto': 'Cada efecto una vez: texto, pintura, letra y velocidad se cambian a la derecha.',
  'Tarjetas con brillo': 'Tarjetas y carruseles con borde de luz. Textos, fotos y colores a la derecha.',
  Mensajes: 'Chats, audios, comentarios y correo. En los chats, < es recibido y > enviado.',
  Calendario: 'Fechas, agendas, eventos, tareas y reservas con tus datos.',
  Notificaciones: 'Avisos de aplicaciones: quién, mensaje, app y estilo se cambian a la derecha. Cada marca es de su dueño.',
  Cristal: 'Cristal líquido: desenfoca lo que tenga debajo. Queda mejor sobre un video o un fondo.',
  Llamadas: 'Llamadas, chats y notas de voz. Las fotos son las caras.',
  Motion: 'Títulos, cifras, ventanas, avisos y collages animados.',
  Redes: 'Publicaciones, encuestas, directos y pantallas finales, sin marcas de nadie.',
  Rótulos: 'Nombres, cintillos y marcadores. Muévelos con Horizontal y Vertical.',
  Datos: 'Gráficas y cifras animadas: escribe tus datos a la derecha.',
}

/**
 * Solo hay listas de lo que de verdad se dibuja distinto. Lo que cambia un color, un fondo,
 * un acabado o un texto es un ajuste de la pieza.
 */
const catalogOf = (group: string): Preset[] | null => (group === 'Elementos' ? DESIGNS : null)
const isKit = (group: Group) => (KIT_GROUPS as string[]).includes(group) || USE_GROUPS.includes(group)
/** Lo del último video: su marca, aunque viva en un grupo de uso. */
const isNew = (kind: string, nuevo?: boolean) => Boolean(nuevo) || NEW_BACKGROUNDS.includes(kind)
/** El grupo con el que se ofrece: el de uso si lo tiene, si no el de siempre. */
const effective = (g: Kind) => g.useGroup ?? g.group

/** Fondos de degradado, elementos, escenas, iconos y emojis animados. */
export function GraphicsPanel({ filter = '', onFilter }: { filter?: string; onFilter?: (value: string) => void }) {
  /** Un grupo, o «Todo», favoritos o recientes. */
  const [chosen, setChosen] = useState<string>(ALL)
  const [category, setCategory] = useState('Todos')
  const [showTheme, setShowTheme] = useState(false)
  const accent = ACCENTS[0][0]
  const theme = THEMES[0].id
  /** Estilo de las notificaciones y, en Cristal, claro u oscuro. */
  const [noticeSkin, setNoticeSkin] = useState('')
  const [tone, setTone] = useState<'' | 'claro' | 'oscuro'>('')
  /** Qué familia de piezas: todas, solo las animadas o una de ellas. */
  const [family, setFamily] = useState(EVERYTHING)
  const search = filter
  const marked = useFavorites((s) => s.marked.graphic)
  const recent = useFavorites((s) => s.recent.graphic)
  const elementSounds = useStore((s) => s.elementSounds)
  const mine = chosen === OWN_ONES
  const theirs = chosen === FROM_PROJECTS
  const mixed = mine || theirs || chosen === ALL || chosen === MARKED || chosen === RECENT
  const group: Group | typeof NUEVO = mixed ? 'Motion' : (chosen as Group | typeof NUEVO)
  const elements = !mixed && group === 'Elementos'
  const library = useStore((s) => s.order.filter((id) => s.media[id].info.image && !s.media[id].info.name.startsWith('Base ')).slice(0, 12).join('|'))
  const wanted = plain(search.trim())
  /** Solo «Elementos» tiene, además de las animadas, diseños sueltos. */
  const catalog = mixed ? null : catalogOf(group)
  const families = catalog ? familiesOf(catalog) : []
  // Buscar mira en todas las familias a la vez.
  const pieces = Boolean(catalog) && (family !== ANIMATED || (!elements && wanted !== ''))
  const kinds = GRAPHICS.filter(
    (g) =>
      !mixed &&
      (group === NUEVO ? isNew(g.kind, g.nuevo) : effective(g) === group) &&
      group !== 'Iconos' && group !== 'Emojis' && (!pieces || family === EVERYTHING || (!elements && wanted !== '')) &&
      searchMatches(searchable(g.name, effective(g)), search) &&
      (!elements || wanted !== '' || category === 'Todos' || g.category === category),
  )
  const found =
    pieces && catalog
      ? wanted
        ? searchCatalog(catalog, search, (p) => searchable(p.name, p.family, p.kind)).items
        : family === EVERYTHING
          ? taking(catalog)
          : catalog.filter((p) => p.family === family)
      : []
    /** En «Todas», las animadas van delante. */
  const first = family === EVERYTHING && wanted === ''
  const animatedCount = GRAPHICS.filter((g) => (group === NUEVO ? isNew(g.kind, g.nuevo) : effective(g) === group)).length
  const total = animatedCount + (catalog?.length ?? 0)

  const pick = (next: string) => {
    setChosen(next)
    setFamily(EVERYTHING)
    onFilter?.('')
  }

  const pieceTile = (preset: Preset, fromElements: boolean) => {
    const title = presetTitle(preset, fromElements ? mix(accent, theme) : [accent, '#ffffff', '#111312'])
    const drag: TextDrag = { shape: title }
    const zoom = fromElements ? PIECES.find((p) => p.kind === preset.kind)!.zoom : (graphicKind(preset.kind).zoom ?? 1)
    const photos = !fromElements && library && (TAKES_PHOTOS.includes(preset.kind) || preset.back === 'foto') ? { images: library.split('|') } : {}
    const full = !fromElements && /^(sc|ct|map)-/.test(preset.kind)
    const scenery = !fromElements && graphicKind(preset.kind).group === 'Escenas'
    const small = { ...title, x: 0.5, y: 0.5, graphic: { ...title.graphic!, ...photos, size: full ? 1 : scenery ? 1.5 : zoom } }
    return (
      <Tile
        key={`${preset.id}-${accent}-${theme}`}
        fav={['graphic', `p:${preset.id}`]}
        name={preset.name}
        loop
        drag={[TEXT_DRAG, JSON.stringify(drag)]}
        onClick={() => void addGraphic(title)}
        paint={(g, time) => {
          g.fillStyle = scenery ? '#000' : '#2a2a33'
          if (hasGlass(preset.kind)) {
            const back = g.createLinearGradient(0, 0, SIDE, SIDE)
            back.addColorStop(0, '#ff7a45')
            back.addColorStop(0.5, '#a24bff')
            back.addColorStop(1, '#0aa3ff')
            g.fillStyle = back
          }
          if (preset.kind.startsWith('ct-')) {
            g.fillStyle = '#4a5a7a'
          }
          g.fillRect(0, 0, SIDE, SIDE)
          // Entra y sigue en marcha, una y otra vez.
          drawGraphic(g, small, { width: SIDE, height: SIDE }, scenery ? (time % 3) + 0.3 : graphicClock(small, (time % 6) + 0.15))
        }}
      />
    )
  }

  const kindTile = ({ kind, name, zoom, group, useGroup, nuevo }: Kind) => {
    const own = useGroup ?? group
    const ownKit = isKit(own)
    const ownElements = own === 'Elementos'
    const last = isNew(kind, nuevo)
    const made = graphicTitle(kind, 'own')
    const toneStyle = own === 'Cristal' && tone === 'oscuro' ? { style: 'osc' } : own === 'Notificaciones' && noticeSkin ? { style: noticeSkin } : null
    const title = toneStyle
      ? { ...made, graphic: { ...made.graphic!, ...toneStyle, ...(own === 'Cristal' ? { colors: [accent, '#ffffff', '#111312'] } : {}) } }
      : ownElements
        ? { ...made, graphic: { ...made.graphic!, colors: mix(accent, theme) } }
        : ownKit && !kitKind(kind)?.colors
          ? { ...made, graphic: { ...made.graphic!, colors: [accent, '#ffffff', '#111312'] } }
          : made
    const drag: TextDrag = { shape: title }
    const full = own === 'Fondos' || own === 'Pantallas' || own === 'Cortinas' || own === 'Mapas' || last
    // Las nuevas se enseñan sobre el color para el que están hechas: papel, noche o la nube.
    const scene = !last ? null : SPEECH_DARK.includes(kind) || ARCHITECT_DARK.includes(kind) || LAUNCH_DARK.includes(kind) || kind.startsWith('pc-') ? (kind === 'ar-connect' ? 'nube' : 'noche') : (AGENT_BACKDROP[kind] ?? 'papel')
    // En la miniatura, centrado y a un tamaño que quepa.
    const small = {
      ...title,
      x: kind === 'callout' ? 0.3 : kind === 'arrow' ? 0.68 : 0.5,
      y: kind === 'callout' || kind === 'arrow' ? 0.65 : 0.5,
      graphic: {
        ...title.graphic!,
        ...(ownKit && library && TAKES_PHOTOS.includes(kind) ? { images: library.split('|') } : {}),
        size: /^(ar|ib|bd|wf|cd|pc|sz|gl|fm|dk|pn|mu|on)-/.test(kind) ? 1.2 : full ? 1 : own === 'Escenas' ? 1.5 : kind === 'cursor' ? 5 : (zoom ?? 1.1),
      },
    }
    return (
      <Tile
        key={`${kind}-${own === 'Cristal' ? tone : ''}-${own === 'Notificaciones' ? noticeSkin : ''}`}
        fav={['graphic', kind]}
        name={name}
        loop
        rest={2.5}
        drag={[TEXT_DRAG, JSON.stringify(drag)]}
        onClick={() => void addGraphic(title)}
        paint={(g, time) => {
          g.fillStyle = scene === 'papel' ? '#f3f0ef' : scene === 'nube' ? '#4b8a70' : own === 'Escenas' || own === 'Cortinas' || scene === 'noche' ? '#000' : '#16161a'
          g.fillRect(0, 0, SIDE, SIDE)
          // El cristal y las cortinas se enseñan sobre colores, para que se vea lo que hacen.
          if (!scene && (hasGlass(kind) || own === 'Cortinas')) {
            const back = g.createLinearGradient(0, 0, SIDE, SIDE)
            back.addColorStop(0, '#ff7a45')
            back.addColorStop(0.5, '#a24bff')
            back.addColorStop(1, '#0aa3ff')
            g.fillStyle = back
            g.fillRect(0, 0, SIDE, SIDE)
          }
          const span = kitKind(kind)?.seconds ?? 6
          const seconds =
            own === 'Fondos' ? time : own === 'Escenas' ? (time % 3) + 0.3 : own === 'Cortinas' ? time % 1.8 : graphicClock(small, time % (ownKit ? Math.min(8, span + 0.5) : 4.5))
          drawGraphic(g, small, { width: SIDE, height: SIDE }, seconds)
        }}
      />
    )
  }

  /** Las favoritas y recientes pueden ser piezas de cualquier lista. */
  const saved = (ids: string[]) =>
    ids.map((id) => {
      if (!id.startsWith('p:')) {
        const kind = GRAPHICS.find((g) => g.kind === id)
        return kind ? kindTile(kind) : null
      }
      const key = id.slice(2)
      const element = PRESETS.find((p) => p.id === key)
      const preset =
        element ??
        GLASS_PRESETS.find((p) => p.id === key) ??
        CAROUSEL_PRESETS.find((p) => p.id === key) ??
        CLICK_PRESETS.find((p) => p.id === key) ??
        (key.startsWith('m-') ? MOTION_PRESET_GROUPS.flatMap(motionPresets).find((p) => p.id === key) : undefined)
      return preset ? pieceTile(preset, Boolean(element)) : null
    })

  const all =
    chosen === ALL
      ? sections(
          GRAPHICS.filter((g) => (GROUPS.includes(effective(g)) || isNew(g.kind, g.nuevo)) && effective(g) !== 'Iconos' && effective(g) !== 'Emojis' && searchMatches(searchable(g.name, effective(g)), search)),
          ALL,
          'graphic',
          (g) => g.kind,
          (g) => (isNew(g.kind, g.nuevo) ? NUEVO : effective(g)),
          [],
          [],
        ).sort((a, b) => [NUEVO, ...GROUPS].indexOf(a[0] as Group) - [NUEVO, ...GROUPS].indexOf(b[0] as Group))
      : []
  const list = chosen === MARKED ? (marked ?? []) : chosen === RECENT ? (recent ?? []) : []
  type Piece = { key: string; group: string; render: () => React.ReactNode }
  const kindEntries: Piece[] = kinds.map((kind) => ({ key: `k-${kind.kind}`, group: effective(kind), render: () => kindTile(kind) }))
  const pieceEntries: Piece[] = (pieces ? found : []).map((preset) => ({
    key: `p-${preset.id}`,
    group: preset.family,
    render: () => pieceTile(preset, elements && !preset.id.startsWith('m-')),
  }))
  const ordered: Piece[] = first ? [...kindEntries, ...pieceEntries] : [...pieceEntries, ...kindEntries]
  const everyGraphic: Piece[] = all.flatMap(([name, items]) => items.map((kind) => ({ key: kind.kind, group: name, render: () => kindTile(kind) })))
  const savedGraphics: Piece[] = (chosen === MARKED || chosen === RECENT ? saved(list) : []).flatMap((node, index) => (node ? [{ key: `s-${index}`, group: '', render: () => node }] : []))
  const current = mixed ? (chosen === ALL ? everyGraphic : savedGraphics) : ordered
  const scroll = useScrollLoad(current.length, TILE_STEP, `${search}|${chosen}|${family}|${category}|${tone}|${noticeSkin}`)
  const grouped: [string, Piece[]][] = [...new Set(current.map((entry) => entry.group))].map((name) => [name, current.filter((entry) => entry.group === name)])
  const page = firstOfGroups(grouped, scroll.shown)

  const searchPlaceholder = chosen === ALL ? 'Buscar en todos los gráficos' : `Buscar entre ${total.toLocaleString(locale)} ${elements ? 'elementos' : group === 'Cristal' ? 'piezas de cristal' : `piezas de ${group.toLowerCase()}`}`

  return (
    <>
      <ModuleHeader
        title="Gráficos"
        count={current.length || undefined}
        search={search}
        onSearch={(value) => onFilter?.(value)}
        searchPlaceholder={searchPlaceholder}
        filterOptions={[
          { id: ALL, label: 'Todo' },
          { id: NUEVO, label: 'Nuevo', section: 'Lo último' },
          { id: MARKED, label: '★ Favoritos', section: 'Tuyos' },
          { id: RECENT, label: 'Recientes', section: 'Tuyos' },
          { id: OWN_ONES, label: OWN_ONES, section: 'Tuyos' },
          { id: FROM_PROJECTS, label: FROM_PROJECTS, section: 'Tuyos' },
          ...GROUPS.map((name) => ({ id: name, label: name, section: 'Piezas' })),
        ]}
        filterValue={chosen}
        onFilter={pick}
        filterTitle="Elige el tipo de pieza, tus favoritos o lo último que usaste"
      />
      <Dock>
        <button className="primary" onClick={() => useStore.setState({ dialog: 'motion' })}>
          Crear motion
        </button>
      </Dock>
      <button className="secondary" title="Tema del proyecto y componentes de interfaz" aria-pressed={showTheme} onClick={() => setShowTheme((open) => !open)}>
        {showTheme ? 'Volver a las piezas' : 'Tema e interfaz'}
      </button>
      {showTheme && <ThemePanel />}
      <label className="row switch" title="Al añadir una pieza entra también su sonido; se cambia o se quita a la derecha">
        <span>Piezas con sonido</span>
        <input type="checkbox" role="switch" checked={elementSounds} onChange={(e) => setPreference('elementSounds', e.target.checked)} />
      </label>
      <Dropdowns>
        {!mixed && group === 'Cristal' && (
          <Dropdown
            label="Tono"
            value={tone}
            onPick={(id) => setTone(id as typeof tone)}
            options={[
              { id: '', label: 'Todos' },
              { id: 'claro', label: 'Claro' },
              { id: 'oscuro', label: 'Oscuro' },
            ]}
          />
        )}
        {!mixed && group === 'Notificaciones' && (
          <Dropdown
            label="Estilo"
            value={noticeSkin}
            onPick={setNoticeSkin}
            options={[['', 'Todos'] as [string, string], ...SKINS.filter(([id]) => ['claro', 'oscuro', 'liquido', 'liquido-oscuro'].includes(id))].map(([id, name]) => ({ id, label: name }))}
          />
        )}
        {catalog && (
          <Dropdown
            label="Familia"
            value={family}
            onPick={setFamily}
            options={[ANIMATED, EVERYTHING, ...families].map((name) => ({
              id: name,
              label: name,
              note: String(name === ANIMATED ? animatedCount : name === EVERYTHING ? total.toLocaleString(locale) : catalog.filter((p) => p.family === name).length),
            }))}
          />
        )}
        {catalog && elements && family === ANIMATED && (
          <Dropdown label="Diseño" value={category} onPick={setCategory} options={['Todos', ...CATEGORIES].map((name) => ({ id: name, label: name }))} />
        )}
      </Dropdowns>

      <div>
      {mine && <MyElementsPanel search={search} />}
      {theirs && <ProjectLibraryPanel search={search} />}
      {!mixed && !elements && <p className="note">{NOTES[group]} Colores, fondo y variantes, a la derecha.</p>}
      {group === 'Iconos' && <Stickers key="icon" kind="icon" query={search} />}
      {group === 'Emojis' && <Stickers key="emoji" kind="emoji" query={search} />}
      {chosen !== ALL && !mine && !theirs && !current.length && <p className="note">{emptyNote(chosen)}</p>}
      {page.map(([name, items]) => (
        <section key={name || 'todo'}>
          {name && <h3>{name}</h3>}
          <div className="fx-grid">{items.map((entry) => entry.render())}</div>
        </section>
      ))}
      {!current.length && !mine && !theirs && <p className="note">No hay nada que se llame así.</p>}
      <LoadMore {...scroll} />
      </div>
    </>
  )
}
