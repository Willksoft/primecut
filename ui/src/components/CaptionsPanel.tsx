/**
 * El módulo «Subtítulos», con dos pestañas que no son lo mismo: «Captions» (palabras animadas al ritmo de la voz: las
 * plantillas propias y todas las animaciones por palabra de la biblioteca de textos) y «Subtítulos» (la frase entera,
 * con los estilos del grupo «Subtítulos» de Textos). Escribirlos solos, traerlos de un .srt y guardarlos.
 */
import { Download, FileDown, FileUp, Mic } from '../icons'
import { useEffect, useMemo, useRef, useState } from 'react'
import { captionLook, setCaptions, useCaptions } from '../captionsUi'
import { drawGraphic } from '../media/graphics'
import { drawTitle } from '../media/titles'
import { SIDE } from '../media/sample'
import { allCaptionLooks, CAPTION_POSITIONS, captionKind } from '../model/captionlooks'
import { animKind, captionCard, CAPTION_DEFAULTS, evenTimes, isPhraseKind, styleKind, SUBTITLE_STYLES, TEXT_CAPTIONS } from '../model/captions'
import { parseSrt } from '../model/srt'
import { textCaptionKind, textCaptions } from '../model/textcaptions'
import { WORD_LOOKS, wordCard, wordGroups, wordKind, wordLookOf, wordSpans } from '../model/wordcaptions'
import { loadFontsIn } from '../media/webfonts'
import { useReady } from '../useReady'
import { hosted, platform } from '../platform'
import { notify, restyleSubtitles, saveSubtitles, setSubtitles, transcribe, useStore } from '../store'
import { ALL, Catalog, filterChoices, groupNames } from './Catalog'
import { ModuleHeader } from './ModuleHeader'
import { Dock } from './Dock'
import { Tile } from './Tile'
import { TranslateRow } from './TranslateRow'
import { searchable } from '../i18n/lang'

const LANGUAGES: [string, string][] = [
  ['es', 'Español'],
  ['en', 'Inglés'],
  ['pt', 'Portugués'],
  ['fr', 'Francés'],
  ['auto', 'Detectar'],
]

const SAMPLE = 'Cada palabra a su tiempo'
/** La muestra de «Por palabras»: palabras que mandan y chicas, como en un video de una casa. */
const WORD_SAMPLE = 'Bienvenidos a tu nueva casa'

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

type Tab = 'captions' | 'frases'
interface Entry {
  /** El tipo que se elige: sub-…, texto:…, anim:… o estilo:…. */
  kind: string
  id: string
  name: string
  group: string
  hint: string
}

/**
 * Captions: primero los textos animados de la biblioteca como plantillas completas (su letra, colores, efectos y modo de
 * fusión); luego las plantillas propias y, detrás, las animaciones por palabra de Textos. Los textos animados de los
 * proyectos llegan al abrir la aplicación: por eso se calcula al dibujar.
 */
const captionEntries = (): Entry[] => [
  ...WORD_LOOKS.map((l) => ({ kind: wordKind(l.id), id: l.id, name: l.name, group: 'Por palabras', hint: l.hint })),
  ...textCaptions().map((t) => ({ kind: textCaptionKind(t.id), id: t.id, name: t.name, group: t.group, hint: 'Texto animado de la biblioteca, con todo su estilo, en cada tarjeta.' })),
  ...allCaptionLooks().map((l) => ({ kind: captionKind(l.id), id: l.id, name: l.name, group: l.group, hint: l.hint })),
  ...TEXT_CAPTIONS.map((k) => ({ kind: animKind(k.id), id: k.id, name: k.name, group: `Animaciones · ${k.group}`, hint: 'Animación de la biblioteca de textos, palabra a palabra.' })),
]
/** Subtítulos de frase: el grupo «Subtítulos» de la biblioteca de textos. */
const PHRASE_ENTRIES: Entry[] = SUBTITLE_STYLES.map((s) => ({ kind: styleKind(s.id), id: s.id, name: s.label, group: 'Subtítulos', hint: 'La frase entera, quieta, con este estilo.' }))

