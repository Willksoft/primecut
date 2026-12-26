/** Mi biblioteca, dentro de Configuración: exportarla a un archivo, importar la de otra persona (o la que dejó una IA) y quitar lo propio. */
import { Download, Save, Trash2, Upload } from '../icons'
import { useRef, useState } from 'react'
import { describe, describeCounts, PACK_PARTS, packOf, type PackPart } from '../model/mylibrary'
import { readZip } from '../model/zip'
import { fullNote, addToLibrary, currentLibrary, removeMine, saveProject, useMyLibrary } from '../myLibrary'
import { useMacros } from '../myMacros'
import { platform } from '../platform'
import { language } from '../i18n/lang'
import { pictures } from '../media/pictures'
import { notify, projectData, useStore } from '../store'

/** La guía de packs y plugins en la web. */
const GUIA = language === 'es' ? 'https://primecutpro.app/documentacion/biblioteca' : 'https://primecutpro.app/en/docs/library'

const KINDS = {
  packs: 'Estilo de varios textos',
  materiales: 'Material',
  acabados: 'Acabado',
  movimientos: 'Movimiento',
  proyectos: 'Plantilla',
  efectosNuevos: 'Efecto nuevo',
  imagenes: 'Foto',
  medios: 'Archivo',
} as const

/** «nada» es lo que dice `describe` cuando no hay nada. */
const withMacros = (what: string, macros: number) => (!macros ? what : what === 'nada' ? `${macros} macros` : `${what}, ${macros} macros`)

