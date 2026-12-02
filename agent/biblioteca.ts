/**
 * La biblioteca propia (ver ui/src/model/mylibrary.ts) vista desde las herramientas: un archivo JSON en
 * Documentos\Prime Cut Pro\Biblioteca propia, que se sincroniza con la aplicación cuando está abierta con el control
 * por IA encendido (lo que hay en la aplicación y en el archivo se une en los dos sitios). Todo lo que se guarda
 * aquí sale también en los catálogos de las herramientas y se pide por su id, igual que lo que trae la aplicación.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { setMyMaterials } from '../ui/src/model/library.ts'
import type { Material } from '../ui/src/model/material.ts'
import { emptyLibrary, materialPreset, mergeLibrary, myPackItems, packFromItems, slugOf, tidyLibrary, type MyLibrary, type MyPack } from '../ui/src/model/mylibrary.ts'
import type { Item } from '../ui/src/model/connected.ts'
import { UsageError } from './core.ts'
import * as live from './live.ts'

const fail = (message: string): never => {
  throw new UsageError(message)
}

export const libraryFile = (): string => process.env.PRIMECUT_LIBRARY ?? join(homedir(), 'Documents', 'Prime Cut Pro', 'Biblioteca propia', 'biblioteca.json')

/** ¿Está abierta la aplicación? Su tubería existe (así no se espera en vano). */
const appOpen = (): boolean => {
  try {
    return existsSync(live.pipePath())
  } catch {
    return false
  }
}

export function readMine(): MyLibrary {
  try {
    return existsSync(libraryFile()) ? tidyLibrary(JSON.parse(readFileSync(libraryFile(), 'utf8'))) : emptyLibrary()
  } catch {
    return emptyLibrary()
  }
}

function writeMine(library: MyLibrary): void {
  mkdirSync(dirname(libraryFile()), { recursive: true })
  writeFileSync(libraryFile(), JSON.stringify(library, null, 2))
}

/** Deja los materiales propios a la vista de los catálogos y de «material»: se llama antes de listar o pedir uno. */
export function loadMine(): MyLibrary {
  const library = readMine()
  setMyMaterials(library.materiales.map(materialPreset))
  return library
}

/**
 * Une el archivo con lo que tiene la aplicación abierta y deja los dos iguales. Sin aplicación abierta (o con el
 * control por IA apagado) solo cuenta el archivo.
 */
export function sync(): { library: MyLibrary; aplicacion: boolean } {
  const mine = readMine()
  try {
    if (!appOpen()) throw new Error('cerrada')
    const app = tidyLibrary(live.ask({ orden: 'biblioteca', accion: 'leer' }))
    const merged = mergeLibrary(app, mine)
    // Lo que la persona guardó en la aplicación y lo que dejó una IA en el archivo quedan en los dos sitios.
    live.ask({ orden: 'biblioteca', accion: 'reemplazar', datos: merged })
    writeMine(merged)
    setMyMaterials(merged.materiales.map(materialPreset))
    return { library: merged, aplicacion: true }
  } catch {
    setMyMaterials(mine.materiales.map(materialPreset))
    return { library: mine, aplicacion: false }
  }
}

/** Guarda en el archivo (y en la aplicación si está abierta) lo que `change` añada o quite. */
function update(change: (library: MyLibrary) => MyLibrary): { library: MyLibrary; aplicacion: boolean } {
  const { library } = sync()
  const next = tidyLibrary(change(library))
  writeMine(next)
  setMyMaterials(next.materiales.map(materialPreset))
  try {
    if (!appOpen()) throw new Error('cerrada')
    live.ask({ orden: 'biblioteca', accion: 'reemplazar', datos: next })
    return { library: next, aplicacion: true }
  } catch {
    return { library: next, aplicacion: false }
  }
}

const summary = (library: MyLibrary) => ({
  materiales: library.materiales.map((m) => ({ material: m.id, nombre: m.name, tipo: m.material.kind })),
  estilosDeTextos: library.packs.map((p) => ({ estiloDeDosTextos: p.id, nombre: p.name, grupo: p.group, animado: p.animated, textos: p.parts.map((x) => x.title.text.replace(/\r?\n/g, ' ')) })),
  estilosDeTexto: library.estilos.map((s) => ({ nombre: s.name })),
})

const answer = (done: { library: MyLibrary; aplicacion: boolean }, extra: Record<string, unknown> = {}) => ({
  ...extra,
  ...summary(done.library),
  archivo: libraryFile(),
  enLaAplicacion: done.aplicacion
    ? 'Sincronizada: ya sale en la aplicación (Texto → Estilos o Animados, Materiales).'
    : 'Guardada en el archivo. La aplicación la recibe la próxima vez que una IA la use abierta (o con Texto → Mi biblioteca → Importar).',
})

/** Un id libre: «mi-nombre», «mi-nombre-2»… */
function freeId(library: MyLibrary, name: string, taken: string[]): string {
  const base = `mi-${slugOf(name) || 'sin-nombre'}`
  const used = new Set([...taken, ...library.materiales.map((m) => m.id), ...library.packs.map((p) => p.id)])
  let id = base
  for (let n = 2; used.has(id); n++) id = `${base}-${n}`
  return id
}

export const listMine = () => answer(sync())

export function saveMaterial(name: string, material: Material): unknown {
  if (!name.trim()) fail('Falta «nombre».')
  let id = ''
  const done = update((library) => {
    id = freeId(library, name, [])
    return { ...library, materiales: [...library.materiales, { id, name: name.trim(), material }] }
  })
  return answer(done, { guardado: { material: id, nombre: name.trim() }, uso: `{"material":"${id}"} en una capa de texto o forma.` })
}

/** Dos o más capas de texto de un proyecto, guardadas como un estilo: cada una vuelve a salir en su capa. */
export function savePack(name: string, items: Item[]): unknown {
  if (!name.trim()) fail('Falta «nombre».')
  const made = packFromItems(name.trim(), items)
  if (!made) fail('Hacen falta al menos dos capas de texto (no formas ni piezas).')
  let id = ''
  const done = update((library) => {
    id = freeId(library, name, [])
    return { ...library, packs: [...library.packs, { ...made!, id }] }
  })
  return answer(done, { guardado: { estiloDeDosTextos: id, nombre: name.trim(), animado: made!.animated }, uso: `{"estiloDeDosTextos":"${id}","texto":"…","segundoTexto":"…"} (con "animado" no hace falta: sale como se guardó).` })
}

export function removeMine(id: string): unknown {
  const done = update((library) => ({
    ...library,
    materiales: library.materiales.filter((m) => m.id !== id),
    packs: library.packs.filter((p) => p.id !== id),
    estilos: library.estilos.filter((s) => s.name !== id),
  }))
  return answer(done, { quitado: id })
}

/** Un estilo propio de varios textos, listo para colocar. */
export function minePack(id: string): MyPack | undefined {
  return readMine().packs.find((p) => p.id === id)
}

export { myPackItems }