export function CaptionsPanel({ filter = '', onFilter }: { filter?: string; onFilter?: (value: string) => void }) {
  const choice = useCaptions()
  const count = useStore((s) => s.items.filter((i) => i.title?.subtitle).length)
  const hasVideo = useStore((s) => s.clips.length > 0)
  const [group, setGroup] = useState(ALL)
  const [tab, setTab] = useState<Tab>(() => (isPhraseKind(choice.kind) ? 'frases' : 'captions'))
  const [model, setModel] = useState<{ ready: boolean; name: string; megabytes: number } | null>(null)
  const [downloading, setDownloading] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  // Los textos de los proyectos listos llegan después: con ellos, la lista se rehace.
  const ready = useReady()
  const captions = useMemo(captionEntries, [ready])
  // Las letras de internet de las plantillas, antes de dibujar sus fichas; al llegar, se repintan.
  const [, setFonts] = useState(0)
  useEffect(() => {
    let alive = true
    void loadFontsIn([...WORD_LOOKS.flatMap((l) => [l.small, ...l.big].map((f) => f.font)), ...textCaptions().map((t) => t.title.font)])
      .then(() => alive && setFonts((n) => n + 1))
      .catch(() => {
        // Sin conexión las fichas salen con la letra de reserva; los captions la cargan al ponerse.
      })
    return () => {
      alive = false
    }
  }, [ready])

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

  const all = tab === 'captions' ? captions : PHRASE_ENTRIES
  const wanted = plain(filter.trim())
  const looks = all.filter((look) => !wanted || plain(searchable(look.name, look.group, look.hint)).includes(wanted))

  return (
    <>
      <ModuleHeader
        title="Subtítulos"
        count={count || all.length}
        search={filter}
        onSearch={(value) => onFilter?.(value)}
        searchPlaceholder={`Buscar entre ${all.length} ${tab === 'captions' ? 'captions' : 'estilos'}`}
        filterOptions={filterChoices(groupNames(all))}
        filterValue={group}
        onFilter={setGroup}
        hint={
          tab === 'captions'
            ? 'Captions: palabras que se animan al ritmo de la voz. Elige una y pulsa «Escribir».'
            : 'Subtítulos: la frase entera, quieta, abajo. Elige un estilo y pulsa «Escribir» o importa un .srt.'
        }
      />
      <div className="segmented text-tabs" role="tablist" aria-label="Subtítulos o captions">
        {(
          [
            ['captions', 'Captions'],
            ['frases', 'Subtítulos'],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            aria-pressed={tab === id}
            onClick={() => {
              setTab(id)
              setGroup(ALL)
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {count > 0 && <p className="note">{count} en el timeline: elige otra plantilla y se cambian todos.</p>}
      <Dock>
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
        <button className="primary" disabled={!hasVideo || !model?.ready} onClick={() => void transcribe(choice.language, choice.kind, choice.accent, captionLook(choice))} title={model?.ready ? 'Escucha el video y pone los subtítulos con la plantilla elegida' : 'Falta el modelo de voz'}>
          <Mic size={14} aria-hidden /> Escribir
        </button>
      </Dock>
      {hosted && model && !model.ready && (
        <p className="note">
          Para escribirlos solos hace falta el modelo de voz ({model.megabytes} MB, se baja una vez y funciona sin conexión).{' '}
          <button className="secondary" disabled={downloading} onClick={() => void download()}>
            <Download size={13} aria-hidden /> {downloading ? 'Descargando…' : `Descargar (${model.megabytes} MB)`}
          </button>
        </p>
      )}

      <div className="fields caption-fields">
        {count > 0 && <TranslateRow />}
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
          const kind = look.kind
          const byWord = wordLookOf(kind)
          if (byWord) {
            // «Por palabras»: las tarjetas pasan una a una, como en el timeline.
            const words = WORD_SAMPLE.split(' ').map((text, i) => ({ text, from: 0.15 + i * 0.6, to: 0.15 + i * 0.6 + 0.5 }))
            const groups = wordGroups(words)
            const spans = wordSpans(groups, 3.6)
            const custom = choice.accent !== CAPTION_DEFAULTS.accent
            const titles = groups.map((g, i) => wordCard(byWord, g.words.map((w) => w.text).join(' '), g.big, g.turn, { accent: choice.accent, text: choice.text, y: 0.6, custom }, false, spans[i].to - spans[i].from))
            return (
              <Tile
                key={kind}
                name={look.name}
                hint={look.hint}
                fav={['caption', kind]}
                pressed={choice.kind === kind}
                loop
                rest={1}
                onClick={() => pick(kind)}
                paint={(g, time) => {
                  g.fillStyle = '#16161a'
                  g.fillRect(0, 0, SIDE, SIDE)
                  const at = time % 3.6
                  const i = spans.findIndex((s) => at >= s.from && at < s.to)
                  if (i < 0) return
                  const t = titles[i]
                  const small = { ...t, size: Math.min(0.24, t.size * 1.9) }
                  g.drawImage(drawTitle(small, { width: SIDE, height: SIDE }, { time: at - spans[i].from, length: spans[i].to - spans[i].from }), 0, 0)
                }}
              />
            )
          }
          const title = captionCard(kind, SAMPLE, evenTimes(SAMPLE, 2.6), { accent: choice.accent, text: choice.text, y: 0.5 }, false)
          // Las plantillas propias son gráficos; las de la biblioteca de textos, textos (más grandes para que se lean).
          const small = title.graphic ? { ...title, graphic: { ...title.graphic, size: 1.1 } } : { ...title, size: Math.min(0.2, title.size * 2.4), x: 0.5, blockWidth: 0.9 }
          return (
            <Tile
              key={kind}
              name={look.name}
              hint={look.hint}
              fav={['caption', kind.startsWith('sub-') ? look.id : kind]}
              pressed={choice.kind === kind}
              loop
              rest={1}
              onClick={() => pick(kind)}
              paint={(g, time) => {
                g.fillStyle = '#16161a'
                g.fillRect(0, 0, SIDE, SIDE)
                const at = (time % 3.6) + 0.1
                if (small.graphic) drawGraphic(g, small, { width: SIDE, height: SIDE }, at)
                else g.drawImage(drawTitle(small, { width: SIDE, height: SIDE }, { time: at, length: 3.6 }), 0, 0)
              }}
            />
          )
        }}
      />
    </>
  )
}
