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
import { graphicClock, graphicKind, graphicTitle, GRAPHICS, hasGlass, presetTitle, TAKES_PHOTOS, type Kind } from '../model/graphics'
import { DESIGNS, PIECES, PRESETS, type Preset } from '../model/presets'
import { MOTION_PRESET_GROUPS, motionPresets } from '../model/motion-presets'
import { addGraphic, setPreference, useStore, type TextDrag } from '../store'
import { ALL, emptyNote, MARKED, RECENT, sections } from './Catalog'
import { Stickers } from './Stickers'
import { MyElementsPanel } from './MyElementsPanel'
import { ProjectLibraryPanel } from './ProjectLibraryPanel'
import { Tile } from './Tile'
import { TEXT_DRAG } from './Timeline'

type Group = Kind['group']
const GROUPS: Group[] = [...KIT_GROUPS.slice(0, 6), 'Fondos', ...KIT_GROUPS.slice(6), 'Elementos', 'Escenas', 'Iconos', 'Emojis']
/** Los fondos que llegaron con el último video: salen también en «Nuevos». */
const NEW_BACKGROUNDS = ['bg-warmcool', 'bg-flames', 'bg-watercolor', 'bg-gridlines', 'bg-bloom', 'bg-squircles', 'bg-silk', 'bg-grainshadow', 'bg-nube', 'bg-nubeclara', 'bg-papel']
const ANIMATED = 'Animados'
/** Lo que arma cada uno. */
const OWN_ONES = 'Mis elementos'
const FROM_PROJECTS = 'De proyectos'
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
const NOTES: Partial<Record<Group, string>> = {
  Nuevos: 'Las piezas de tus videos, lo último delante: música con amigos, muestrario, la promo del guion y el logo animado, escritorio, crear tu web, preguntas sin fin, buenos días, las postales de Suiza, la promo de Prime Cut Pro, los cuatro lanzamientos, arquitecto, motor de voz y agentes.',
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
const catalogOf = (group: Group): Preset[] | null => (group === 'Elementos' ? DESIGNS : null)
const isKit = (group: Group) => (KIT_GROUPS as string[]).includes(group)

/** Fondos de degradado, elementos, escenas, iconos y emojis animados. */
export function GraphicsPanel() {
  /** Un grupo, o «Todo», favoritos o recientes. */
  const [chosen, setChosen] = useState<string>(ALL)
  const [category, setCategory] = useState('Todos')
  const accent = ACCENTS[0][0]
  const theme = THEMES[0].id
  /** Estilo de las notificaciones y, en Cristal, claro u oscuro. */
  const [noticeSkin, setNoticeSkin] = useState('')
  const [tone, setTone] = useState<'' | 'claro' | 'oscuro'>('')
  /** Qué familia de piezas: todas, solo las animadas o una de ellas. */
  const [family, setFamily] = useState(EVERYTHING)
  const [search, setSearch] = useState('')
  const [pages, setPages] = useState(1)
  const marked = useFavorites((s) => s.marked.graphic)
  const recent = useFavorites((s) => s.recent.graphic)
  const elementSounds = useStore((s) => s.elementSounds)
  const mine = chosen === OWN_ONES
  const theirs = chosen === FROM_PROJECTS
  const mixed = mine || theirs || chosen === ALL || chosen === MARKED || chosen === RECENT
  const group = (mixed ? 'Motion' : chosen) as Group
  const elements = !mixed && group === 'Elementos'
  const kit = !mixed && isKit(group)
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
      (g.group === group || (group === 'Nuevos' && NEW_BACKGROUNDS.includes(g.kind))) && group !== 'Iconos' && group !== 'Emojis' && (!pieces || family === EVERYTHING || (!elements && wanted !== '')) &&
      plain(g.name).includes(wanted) &&
      (!elements || wanted !== '' || category === 'Todos' || g.category === category),
  )
  // En «Nuevos», las piezas delante y sus fondos al final.
  if (group === 'Nuevos') kinds.sort((a, b) => Number(a.group === 'Fondos') - Number(b.group === 'Fondos'))
  const found =
    pieces && catalog
      ? wanted
        ? catalog.filter((p) => plain(`${p.name} ${p.family}`).includes(wanted))
        : family === EVERYTHING
          ? taking(catalog)
          : catalog.filter((p) => p.family === family)
      : []
    /** En «Todas», las animadas van delante. */
  const first = family === EVERYTHING && wanted === ''
  const animatedCount = GRAPHICS.filter((g) => g.group === group).length
  const total = animatedCount + (catalog?.length ?? 0)

  const pick = (next: string) => {
    setChosen(next)
    setFamily(EVERYTHING)
    setSearch('')
    setPages(1)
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

  const kindTile = ({ kind, name, zoom, group: own }: Kind) => {
    const ownKit = isKit(own)
    const ownElements = own === 'Elementos'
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
    const full = own === 'Fondos' || own === 'Pantallas' || own === 'Cortinas' || own === 'Mapas' || own === 'Nuevos'
    // Las nuevas se enseñan sobre el color para el que están hechas: papel, noche o la nube.
    const scene = own !== 'Nuevos' ? null : SPEECH_DARK.includes(kind) || ARCHITECT_DARK.includes(kind) || LAUNCH_DARK.includes(kind) || kind.startsWith('pc-') ? (kind === 'ar-connect' ? 'nube' : 'noche') : (AGENT_BACKDROP[kind] ?? 'papel')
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
          GRAPHICS.filter((g) => GROUPS.includes(g.group) && g.group !== 'Iconos' && g.group !== 'Emojis' && plain(`${g.name} ${g.group}`).includes(wanted)),
          ALL,
          'graphic',
          (g) => g.kind,
          (g) => g.group,
          [],
          [],
        ).sort((a, b) => GROUPS.indexOf(a[0] as Group) - GROUPS.indexOf(b[0] as Group))
      : []
  const list = chosen === MARKED ? (marked ?? []) : chosen === RECENT ? (recent ?? []) : []

  return (
    <>
      <button className="secondary" onClick={() => useStore.setState({ dialog: 'motion' })}>
        Crear un motion completo…
      </button>
      <label className="row switch" title="Al añadir una pieza entra también su sonido; se cambia o se quita a la derecha">
        <span>Piezas con sonido</span>
        <input type="checkbox" checked={elementSounds} onChange={(e) => setPreference('elementSounds', e.target.checked)} />
      </label>
      <div className="chips tight cats" role="group" aria-label="Tipo de gráfico">
        {[ALL, MARKED, RECENT, GROUPS[0], OWN_ONES, FROM_PROJECTS, ...GROUPS.slice(1)].map((name) => (
          <button key={name || 'todo'} className="chip" aria-pressed={chosen === name} onClick={() => pick(name)}>
            {name === ALL ? 'Todo' : name === MARKED ? '★ Favoritos' : name === RECENT ? 'Recientes' : name}
          </button>
        ))}
      </div>
      {!mixed && group === 'Cristal' && (
        <div className="segmented" role="tablist" aria-label="Tono del cristal">
          {([['', 'Todos'], ['claro', 'Claro'], ['oscuro', 'Oscuro']] as const).map(([id, name]) => (
            <button key={name} role="tab" aria-selected={tone === id} aria-pressed={tone === id} onClick={() => setTone(id)}>
              {name}
            </button>
          ))}
        </div>
      )}
      {!mixed && group === 'Notificaciones' && (
        <>
          <div className="chips tight cats" role="group" aria-label="Estilo de la notificación">
            {[['', 'Todos'] as [string, string], ...SKINS.filter(([id]) => ['claro', 'oscuro', 'liquido', 'liquido-oscuro'].includes(id))].map(([id, name]) => (
              <button key={id} className="chip" aria-pressed={noticeSkin === id} onClick={() => setNoticeSkin(id)}>
                {name}
              </button>
            ))}
          </div>
        </>
      )}
      {(catalog || chosen === ALL) && (
        <input
          className="finder"
          type="search"
          value={search}
          placeholder={chosen === ALL ? 'Buscar en todos los gráficos' : `Buscar entre ${total.toLocaleString('es')} ${elements ? 'elementos' : group === 'Cristal' ? 'piezas de cristal' : `piezas de ${group.toLowerCase()}`}`}
          aria-label="Buscar"
          onChange={(e) => {
            setSearch(e.target.value)
            setPages(1)
          }}
        />
      )}
      {catalog && (
        <div className="pickers">
          <select
            value={family}
            aria-label="Familia"
            onChange={(e) => {
              setFamily(e.target.value)
              setPages(1)
            }}
          >
            {[ANIMATED, EVERYTHING, ...families].map((name) => (
              <option key={name} value={name}>
                {name} ({name === ANIMATED ? animatedCount : name === EVERYTHING ? total.toLocaleString('es') : catalog.filter((p) => p.family === name).length})
              </option>
            ))}
          </select>
          {elements && family === ANIMATED && (
            <select value={category} aria-label="Categoría" onChange={(e) => setCategory(e.target.value)}>
              {['Todos', ...CATEGORIES].map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {mixed ? (
        <>
          {mine && <MyElementsPanel />}
          {theirs && <ProjectLibraryPanel />}
          {chosen !== ALL && !mine && !theirs && (list.length ? <div className="fx-grid">{saved(list)}</div> : <p className="note">{emptyNote(chosen)}</p>)}
          {all.map(([name, entries]) => (
            <section key={name}>
              <h3>{name}</h3>
              <div className="fx-grid">{entries.map(kindTile)}</div>
            </section>
          ))}
        </>
      ) : (
        <>
          {!elements && <p className="note">{NOTES[group]} Colores, fondo y variantes, a la derecha.</p>}
          {group === 'Iconos' && <Stickers key="icon" kind="icon" />}
          {group === 'Emojis' && <Stickers key="emoji" kind="emoji" />}
          {first && <div className="fx-grid">{kinds.map(kindTile)}</div>}
          {pieces && (
            <>
              <div className="fx-grid">{found.slice(0, pages * 60).map((preset) => pieceTile(preset, elements && !preset.id.startsWith('m-')))}</div>
              {found.length > pages * 60 && (
                <button className="secondary" onClick={() => setPages(pages + 1)}>
                  Mostrar más ({(found.length - pages * 60).toLocaleString('es')})
                </button>
              )}
              {!found.length && <p className="note">No hay ninguna pieza que se llame así.</p>}
            </>
          )}
          {pieces && !elements && wanted !== '' && kinds.length > 0 && <p className="note">Animados que coinciden:</p>}
          {!first && <div className="fx-grid">{kinds.map(kindTile)}</div>}
        </>
      )}
    </>
  )
}