export function MyLibraryTools() {
  const input = useRef<HTMLInputElement>(null)
  const mine = useMyLibrary()
  const [part, setPart] = useState<PackPart>('todo')

  const load = async (file: File | undefined) => {
    if (!file) return
    try {
      // Un paquete .zip trae la biblioteca y, aparte, sus videos y sonidos: aquí se lee la biblioteca (los archivos los trae la herramienta de las IA).
      const zip = /[.](zip|primecutlib)$/i.test(file.name)
      const found = zip ? readZip(new Uint8Array(await file.arrayBuffer())).find((e) => e.name === 'biblioteca.json') : null
      if (zip && !found) throw new Error('Sin biblioteca.json')
      const added = addToLibrary(JSON.parse(found ? new TextDecoder().decode(found.data) : await file.text()))
      if (zip && added.medios) notify(`El paquete trae ${added.medios} videos, sonidos o fotos grandes: para copiarlos a este equipo, importa el .zip con primecut_biblioteca importar.`, { kind: 'info' })
      const sum = Object.values(added).reduce((a, b) => a + b, 0)
      notify(sum ? `Biblioteca importada: ${withMacros(describeCounts(added), added.macros)}.` : 'El archivo no traía nada que se pueda usar.', { kind: sum ? 'success' : 'info' })
    } catch {
      notify('Ese archivo no es una biblioteca de Prime Cut Pro.', { kind: 'error' })
    }
  }

  const rows = [
    ...mine.elementos.map((e) => ({ kind: 'elementos' as const, id: e.id, name: e.name, label: e.group === 'Transiciones' ? 'Transición' : `Elemento · ${e.group}` })),
    ...mine.proyectos.map((p) => ({ kind: 'proyectos' as const, id: p.id, name: p.name, label: KINDS.proyectos })),
    ...mine.packs.map((p) => ({ kind: 'packs' as const, id: p.id, name: p.name, label: KINDS.packs })),
    ...mine.movimientos.map((m) => ({ kind: 'movimientos' as const, id: m.id, name: m.name, label: KINDS.movimientos })),
    ...mine.acabados.map((f) => ({ kind: 'acabados' as const, id: f.id, name: f.name, label: KINDS.acabados })),
    ...mine.efectosNuevos.map((e) => ({ kind: 'efectosNuevos' as const, id: e.id, name: e.name, label: KINDS.efectosNuevos })),
    ...mine.imagenes.map((i) => ({ kind: 'imagenes' as const, id: i.id, name: i.name, label: KINDS.imagenes })),
    ...mine.medios.map((m) => ({ kind: 'medios' as const, id: m.id, name: m.name, label: `${m.kind === 'video' ? 'Video' : m.kind === 'audio' ? 'Sonido' : 'Foto'} · ${Math.round(m.bytes / 10000) / 100} MB` })),
    ...mine.materiales.map((m) => ({ kind: 'materiales' as const, id: m.id, name: m.name, label: KINDS.materiales })),
  ]

  return (
    <>
      <div className="setting">
        <div>
          <strong>Exportar mi biblioteca</strong>
          <span>
            Todo lo que guardas o te deja una IA (materiales, acabados, estilos de texto con su fusión, elementos, transiciones, movimientos, efectos, macros, fotos, plantillas y plugins) en un solo archivo, o solo una parte para repartirla como pack: quien lo importa lo suma a lo suyo.
          </span>
        </div>
        <div className="setting-control">
          <select aria-label="Qué exportar" title="Qué exportar: todo o solo una parte, para repartirla como pack" value={part} onChange={(e) => setPart(e.target.value as PackPart)}>
            {PACK_PARTS.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <button
            className="secondary"
            onClick={async () => {
              const pack = packOf(currentLibrary(), part)
              const macros = part === 'todo' ? useMacros.getState().list.length : 0
              const found = withMacros(describe(pack), macros)
              if (found === 'nada') return notify('No hay nada de eso en tu biblioteca todavía.', { kind: 'info' })
              const file = part === 'todo' ? 'mi-biblioteca.json' : `mi-pack-${part}.json`
              const name = await platform.saveText(file, JSON.stringify(pack, null, 2))
              if (name) notify(`Guardado en ${name}: ${found}.${pack.medios.length ? ` No lleva los ${pack.medios.length} videos, sonidos o fotos grandes: para que viajen, usa primecut_biblioteca exportar con un archivo .zip.` : ''}`, { kind: 'success' })
            }}
          >
            <Download size={13} aria-hidden /> Exportar
          </button>
        </div>
      </div>
      <div className="setting">
        <div>
          <strong>Importar una biblioteca</strong>
          <span>La de otra persona o la que dejó una IA (.json o paquete .zip). Se suma a la tuya.</span>
        </div>
        <div className="setting-control">
          <button className="secondary" onClick={() => input.current?.click()}>
            <Upload size={13} aria-hidden /> Importar
          </button>
          <input ref={input} type="file" accept="application/json,.json,.zip,.primecutlib" hidden onChange={(e) => void load(e.target.files?.[0]).then(() => (e.target.value = ''))} />
        </div>
      </div>
      <div className="setting">
        <div>
          <strong>Guardar este video como plantilla</strong>
          <span>Sale la primera en Plantillas, con sus fotos (los videos y sonidos no viajan en el JSON).</span>
        </div>
        <div className="setting-control">
          <button
            className="secondary"
            onClick={async () => {
              // Las fotos del proyecto viajan dentro de la plantilla; los videos y sonidos no.
              const media = useStore.getState().media
              const bitmapOf = (path: string) => {
                const found = Object.entries(media).find(([, m]) => m.info.path === path)
                return found ? pictures.get(found[0]) : undefined
              }
              const saved = await saveProject(projectData(), bitmapOf)
              notify(saved ? `Plantilla «${saved}» guardada: sale la primera en Plantillas (con sus fotos; los videos y sonidos no viajan).` : fullNote('proyectos') ?? 'Este video no se puede guardar como plantilla (sin capas dibujadas o demasiado grande).', { kind: saved ? 'success' : 'error' })
            }}
          >
            <Save size={13} aria-hidden /> Guardar plantilla
          </button>
        </div>
      </div>
      <p className="note">
        Cómo crear e instalar packs de textos, efectos, transiciones, animaciones y sonidos, y plugins:{' '}
        <button className="link" onClick={() => void platform.openUpdate(GUIA)}>
          guía completa
        </button>{' '}
        (también en Ayuda → «Crear un pack para compartir»).
      </p>
      <h3 className="ai-step">Lo que hay en mi biblioteca</h3>
      {!rows.length && <p className="note">Aún no hay nada. Para guardar uno: clic derecho sobre capas del timeline (elemento, transición, movimiento o estilo de textos).</p>}
      {rows.map((x) => (
        <div key={`${x.kind}-${x.id}`} className="my-library-row">
          <span>
            {x.name} <small>· {x.label}</small>
          </span>
          <button className="icon" aria-label={`Quitar ${x.name}`} title="Quitar de mi biblioteca" onClick={() => removeMine(x.kind, x.id)}>
            <Trash2 size={13} aria-hidden />
          </button>
        </div>
      ))}
    </>
  )
}
